// Tests IndexNow : tout le réseau est simulé, aucun appel réel n'est possible.
//   node --test scripts/indexnow.test.mjs
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";
import {
  ENDPOINT, ORIGIN, createContext, initialList, isSubmittable, parseSitemap, prepare, run, signature, submit,
} from "./indexnow.mjs";

globalThis.fetch = () => {
  throw new Error("appel réseau réel interdit dans les tests");
};

const KEY = "8ce3aaaaaaaaaaaaaaaaaaaaaaaaaaaa"; // clé factice
const NS = 'xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"';
const url = (path) => ORIGIN + path;
const index = `<?xml version="1.0"?><sitemapindex ${NS}><sitemap><loc>${url("/sitemap-0.xml")}</loc></sitemap></sitemapindex>`;
const urlset = (paths) => `<?xml version="1.0"?><urlset ${NS}>${paths.map((p) => `<url><loc>${p.startsWith("http") ? p : url(p)}</loc></url>`).join("")}</urlset>`;
const page = (path, { text = "Contenu", nav = "Accueil", robots = "", uid = "a1", hash = "AAA", year = 2026 } = {}) =>
  `<!doctype html><html><head><title>T ${path}</title><link rel="canonical" href="${url(path)}">${robots ? `<meta name="robots" content="${robots}">` : ""}<link rel="stylesheet" href="/_astro/page.${hash}.css"></head><body><nav><a href="/">${nav}</a></nav><astro-island uid="${uid}" component-url="/_astro/X.${hash}.js"></astro-island><main class="c-${hash}">  ${text}  </main><footer>© ${year}</footer></body></html>`;

const dirs = [];
after(() => dirs.forEach((dir) => rmSync(dir, { recursive: true, force: true })));

function build(pages, { sitemap = Object.keys(pages), key = KEY } = {}) {
  const dir = mkdtempSync(join(tmpdir(), "indexnow-"));
  dirs.push(dir);
  writeFileSync(join(dir, "sitemap-index.xml"), index);
  writeFileSync(join(dir, "sitemap-0.xml"), urlset(sitemap));
  if (key !== null) writeFileSync(join(dir, `${KEY}.txt`), key);
  for (const [path, html] of Object.entries(pages)) {
    mkdirSync(join(dir, path), { recursive: true });
    writeFileSync(join(dir, path, "index.html"), html);
  }
  return dir;
}

/** Site public simulé : routes = { chemin: html | {status} | "timeout" }. */
function site(routes, { post = 200, retryAfter } = {}) {
  const posts = [];
  const logs = [];
  const fetchImpl = async (target, options = {}) => {
    if (options.method === "POST") {
      assert.equal(target, ENDPOINT);
      posts.push({ headers: options.headers, body: JSON.parse(options.body) });
      if (post === "timeout") throw Object.assign(new Error("t"), { name: "TimeoutError" });
      return new Response(null, { status: post, headers: retryAfter ? { "retry-after": retryAfter } : {} });
    }
    const route = routes[new URL(target).pathname];
    if (route === "timeout") throw Object.assign(new Error("t"), { name: "TimeoutError" });
    if (route === undefined) return new Response("absent", { status: 404 });
    if (typeof route === "string") return new Response(route, { status: 200 });
    return new Response(route.body ?? "", { status: route.status, headers: route.headers });
  };
  return { fetchImpl, posts, logs, context: (dist) => createContext({ dist, fetchImpl, log: (line) => logs.push(line), wait: async () => {} }) };
}

const live = (pages, extra = {}) => ({
  "/sitemap-index.xml": index,
  "/sitemap-0.xml": urlset(Object.keys(pages)),
  [`/${KEY}.txt`]: KEY,
  ...pages,
  ...extra,
});

const planFile = () => {
  const dir = mkdtempSync(join(tmpdir(), "indexnow-plan-"));
  dirs.push(dir);
  return join(dir, "plan.json");
};

