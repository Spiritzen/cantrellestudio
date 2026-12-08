// IndexNow (CS-R06D-B4A) — Node natif, aucune dépendance.
//
//   node scripts/indexnow.mjs prepare [--plan f]          lit le site PUBLIC avant transfert et écrit le lot
//   node scripts/indexnow.mjs notify  [--plan f] [--send] après transfert : vérifie, puis notifie le lot
//   node scripts/indexnow.mjs initial [--send]            lot initial manuel (accueil, Amiens, hub, régions)
//   node scripts/indexnow.mjs manual URL... [--send]      reprise manuelle d'URL précises
//
// Sans --send, aucun POST : l'essai à blanc est le mode par défaut.
// La clé est lue dans dist/ (fichier <clé>.txt) et n'est jamais écrite dans les journaux.

import { appendFileSync, existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

export const ORIGIN = "https://cantrelle-studio.com";
export const ENDPOINT = "https://api.indexnow.org/indexnow";
// Deux fichiers clés coexistent dans public/ : seul le début de la clé active est désigné ici.
const KEY_PREFIX = "8ce3";
const EXCLUDED = [/^\/404(\.html|\/)?$/, /^\/design-lab\//, /^\/politique-confidentialite\//];
const TIMEOUT_MS = 12000;
const MAX_URLS = 10000;

// ---------------------------------------------------------------- URL et sitemaps

export function isSubmittable(value) {
  let url;
  try {
    url = new URL(value);
  } catch {
    return false;
  }
  if (url.href !== value || url.protocol !== "https:" || url.hostname !== new URL(ORIGIN).hostname) return false;
  if (url.port || url.username || url.password || /[?#]/.test(value)) return false;
  // Les pages se terminent par « / » : robots.txt, sitemaps, clé et fichiers sont donc écartés.
  if (!url.pathname.endsWith("/")) return false;
  return !EXCLUDED.some((pattern) => pattern.test(url.pathname));
}

export function parseSitemap(xml, root) {
  const text = String(xml).replace(/^\uFEFF/, "").trim();
  const open = new RegExp(`^(<\\?xml[^>]*\\?>\\s*)?<${root}\\b[^>]*xmlns="http://www\\.sitemaps\\.org/schemas/sitemap/0\\.9"`);
  if (/<!DOCTYPE/i.test(text) || !open.test(text) || !text.endsWith(`</${root}>`)) {
    throw new Error(`sitemap invalide (${root} attendu)`);
  }
  const item = root === "urlset" ? "url" : "sitemap";
  const blocks = text.match(new RegExp(`<${item}>[\\s\\S]*?</${item}>`, "g")) ?? [];
  return blocks.map((block) => {
    const loc = block.match(/<loc>\s*([^<]+?)\s*<\/loc>/);
    if (!loc) throw new Error("entrée de sitemap sans loc");
    return loc[1].replace(/&amp;/g, "&");
  });
}

/** Lit l'index puis ses enfants via `read(nom)`, et renvoie les URL de pages, uniques et triées. */
export async function readSitemaps(read) {
  const children = parseSitemap(await read("sitemap-index.xml"), "sitemapindex");
  if (children.length === 0) throw new Error("index de sitemap vide");
  const urls = new Set();
  for (const child of children) {
    const match = child.match(new RegExp(`^${ORIGIN.replace(/\./g, "\\.")}/(sitemap-\\d+\\.xml)$`));
    if (!match) throw new Error("sitemap enfant non autorisé");
    for (const url of parseSitemap(await read(match[1]), "urlset")) if (isSubmittable(url)) urls.add(url);
  }
  if (urls.size === 0) throw new Error("aucune URL exploitable dans le sitemap");
  return [...urls].sort();
}

// ---------------------------------------------------------------- comparaison de pages

const attr = (tag, name) => tag.match(new RegExp(`\\s${name}\\s*=\\s*"([^"]*)"`, "i"))?.[1] ?? "";
// /_astro/nom.HASH.ext -> nom.ext : l'empreinte change au moindre rebuild sans que la page change.
const stable = (value) => value.replace(/\/_astro\/([^/."]+)\.[^/"]*\.([a-z0-9]+)/gi, "/_astro/$1.$2");

const sortKeys = (value) =>
  Array.isArray(value)
    ? value.map(sortKeys)
    : value && typeof value === "object"
      ? Object.fromEntries(Object.keys(value).sort().map((key) => [key, sortKeys(value[key])]))
      : value;

export function isNoindex(html, header = "") {
  const metas = html.match(/<meta\b[^>]*>/gi) ?? [];
  return /noindex/i.test(header ?? "") || metas.some((tag) => /robots/i.test(attr(tag, "name")) && /noindex/i.test(attr(tag, "content")));
}

export function canonicalOf(html) {
  const tag = (html.match(/<link\b[^>]*>/gi) ?? []).find((link) => attr(link, "rel") === "canonical");
  return tag ? attr(tag, "href") : "";
}

/**
 * Signature de ce qui compte pour un moteur : titre, métadonnées, données structurées, texte,
 * liens et textes alternatifs. Classes, styles, scripts, identifiants d'îlots, empreintes de
 * fichiers, espaces et année du copyright n'y figurent pas.
 */
export function signature(html) {
  const jsonLd = [...html.matchAll(/<script\b[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)].map((match) => {
    try {
      return JSON.stringify(sortKeys(JSON.parse(match[1])));
    } catch {
      return match[1].trim();
    }
  });
  const metas = (html.match(/<meta\b[^>]*>/gi) ?? [])
    .filter((tag) => /^(description|robots|og:|twitter:)/i.test(attr(tag, "name") || attr(tag, "property")))
    .map((tag) => `${attr(tag, "name") || attr(tag, "property")}=${stable(attr(tag, "content"))}`)
    .sort();
  const title = html.match(/<title>([\s\S]*?)<\/title>/i)?.[1] ?? "";
  const body = (html.match(/<body\b[\s\S]*<\/body>/i)?.[0] ?? html)
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<(script|style|template)\b[\s\S]*?<\/\1>/gi, " ");
  const links = (body.match(/<a\b[^>]*>/gi) ?? []).map((tag) => stable(attr(tag, "href")));
  const alts = (body.match(/<img\b[^>]*>/gi) ?? []).map((tag) => attr(tag, "alt"));
  const text = body.replace(/<[^>]+>/g, " ").replace(/(©|&copy;)\s*\d{4}/g, "©").replace(/\s+/g, " ").trim();
  return JSON.stringify([title.trim(), canonicalOf(html), metas, jsonLd, links, alts, text]);
}

// ---------------------------------------------------------------- réseau et fichiers

export function createContext({ dist = "dist", fetchImpl = globalThis.fetch, log = console.log, wait } = {}) {
  const context = { dist: resolve(dist), log, key: "", wait: wait ?? ((ms) => new Promise((done) => setTimeout(done, ms))) };
  context.get = async (url) => {
    try {
      const response = await fetchImpl(url, {
        redirect: "manual",
        headers: { "user-agent": "cantrelle-indexnow", "cache-control": "no-cache" },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      return { status: response.status, robots: response.headers.get("x-robots-tag") ?? "", body: await response.text() };
    } catch (error) {
      return { status: 0, robots: "", body: "", error: error.name };
    }
  };
  context.fetch = fetchImpl;
  return context;
}

const distFile = (context, url) => join(context.dist, decodeURIComponent(new URL(url).pathname), "index.html");
const candidate = (context, url) => readFileSync(distFile(context, url), "utf8");
const localSitemaps = (context) => readSitemaps(async (name) => readFileSync(join(context.dist, name), "utf8"));
const publicSitemaps = (context) =>
  readSitemaps(async (name) => {
    const response = await context.get(`${ORIGIN}/${name}`);
    if (response.status !== 200) throw new Error(`${name} public : HTTP ${response.status}`);
    return response.body;
  });

export function findKey(context) {
  const names = readdirSync(context.dist).filter((name) => name.startsWith(KEY_PREFIX) && /^[A-Za-z0-9-]{8,128}\.txt$/.test(name));
  if (names.length !== 1) throw new Error("fichier clé IndexNow absent ou ambigu dans le build");
  const key = names[0].slice(0, -4);
  if (readFileSync(join(context.dist, names[0]), "utf8").trim() !== key) throw new Error("le contenu du fichier clé ne correspond pas à son nom");
  context.key = key;
  return key;
}

// ---------------------------------------------------------------- préparation (avant transfert)

export async function prepare(context) {
  const next = await localSitemaps(context);
  const previous = await publicSitemaps(context);
  const plan = { added: [], modified: [], removed: previous.filter((url) => !next.includes(url)), unchanged: [], uncertain: [] };

  for (const url of next) {
    if (isNoindex(candidate(context, url))) continue;
    if (!previous.includes(url)) {
      plan.added.push(url);
      continue;
    }
    const live = await context.get(url);
    if (live.status === 404 || live.status === 410) plan.added.push(url);
    else if (live.status !== 200) plan.uncertain.push(url);
    else if (signature(live.body) !== signature(candidate(context, url))) plan.modified.push(url);
    else plan.unchanged.push(url);
  }

  if (plan.uncertain.length > next.length * 0.2) throw new Error("site public trop souvent illisible : comparaison non fiable");
  return plan;
}

// ---------------------------------------------------------------- vérification (après transfert)

async function confirmDeployment(context, next) {
  const key = findKey(context);
  const served = await context.get(`${ORIGIN}/${key}.txt`);
  if (served.status !== 200 || served.body.trim() !== key) throw new Error(`fichier clé public non conforme (HTTP ${served.status})`);
  for (let attempt = 0; ; attempt += 1) {
    const live = await publicSitemaps(context);
    if (live.join("\n") === next.join("\n")) return;
    if (attempt === 1) throw new Error("le sitemap public ne correspond pas au build : état incertain");
    await context.wait(20000);
  }
}

async function confirmPage(context, url) {
  const live = await context.get(url);
  if (live.status !== 200) return `HTTP ${live.status}`;
  if (canonicalOf(live.body) !== url) return "canonique différente";
  if (isNoindex(live.body, live.robots)) return "noindex";
  if (signature(live.body) !== signature(candidate(context, url))) return "page publique différente du build";
  return "";
}

async function confirmRemoval(context, url) {
  const live = await context.get(url);
  if ([301, 308, 404, 410].includes(live.status)) return "";
  if (live.status === 200 && isNoindex(live.body, live.robots)) return "";
  return `retrait non confirmé (HTTP ${live.status})`;
}

export async function verify(context, { added = [], modified = [], removed = [] }) {
  const next = await localSitemaps(context);
  await confirmDeployment(context, next);
  const ready = [];
  const rejected = [];
  for (const url of new Set([...added, ...modified])) {
    const reason = isSubmittable(url) && next.includes(url) ? await confirmPage(context, url) : "hors sitemap du build";
    if (reason) rejected.push({ url, reason });
    else ready.push(url);
  }
  for (const url of new Set(removed)) {
    const reason = isSubmittable(url) && !next.includes(url) ? await confirmRemoval(context, url) : "pas une suppression";
    if (reason) rejected.push({ url, reason });
    else ready.push(url);
  }
  return { urls: [...new Set(ready)].sort(), rejected };
}

// ---------------------------------------------------------------- envoi

const MEANING = {
  200: "reçue (ne garantit pas l'indexation)",
  202: "reçue, validation de la clé en attente",
  400: "format refusé",
  403: "clé refusée",
  422: "URL hors périmètre ou schéma refusé",
  429: "trop de requêtes : à reprendre plus tard",
};

export async function submit(context, urls, { send = false } = {}) {
  if (urls.length === 0) return { ok: true, posted: false, message: "liste vide : aucun envoi" };
  if (urls.length > MAX_URLS || !urls.every(isSubmittable)) return { ok: false, posted: false, message: "lot refusé avant envoi" };
  if (!send) return { ok: true, posted: false, message: `essai à blanc : ${urls.length} URL, aucun envoi` };
  const key = context.key || findKey(context);
  let response;
  try {
    response = await context.fetch(ENDPOINT, {
      method: "POST",
      headers: { "content-type": "application/json; charset=utf-8" },
      body: JSON.stringify({ host: new URL(ORIGIN).hostname, key, keyLocation: `${ORIGIN}/${key}.txt`, urlList: urls }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (error) {
    return { ok: false, posted: true, status: 0, message: `échec réseau (${error.name}) : notification non confirmée` };
  }
  const { status } = response;
  const retry = status === 429 ? response.headers.get("retry-after") : null;
  const meaning = MEANING[status] ?? (status >= 500 ? "erreur du service" : "réponse inattendue");
  return {
    ok: status === 200 || status === 202,
    posted: true,
    status,
    message: `HTTP ${status} : ${meaning}${retry ? ` (Retry-After ${retry})` : ""}`,
  };
}

// ---------------------------------------------------------------- ligne de commande

export function initialList(urls) {
  return urls.filter((url) => {
    const path = new URL(url).pathname;
    return path === "/" || path === "/developpement-web-amiens/" || path === "/regions/" || /^\/regions\/[^/]+\/$/.test(path);
  });
}

export async function run(argv, context, env = {}) {
  const [mode, ...rest] = argv;
  const send = rest.includes("--send");
  const planIndex = rest.indexOf("--plan");
  const planPath = planIndex >= 0 ? rest[planIndex + 1] : join(tmpdir(), "indexnow-plan.json");
  const say = (line) => context.log(`[indexnow] ${context.key ? line.split(context.key).join("***") : line}`);
  const summary = (line) => env.GITHUB_STEP_SUMMARY && appendFileSync(env.GITHUB_STEP_SUMMARY, `${line}\n`);
  const warn = (line) => {
    say(`AVERTISSEMENT : ${line}`);
    if (env.GITHUB_ACTIONS) context.log(`::warning title=IndexNow::${line}`);
    summary(`**Avertissement IndexNow** : ${line}`);
  };
  const list = (urls) => urls.forEach((url) => say(`  ${url}`));

  try {
    say(`${new Date().toISOString()} mode ${mode}${send ? " (envoi réel)" : " (sans envoi)"}`);
    if (mode === "prepare") {
      findKey(context);
      const plan = await prepare(context);
      writeFileSync(planPath, JSON.stringify(plan));
      say(`ajoutées ${plan.added.length}, modifiées ${plan.modified.length}, supprimées ${plan.removed.length}, inchangées ${plan.unchanged.length}, illisibles ${plan.uncertain.length}`);
      list([...plan.added, ...plan.modified, ...plan.removed]);
      if (plan.uncertain.length) warn(`${plan.uncertain.length} page(s) publique(s) illisible(s), non notifiées`);
      return 0;
    }

    let batch;
    if (mode === "notify") {
      if (!existsSync(planPath)) {
        warn("préparation absente ou en échec : aucun envoi");
        return 1;
      }
      batch = JSON.parse(readFileSync(planPath, "utf8"));
    } else if (mode === "initial") {
      batch = { added: initialList(await localSitemaps(context)) };
    } else if (mode === "manual") {
      batch = { modified: rest.filter((arg) => arg.startsWith("https://")) };
    } else {
      say("mode inconnu : prepare, notify, initial ou manual");
      return 1;
    }

    const planned = (batch.added?.length ?? 0) + (batch.modified?.length ?? 0) + (batch.removed?.length ?? 0);
    if (planned === 0) {
      say("liste vide : aucun envoi");
      return 0;
    }
    const { urls, rejected } = await verify(context, batch);
    rejected.forEach(({ url, reason }) => warn(`écartée ${url} : ${reason}`));
    say(`${urls.length} URL confirmée(s) sur ${planned}`);
    list(urls);
    const result = await submit(context, urls, { send });
    say(result.message);
    summary(`IndexNow : ${urls.length} URL, ${result.message}\n${urls.map((url) => `- ${url}`).join("\n")}`);
    if (!result.ok) warn(`notification échouée (${result.message}) ; reprise manuelle : mode « manual » avec les URL ci-dessus`);
    return result.ok && rejected.length === 0 ? 0 : 1;
  } catch (error) {
    warn(`${error.message} : aucun envoi`);
    return 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = await run(process.argv.slice(2), createContext(), process.env);
}