test("URL : domaine, forme et exclusions", () => {
  assert.ok(isSubmittable(url("/")));
  assert.ok(isSubmittable(url("/regions/bretagne/")));
  for (const bad of [
    "https://www.cantrelle-studio.com/", "http://cantrelle-studio.com/", "https://exemple.fr/", "https://cantrelle-studio.com:8443/",
    "https://u:p@cantrelle-studio.com/", url("/contact/?x=1"), url("/contact/#a"), url("/sitemap-index.xml"), url("/robots.txt"),
    url(`/${KEY}.txt`), url("/_astro/a.js"), url("/404.html"), url("/404/"), url("/design-lab/"), url("/politique-confidentialite/"), "pas une url",
  ]) assert.equal(isSubmittable(bad), false, bad);
});

test("sitemap invalide ou manquant", async () => {
  assert.throws(() => parseSitemap("<html></html>", "urlset"));
  assert.throws(() => parseSitemap(`<urlset ${NS}><url><loc>${url("/")}</loc></url>`, "urlset"));
  const dist = build({ "/": page("/") });
  rmSync(join(dist, "sitemap-0.xml"));
  const s = site(live({ "/": page("/") }));
  await assert.rejects(prepare(s.context(dist)));
});

test("comparaison : nouvelle, modifiée, inchangée, supprimée, variation technique, doublon, hors domaine, noindex", async () => {
  const before = { "/": page("/"), "/a/": page("/a/", { text: "ancien" }), "/vieux/": page("/vieux/") };
  const next = {
    "/": page("/", { uid: "zz9", hash: "BBB", year: 2027, text: "Contenu" }),
    "/a/": page("/a/", { text: "nouveau" }),
    "/b/": page("/b/"),
    "/secret/": page("/secret/", { robots: "noindex" }),
  };
  const dist = build(next, { sitemap: ["/", "/", "/a/", "/b/", "/secret/", "https://exemple.fr/x/"] });
  const plan = await prepare(site(live(before)).context(dist));
  assert.deepEqual(plan.added, [url("/b/")]);
  assert.deepEqual(plan.modified, [url("/a/")]);
  assert.deepEqual(plan.unchanged, [url("/")]);
  assert.deepEqual(plan.removed, [url("/vieux/")]);
});

test("changement de navigation commune : toutes les pages concernées", async () => {
  const before = { "/": page("/"), "/a/": page("/a/") };
  const dist = build({ "/": page("/", { nav: "Zones" }), "/a/": page("/a/", { nav: "Zones" }) });
  const plan = await prepare(site(live(before)).context(dist));
  assert.deepEqual(plan.modified, [url("/"), url("/a/")]);
});

test("signature : métadonnées et données structurées comptent", () => {
  const ld = (v) => page("/").replace("</head>", `<script type="application/ld+json">${v}</script></head>`);
  assert.equal(signature(ld('{"a":1,"b":2}')), signature(ld('{ "b": 2, "a": 1 }')));
  assert.notEqual(signature(ld('{"a":1}')), signature(ld('{"a":2}')));
  assert.notEqual(signature(page("/")), signature(page("/").replace("<title>T /", "<title>Autre /")));
});

test("cycle complet : préparation, transfert, notification unique", async () => {
  const before = { "/": page("/"), "/vieux/": page("/vieux/") };
  const next = { "/": page("/", { text: "neuf" }), "/b/": page("/b/") };
  const dist = build(next);
  const plan = planFile();
  assert.equal(await run(["prepare", "--plan", plan], site(live(before)).context(dist)), 0);
  const after_ = site(live(next));
  assert.equal(await run(["notify", "--plan", plan, "--send"], after_.context(dist)), 0);
  assert.equal(after_.posts.length, 1);
  const { body, headers } = after_.posts[0];
  assert.equal(headers["content-type"], "application/json; charset=utf-8");
  assert.equal(body.host, "cantrelle-studio.com");
  assert.equal(body.keyLocation, url(`/${KEY}.txt`));
  assert.deepEqual(body.urlList, [url("/"), url("/b/"), url("/vieux/")]);
  assert.ok(!after_.logs.join("\n").includes(KEY), "la clé ne doit pas apparaître dans les journaux");
});

test("sans --send : aucun POST", async () => {
  const next = { "/": page("/"), "/regions/": page("/regions/") };
  const s = site(live(next));
  assert.equal(await run(["initial"], s.context(build(next))), 0);
  assert.equal(s.posts.length, 0);
});

test("suppression : 5xx et page encore en ligne ne comptent pas", async () => {
  const next = { "/": page("/") };
  for (const [route, expected] of [[{ status: 503 }, 0], [{ status: 410 }, 1], [{ status: 301 }, 1], [page("/vieux/"), 0], [page("/vieux/", { robots: "noindex" }), 1], ["timeout", 0]]) {
    const plan = planFile();
    writeFileSync(plan, JSON.stringify({ removed: [url("/vieux/")] }));
    const s = site(live(next, { "/vieux/": route }));
    await run(["notify", "--plan", plan, "--send"], s.context(build(next)));
    assert.equal(s.posts.length, expected, JSON.stringify(route).slice(0, 40));
  }
});

test("après transfert : pages non confirmées écartées", async () => {
  const next = { "/": page("/", { text: "neuf" }), "/a/": page("/a/", { text: "neuf" }), "/b/": page("/b/") };
  const plan = planFile();
  writeFileSync(plan, JSON.stringify({ modified: Object.keys(next).map(url) }));
  const s = site(live(next, { "/a/": page("/a/", { text: "ancien" }), "/b/": { status: 500 } }));
  assert.equal(await run(["notify", "--plan", plan, "--send"], s.context(build(next))), 1);
  assert.deepEqual(s.posts[0].body.urlList, [url("/")]);
});

test("rien à envoyer : liste vide", async () => {
  const next = { "/": page("/") };
  const plan = planFile();
  const s = site(live(next));
  await run(["prepare", "--plan", plan], s.context(build(next)));
  assert.equal(await run(["notify", "--plan", plan, "--send"], s.context(build(next))), 0);
  assert.equal(s.posts.length, 0);
});

test("échec de préparation : aucun envoi à la notification", async () => {
  const next = { "/": page("/") };
  const plan = planFile();
  const down = site({ "/sitemap-index.xml": { status: 503 } });
  assert.equal(await run(["prepare", "--plan", plan], down.context(build(next))), 1);
  const s = site(live(next));
  assert.equal(await run(["notify", "--plan", plan, "--send"], s.context(build(next))), 1);
  assert.equal(s.posts.length, 0);
});

test("transfert échoué (ancien site encore en ligne) : aucun envoi", async () => {
  const before = { "/": page("/") };
  const next = { "/": page("/", { text: "neuf" }), "/b/": page("/b/") };
  const plan = planFile();
  const s = site(live(before));
  const dist = build(next);
  await run(["prepare", "--plan", plan], s.context(dist));
  assert.equal(await run(["notify", "--plan", plan, "--send"], s.context(dist)), 1);
  assert.equal(s.posts.length, 0);
});

test("clé absente ou incorrecte, en local ou en ligne : aucun envoi", async () => {
  const next = { "/": page("/") };
  for (const [dist, routes] of [
    [build(next, { key: null }), live(next)],
    [build(next, { key: "autre" }), live(next)],
    [build(next), live(next, { [`/${KEY}.txt`]: "autre" })],
    [build(next), live(next, { [`/${KEY}.txt`]: { status: 404 } })],
  ]) {
    const s = site(routes);
    assert.equal(await run(["manual", url("/"), "--send"], s.context(dist)), 1);
    assert.equal(s.posts.length, 0);
  }
});

test("réponses du service et délai dépassé", async () => {
  const dist = build({ "/": page("/") });
  for (const [post, ok] of [[200, true], [202, true], [400, false], [403, false], [422, false], [429, false], [500, false], [503, false], ["timeout", false]]) {
    const s = site({}, { post, retryAfter: "60" });
    const result = await submit(s.context(dist), [url("/")], { send: true });
    assert.equal(result.ok, ok, String(post));
    assert.equal(s.posts.length, 1, "aucune répétition automatique");
    if (post === 429) assert.match(result.message, /Retry-After 60/);
  }
});

test("lot initial : accueil, Amiens, hub et régions seulement", () => {
  const urls = ["/", "/contact/", "/developpement-web-amiens/", "/regions/", "/regions/corse/"].map(url);
  assert.deepEqual(initialList(urls), ["/", "/developpement-web-amiens/", "/regions/", "/regions/corse/"].map(url));
});
