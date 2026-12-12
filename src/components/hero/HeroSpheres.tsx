// HeroSpheres — CS-S6B/C/D/E/F. Contenu 3D pur de la direction "billes
// métalliques" (remplace HeroSculpture.tsx / la sculpture géométrique de
// CS-S6, abandonnée sur verdict esthétique humain). Concept : 3 sphères
// métalliques (le sujet), des filaments de vent en arrière-plan (le
// soutien visuel), et un déplacement droite -> centre piloté par le
// scroll, qui fait de la scène un fond permanent une fois recentrée.
//
// CS-S6D — changement conceptuel du MOUVEMENT (la lecture symbolique
// demandée par Sébastien) : la logique CS-S6C (orbites indépendantes +
// "respiration" de groupe synchronisée) est remplacée par une vraie
// HIÉRARCHIE ORBITALE à 2 niveaux — grosse sphère = centre de gravité
// stable, sphère moyenne orbite autour de la grosse (Terre autour du
// Soleil), petite sphère orbite autour de la moyenne (Lune autour de la
// Terre) et hérite donc indirectement du mouvement de la moyenne.
//
// CS-S6E — la grosse sphère ("le soleil") n'est plus quasi figée : elle
// suit désormais sa PROPRE ELLIPSE (demi-axes distincts, inclinée à ~25°
// par rotation rigide), plus lente et plus ample que nerveuse. Moyenne et
// petite continuent d'orbiter respectivement la grosse et la moyenne
// SANS changement de leur propre logique — elles héritent simplement de
// ce nouveau mouvement du centre via la composition de positions déjà en
// place depuis CS-S6D (medium = large.position + orbite, small =
// medium.position + orbite).
//
// CS-S6F — la Lune (petite) pouvait, dans de rares alignements de phase,
// s'approcher visuellement trop près du Soleil (grosse) : deux
// ajustements combinés corrigent cela — la Terre (moyenne) est reculée
// du Soleil (rayon d'orbite augmenté), et le plan orbital de la Lune est
// nettement plus incliné/transversal, à la fois pour réduire la
// fréquence des rapprochements et pour enrichir la lecture spatiale de
// son orbite. Voir §ANALYSE COLLISION ci-dessous pour le calcul exact.
//
// Toute la logique de position/énergie/pointeur vit ici et se relit
// directement depuis window.scrollY à chaque frame (aucun state React,
// aucun listener de scroll séparé à synchroniser avec Canvas — la lecture
// directe dans useFrame est plus simple et se fige naturellement dès que
// le frameloop passe en "demand", cf. HeroScene.tsx).
import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer, Line } from "@react-three/drei";
import * as THREE from "three";
// HOME ORBITAL V2 — l'environnement photographique (HeroEnvironmentImage.tsx,
// non modifié, simplement plus utilisé ici) est remplacé par un éclairage
// de studio procédural (Environment + Lightformer, voir plus bas).
// PROMPT_CLAUDE_CODE_BALL_GLB_3_CORPS_TAILLES_ORIGINALES.txt — les 3
// sphères procédurales sont remplacées par 3 instances de BALL.glb
// (mêmes geometry/material, scales distincts). Succède au test A/B à 1
// sphère (PROMPT_CLAUDE_CODE_TEST_BALL_GLB_HERO.txt / HeroBallGlb.tsx,
// désormais superflu).
import { useHeroBallModel } from "./useHeroBallModel";
import type { HeroSphereAnchor } from "./HeroScene";

interface HeroSpheresProps {
  /** prefers-reduced-motion actif : pose stable/apaisée (voir §14 CS-S6B). */
  reducedMotion: boolean;
  /** Pointeur "souris fine" détecté (desktop) : autorise l'influence pointeur. */
  pointerEnabled: boolean;
  pointerRef: React.RefObject<{ x: number; y: number; active?: boolean }>;
  /** V2 ANCRAGE RESPONSIVE 3D ÉTAPE 2 — ancre mesurée sur `.home-hero__stage`
   * (voir HeroScene.tsx) : centre réel de la colonne droite du Hero, plus
   * la hauteur du header. `null` tant que la première mesure n'est pas
   * encore disponible (repli sur `RIGHT_FRACTION`, voir plus bas). */
  heroAnchor: HeroSphereAnchor | null;
}

// Palette — reflets ivoire, accent Ember ponctuel via la lumière plutôt
// que via la couleur du matériau (une bille entièrement orange serait
// "trop orange", interdit explicitement depuis CS-S6B). Le matériau des
// sphères vient désormais du GLB (BALL.glb, "Material.001") depuis le
// passage aux 3 corps modélisés — plus de matériau procédural graphite
// déclaré ici (CS-S13 : `GRAPHITE_METAL`/`sphereMaterial`, dead code,
// supprimés).
const IVORY = "#F1EFE8";
const EMBER = "#E45F36";
const NEUTRAL_SECONDARY = "#A5A8AE";
// CS-H02 — reflet cuivre = accent-soft officiel (--color-accent-soft).
const COPPER = "#FF8A5C";
const SOFT_EDGE = 0.3; // fraction du panneau consacrée au fondu des bords
const ENV_FILL_INTENSITY = 0.28;

// HOME ORBITAL V2 — réaction globale très légère de la scène au pointeur
// (yaw/pitch d'un groupe parent, jamais cumulée : cible proportionnelle à la
// position du pointeur, retour exact à 0 hors fenêtre). Ce n'est pas un
// drag : aucun clic, aucune capture.
const POINTER_YAW_MAX = 0.055; // rad ≈ 3.2°
const POINTER_PITCH_MAX = 0.035; // rad ≈ 2.0°
const POINTER_REACTION_LAMBDA = 3;

// --- Rig (translation globale droite -> centre au scroll, CS-S6B/C, INCHANGÉ) -
// V2 ANCRAGE RESPONSIVE 3D ÉTAPE 2 — `RIGHT_FRACTION` (fraction arbitraire
// du viewport R3F plein écran, sans lien avec la vraie zone DOM
// `.home-hero__stage`) ne pilote plus le positionnement réel : conservée
// UNIQUEMENT comme repli tant que `heroAnchor` (mesuré dans HeroScene.tsx,
// même principe que l'ancrage du téléphone sur /sites-professionnels/)
// n'est pas encore disponible. RIG_LAMBDA/FILAMENTS_LAMBDA (amortissement)
// INCHANGÉS.
const RIGHT_FRACTION = 0.27;
const RIG_LAMBDA = 3.2;
const FILAMENTS_LAMBDA = 2.0;

// --- Énergie liée à la vitesse de scroll (CS-S6B/C, mécanisme INCHANGÉ) ---
// CS-S6D §6 : "elle peut accentuer légèrement ces mouvements, mais
// l'identité de la scène doit désormais venir surtout de la relation
// orbitale" — l'énergie module maintenant le RAYON des orbites (léger
// gonflement pendant un scroll actif), pas leur vitesse angulaire : la
// lisibilité de la hiérorchie ne doit jamais dépendre de la vitesse de
// scroll de l'utilisateur.
const ENERGY_ATTACK_LAMBDA = 9;
const ENERGY_RELEASE_LAMBDA = 1.4;
const VELOCITY_FOR_MAX_ENERGY = 1800;
const ENERGY_ORBIT_BOOST = 0.3;

// --- CS-S6D §5/§6 — HIÉRARCHIE ORBITALE -----------------------------------
// Rayons choisis pour qu'une orbite à rayon CONSTANT (cercle plat incliné,
// voir orbitOffset ci-dessous — jamais une combinaison de sinus à
// amplitudes différentes par axe, qui dégénérerait à un rayon 3D plus
// petit à certains angles) reste toujours strictement supérieure à la
// somme des deux rayons de sphères + une marge (aucun chevauchement
// géométrique possible par construction, pas seulement "en général").
const LARGE_RADIUS = 0.5;
const MEDIUM_RADIUS = 0.34;
const SMALL_RADIUS = 0.22;
// CS-S6F — marge relevée (0.12 -> 0.16) : filet de sécurité (CS-S6C)
// renforcé en complément des deux ajustements de ce sprint (voir §CS-S6F
// plus bas pour l'analyse complète du risque de collision visuelle
// Lune/Soleil et la justification chiffrée de la combinaison retenue).
const REPULSION_MARGIN = 0.16;

// V2 HERO 3D RÉDUCTION 20% — au chargement (Hero, progress scroll = 0),
// les 3 sphères sont rendues 20% plus petites et leurs orbites (rayons
// UNIQUEMENT — angle/phase/vitesse/tilt intacts) 20% plus compactes, pour
// une composition plus resserrée. Dès la fin du Hero (progress -> 1),
// `heroFactor` vaut 1 et tout redevient BIT POUR BIT l'état déjà validé.
// Volontairement un simple facteur d'échelle appliqué aux constantes de
// rayon existantes (pas de nouvelle position/ancrage) : la logique
// orbitale (Terre autour du Soleil, Lune autour de la Terre, phases, sens,
// vitesse) n'est ni remplacée ni court-circuitée, seule son amplitude
// spatiale varie temporairement.
const HERO_SIZE_FACTOR = 0.8;

// CS-H06 — CADRAGE GRANDS ÉCRANS. Le Hero DOM fait ~700 px de haut quelle que
// soit la fenêtre, alors que la scène (fixed plein viewport) grandit avec la
// HAUTEUR de la fenêtre : au-delà de ~1080 px de haut, Terre/Lune (et le
// Soleil à 1440 px de haut) passaient derrière la section suivante, opaque.
// Au-dessus de cette hauteur de référence UNIQUEMENT, le rig est réduit de
// REF_H/hauteur et remonté de SHIFT × (hauteur - REF_H) pixels ; l'effet
// s'estompe avec le progress de scroll (le recentrage de fond reste celui
// d'origine). À ≤ 1080 px de haut : facteur 1, décalage 0 = comportement H05.
const FIT_REF_HEIGHT = 1080;
const FIT_SHIFT_UP = 0.5;

// Sphère 1 — LA GROSSE ("le soleil") : centre de gravité du système.
// CS-S6E — la dérive 3 axes quasi imperceptible de CS-S6D ("elle ne
// semble vraiment réagir que lorsqu'une autre sphère la touche ou passe
// près d'elle", verdict Sébastien) est remplacée par une vraie ELLIPSE
// PROPRE : demi-grand axe / demi-petit axe distincts (une vraie ellipse,
// pas un cercle), inclinée d'environ 25° pour une trajectoire "un peu
// plus diagonale" (demande explicite). L'inclinaison se fait par
// ROTATION RIGIDE autour de l'axe de la caméra (Z) — une rotation
// préserve exactement la forme et les longueurs de l'ellipse (contrairement
// à une combinaison de sinus à amplitudes différentes par axe, qui l'aurait
// déformée) et donne un résultat prévisible "à l'écran" (le spectateur voit
// une ellipse inclinée de ~25°, quel que soit l'angle de caméra). Vitesse
// la plus lente et l'amplitude la plus "ample mais pas nerveuse" du trio :
// "elle reste le centre, elle ne doit pas devenir la sphère la plus
// agitée" (prompt §3-D).
const LARGE_ANCHOR = new THREE.Vector3(-0.05, 0.2, 0.1);
const SUN_ELLIPSE_A = 0.32; // demi-grand axe (unités scène)
const SUN_ELLIPSE_B = 0.16; // demi-petit axe — ratio 2:1, ellipse nettement visible, pas un cercle
// V2 HERO 3D VITESSE/ESPACEMENT — vitesse angulaire réduite de 60% (×0.4)
// sur les 3 orbites (soleil/terre/lune), demande explicite "ralentir
// globalement sans figer la scène". Valeur d'origine (CS-S6E) : 0.22 rad/s.
const SUN_ELLIPSE_SPEED = 0.088; // rad/s — période ≈ 71,4 s, la plus lente du système
const SUN_ELLIPSE_PHASE = 0.4;
const SUN_ELLIPSE_TILT_ANGLE = THREE.MathUtils.degToRad(25); // demande explicite : "une rotation de 25 degrés"
const SUN_ELLIPSE_TILT_AXIS = new THREE.Vector3(0, 0, 1); // autour de l'axe caméra : rotation "à l'écran", pas de raccourci de perspective
const SUN_ELLIPSE_DEPTH_AMPLITUDE = 0.05; // légère respiration de profondeur (Z), indépendante du plan de l'ellipse — touche "organique/cosmique" discrète

/** Position sur l'ellipse du soleil à l'angle donné, ellipse construite à
 * plat dans le plan XY (demi-axes a/b distincts, donc une vraie ellipse)
 * puis inclinée par rotation rigide — forme et longueurs exactement
 * préservées, seule l'orientation change. */
function sunEllipseOffset(angle: number, out: THREE.Vector3) {
  out.set(Math.cos(angle) * SUN_ELLIPSE_A, Math.sin(angle) * SUN_ELLIPSE_B, 0);
  out.applyAxisAngle(SUN_ELLIPSE_TILT_AXIS, SUN_ELLIPSE_TILT_ANGLE);
  out.z += Math.sin(angle * 1.3) * SUN_ELLIPSE_DEPTH_AMPLITUDE;
  return out;
}

// Sphère 2 — LA MOYENNE ("Terre") : orbite autour de la grosse ("Soleil").
// CS-S6F §4 — AJUSTEMENT 1 : rayon reculé de 1.0 à 1.45 ("légère à
// modérée", pas un éloignement extrême — reste dans la zone élégante de
// composition, vérifié par capture réelle). Objectif : réduire fortement
// la possibilité que la Lune (orbite imbriquée, voir plus bas) s'approche
// visuellement trop près du Soleil. Voir §ANALYSE COLLISION plus bas pour
// le calcul exact. Vitesse et inclinaison inchangées depuis CS-S6D.
// V2 HERO 3D VITESSE/ESPACEMENT — rayon encore augmenté (1.45 -> 1.9) pour
// écarter davantage la Terre du Soleil ET, combiné à SMALL_ORBIT_RADIUS
// inchangé, rendre la collision visuelle Soleil/Lune géométriquement
// IMPOSSIBLE par construction (plus seulement atténuée par la répulsion
// douce) — voir §ANALYSE COLLISION mise à jour plus bas. Vitesse réduite
// de 60% (×0.4) comme les deux autres orbites (valeur d'origine : 0.5 rad/s).
const MEDIUM_ORBIT_RADIUS = 1.9;
const MEDIUM_ORBIT_SPEED = 0.2; // rad/s
const MEDIUM_PHASE = 4.2; // POLISH FINAL : départ en bas-gauche du Soleil (était 0.6, haut-droite, masqué par le header) — seule la phase de départ change
const MEDIUM_TILT_AXIS = new THREE.Vector3(1, 0.15, 0).normalize();
const MEDIUM_TILT_ANGLE = 0.45; // rad

// Sphère 3 — LA PETITE ("Lune") : orbite autour de la moyenne (hérite donc
// de son mouvement, et maintenant indirectement de l'ellipse du Soleil
// aussi). Rayon inchangé (0.72 — "préserver sa dynamique plus vive",
// prompt §12-B ne demande pas de la réduire). CS-S6F §5 — AJUSTEMENT 2 :
// plan orbital nettement PLUS incliné et transversal par rapport à celui
// de la moyenne (axe (0.15, 0.4, 1) au lieu de (0.3, 1, 0.25), angle
// porté de 0.7 à 1.05 rad soit ~60°) — l'orbite lunaire coupe désormais
// l'espace selon une direction et une profondeur nettement différentes de
// celle de la Terre ("axe/plan incliné... lecture plus spatiale...
// profondeur plus crédible", prompt §5). Voir §ANALYSE COLLISION.
// V2 HERO 3D VITESSE/ESPACEMENT — rayon INCHANGÉ (le sprint ne demandait pas
// de réduire la Lune, seulement d'écarter la Terre — voir MEDIUM_ORBIT_RADIUS
// ci-dessus). Vitesse réduite de 60% (×0.4), valeur d'origine : 1.9 rad/s.
const SMALL_ORBIT_RADIUS = 0.72;
const SMALL_ORBIT_SPEED = 0.76; // rad/s — reste nettement plus vif que la moyenne
const SMALL_PHASE = 5.6; // POLISH FINAL : Lune lisible près de la Terre au chargement (était 2.2) — phase de départ uniquement
const SMALL_TILT_AXIS = new THREE.Vector3(0.15, 0.4, 1).normalize();
const SMALL_TILT_ANGLE = 1.05; // rad (~60°)

// --- V2 HERO 3D VITESSE/ESPACEMENT — ANALYSE COLLISION LUNE/SOLEIL --------
// La Lune orbite la Terre à rayon constant SMALL_ORBIT_RADIUS ; la Terre
// orbite le Soleil à rayon constant MEDIUM_ORBIT_RADIUS. Par inégalité
// triangulaire, la distance Soleil↔Lune ne peut JAMAIS descendre en
// dessous de |MEDIUM_ORBIT_RADIUS − SMALL_ORBIT_RADIUS| = |1.9−0.72| =
// 1.18, quel que soit l'angle des deux orbites. Un chevauchement est
// géométriquement IMPOSSIBLE dans tous les cas dès que cette borne dépasse
// LARGE_RADIUS + SMALL_RADIUS + REPULSION_MARGIN = 0.5+0.22+0.16 = 0.88
// (seuil de contact) : c'est désormais le cas, avec une marge de 0.30 unité
// au-delà du seuil (contre un déficit de 0.15 unité en CS-S6F, où la
// garantie ne reposait encore que sur la répulsion douce en filet de
// sécurité). La paire Soleil↔Lune est donc protégée PAR CONSTRUCTION, au
// même titre que les paires Soleil↔Terre et Terre↔Lune — plus seulement
// "réduite en fréquence" par l'inclinaison du plan lunaire (conservée
// telle quelle, elle enrichit toujours la lecture spatiale de l'orbite).

/** Décalage circulaire à rayon CONSTANT : un cercle plat dans le plan XY,
 * incliné (rotation rigide, donc longueur préservée) autour de `tiltAxis`.
 * Garantit que la distance au centre de l'orbite ne varie JAMAIS avec
 * l'angle — condition nécessaire pour que "rayon > somme des rayons +
 * marge" empêche réellement tout chevauchement géométrique. */
function orbitOffset(radius: number, angle: number, tiltAxis: THREE.Vector3, tiltAngle: number, out: THREE.Vector3) {
  out.set(Math.cos(angle) * radius, Math.sin(angle) * radius, 0);
  out.applyAxisAngle(tiltAxis, tiltAngle);
  return out;
}

// --- CS-H03 — TRACÉS D'ORBITES (Terre autour du Soleil, Lune autour de la Terre)
// Cercle unitaire plat (plan XY), fermé, échantillonné une fois. Il reçoit
// exactement l'inclinaison de l'orbite correspondante (même axe/angle que
// orbitOffset, qui fait out.applyAxisAngle(axe, angle) = rotation par ce
// quaternion) ; son échelle uniforme = rayon orbital effectif de la frame
// (heroFactor × énergie), sa position = centre actuel du parent. Les tracés
// vivent DANS le groupe du rig : ils héritent donc de sa translation, de son
// échelle et de la réaction au curseur sans aucune transformation dupliquée.
const ORBIT_SEGMENTS = 128;
const ORBIT_A_COLOR = COPPER; // Terre autour du Soleil
const ORBIT_B_COLOR = IVORY; // Lune autour de la Terre
const ORBIT_A_OPACITY = 0.16;
const ORBIT_B_OPACITY = 0.10;
const ORBIT_A_QUATERNION = new THREE.Quaternion().setFromAxisAngle(MEDIUM_TILT_AXIS, MEDIUM_TILT_ANGLE);
const ORBIT_B_QUATERNION = new THREE.Quaternion().setFromAxisAngle(SMALL_TILT_AXIS, SMALL_TILT_ANGLE);

// --- CS-H04 — MAGNÉTISME DE LA TERRE AU CURSEUR ---------------------------
// Attraction ANGULAIRE (tangentielle) : le curseur n'ajoute jamais de vecteur
// XY à la Terre ; il décale temporairement et de façon bornée son ANGLE sur
// son orbite (même centre, même rayon, même plan => elle reste sur le tracé A).
// Le Soleil ne suit pas la souris ; la Lune garde sa rotation nominale autour
// de la position réelle de la Terre. Variante retenue : voir rapport H04.
const MAG_MAX_PHASE = 0.12; // rad (~7°) — borne de l'écart angulaire
const MAG_LAMBDA = 3; // lissage (damp, indépendant du framerate)
const MAG_MAX_RATE = 0.15; // rad/s — vitesse max de variation du décalage
const MAG_INNER_PX = 140; // pleine influence en deçà (px CSS)
const MAG_OUTER_PX = 240; // influence nulle au-delà (fade smoothstep)
const MAG_PULL_PX = 120; // distance tangentielle pour saturer la tirée
const MAG_TANGENT_MIN_PX = 20; // px/rad : en deçà, orbite vue de chant => atténuation
const MAG_EPS = 0.05; // rad, pas d'échantillonnage de la tangente écran
const MAG_MAX_DELTA = 1 / 20; // s, borne du delta (reprise après onglet caché)
const _magLocal = new THREE.Vector3();
const _magA = new THREE.Vector3();
const _magB = new THREE.Vector3();
const _magOff = new THREE.Vector3();
const smoothstep01 = (edge0: number, edge1: number, x: number) => {
  const t = THREE.MathUtils.clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
};

/** Point de l'orbite nominale de la Terre à `angle`, projeté en pixels CSS
 * (rig.matrixWorld doit être à jour). Fonction de module : aucune closure ni
 * allocation par frame. */
function projectEarthPoint(
  angle: number,
  radius: number,
  center: THREE.Vector3,
  rig: THREE.Object3D,
  camera: THREE.Camera,
  sw: number,
  sh: number,
  out: THREE.Vector3,
) {
  orbitOffset(radius, angle, MEDIUM_TILT_AXIS, MEDIUM_TILT_ANGLE, _magOff);
  out.copy(center).add(_magOff).applyMatrix4(rig.matrixWorld).project(camera);
  out.x = (out.x * 0.5 + 0.5) * sw;
  out.y = (0.5 - out.y * 0.5) * sh;
}

export default function HeroSpheres({ reducedMotion, pointerEnabled, pointerRef, heroAnchor }: HeroSpheresProps) {
  const invalidate = useThree((s) => s.invalidate);
  const rigRef = useRef<THREE.Group>(null);
  const pointerGroupRef = useRef<THREE.Group>(null);
  const pointerYaw = useRef(0);
  const pointerPitch = useRef(0);
  const filamentsRigRef = useRef<THREE.Group>(null);
  const largeMeshRef = useRef<THREE.Mesh>(null);
  const mediumMeshRef = useRef<THREE.Mesh>(null);
  const smallMeshRef = useRef<THREE.Mesh>(null);
  // CS-H03 — tracés d'orbites (voir ORBIT_* ci-dessus).
  const orbitARef = useRef<THREE.LineLoop>(null);
  const orbitBRef = useRef<THREE.LineLoop>(null);
  const magPhase = useRef(0); // CS-H04 — décalage angulaire magnétique de la Terre (rad)
  const orbitGeometry = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i < ORBIT_SEGMENTS; i++) {
      const a = (i / ORBIT_SEGMENTS) * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(a), Math.sin(a), 0));
    }
    return new THREE.BufferGeometry().setFromPoints(pts);
  }, []);
  const orbitMaterials = useMemo(() => {
    const make = (color: string, opacity: number) =>
      new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false });
    return { a: make(ORBIT_A_COLOR, ORBIT_A_OPACITY), b: make(ORBIT_B_COLOR, ORBIT_B_OPACITY) };
  }, []);
  useEffect(
    () => () => {
      orbitGeometry.dispose();
      orbitMaterials.a.dispose();
      orbitMaterials.b.dispose();
    },
    [orbitGeometry, orbitMaterials],
  );

  // Vecteurs/positions réutilisés chaque frame — alloués une seule fois
  // (pas de `new THREE.Vector3()` par frame). Initialisées à l'angle de
  // phase de départ (pas à l'origine) pour que la position JSX affichée
  // avant le tout premier useFrame soit déjà la bonne, sans flash.
  const largeOffsetVec = useRef(sunEllipseOffset(SUN_ELLIPSE_PHASE, new THREE.Vector3()));
  const largePos = useRef(LARGE_ANCHOR.clone().add(largeOffsetVec.current));
  const mediumOffsetVec = useRef(orbitOffset(MEDIUM_ORBIT_RADIUS, MEDIUM_PHASE, MEDIUM_TILT_AXIS, MEDIUM_TILT_ANGLE, new THREE.Vector3()));
  const smallOffsetVec = useRef(new THREE.Vector3());
  const mediumPos = useRef(largePos.current.clone().add(mediumOffsetVec.current));
  const smallPos = useRef(
    mediumPos.current
      .clone()
      .add(orbitOffset(SMALL_ORBIT_RADIUS, SMALL_PHASE, SMALL_TILT_AXIS, SMALL_TILT_ANGLE, smallOffsetVec.current)),
  );

  const rigX = useRef(0);
  const rigZ = useRef(0);
  const rigScale = useRef(1);
  const rigY = useRef(0);
  const filamentsRigX = useRef(0);
  const energy = useRef(0);
  const lastScrollY = useRef(0);
  const heroHeight = useRef(600);
  const measured = useRef(false);

  // Micro-sprint "sphères prêtes avant affichage" — le rig des 3 sphères
  // (JSX plus bas, `visible={revealed}`) reste caché jusqu'à ce que TOUTES
  // les conditions réelles soient réunies : environnement HDR assigné
  // (`envReady`, signalé par HeroEnvironmentImage — jamais un délai fixe)
  // ET ancrage DOM mesuré (`heroAnchor !== null`, prop). La géométrie/le
  // matériau du GLB sont déjà garantis prêts par construction : le corps de
  // ce composant ne s'exécute pas tant que le Suspense de `useHeroBallModel`
  // (via `useGLTF`) n'a pas résolu (vérifié par audit — aucune condition
  // supplémentaire à ajouter pour ça). `revealed` (state, pas seulement une
  // ref) est nécessaire pour que la prop JSX `visible` reflète le
  // basculement de façon stable : elle ne bascule qu'UNE FOIS, jamais
  // reréinitialisée par un futur re-render (ex. resize -> nouvel
  // `heroAnchor`) — exactement le "verrou de premier affichage" demandé
  // (prompt §4), jamais une ré-occultation au resize.
  const envReady = useRef(false);
  const revealedRef = useRef(false);
  const [revealed, setRevealed] = useState(false);
  // Référence STABLE (deps `[]`) : voir HeroEnvironmentImage.tsx — une
  // closure recréée à chaque rendu relancerait son effet de chargement
  // (téléchargement + bake PMREM en double).
  // HOME ORBITAL V2 — l'environnement procédural (Lightformer, bake unique)
  // est calculé par drei sur les toutes premières frames : on ne signale
  // « prêt » qu'après 3 frames d'animation, pour ne jamais révéler des
  // sphères sans reflets.
  useEffect(() => {
    let frames = 0;
    let raf = 0;
    const tick = () => {
      frames += 1;
      if (frames >= 3) {
        envReady.current = true;
        // CS-H06 — sous frameloop="demand" (reduced-motion) aucune frame
        // n'est planifiée toute seule : sans cette invalidation explicite,
        // useFrame ne revoyait jamais envReady et les sphères restaient
        // masquées. Appel unique, fini.
        invalidate();
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [invalidate]);

  // CS-H06 — reduced-motion : aucune boucle ; la pose statique ne suit le
  // scroll (repositionnement non animé déjà prévu) que par invalidation
  // ponctuelle à chaque événement de scroll.
  useEffect(() => {
    if (!reducedMotion) return;
    const onScroll = () => invalidate();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [reducedMotion, invalidate]);

  // PROMPT_CLAUDE_CODE_BALL_GLB_3_CORPS_TAILLES_ORIGINALES.txt — geometry
  // + material extraits UNE SEULE FOIS de BALL.glb (cache useGLTF, un seul
  // chargement réseau), partagés PAR RÉFÉRENCE par les 3 <mesh> plus bas
  // (pas de scene.clone(), le GLB ne contient qu'un mesh). `ballRawRadius`
  // = rayon du modèle brut, jamais mis à l'échelle : sert à convertir les
  // anciens rayons validés (LARGE/MEDIUM/SMALL_RADIUS, INCHANGÉS) en scale
  // par sphère, pour reproduire EXACTEMENT les proportions Soleil > Terre
  // > Lune d'avant le test GLB. Ne PAS appliquer le même scale aux 3.
  const { geometry: ballGeometry, rawRadius: ballRawRadius } = useHeroBallModel();

  // HOME ORBITAL V2 — matières : métal graphite sombre, une famille de trois
  // corps distincts par la matière et non par la couleur. Le matériau
  // d'origine du GLB (metalness 0.94 / roughness 0, miroir parfait) renvoyait
  // un paysage photographique ; il n'est plus utilisé ici.
  // CS-H02 — NB : `envMapIntensity` (4e argument) n'a AUCUN effet ici (three
  // r186 : scene.environmentIntensity l'écrase, test runtime CS-H02) ; valeurs
  // conservées telles quelles, l'intensité d'env se règle sur <Environment>.
  const sphereMaterials = useMemo(() => {
    const make = (color: string, metalness: number, roughness: number, envMapIntensity: number) =>
      new THREE.MeshStandardMaterial({ color, metalness, roughness, envMapIntensity });
    return {
      // Soleil : masse principale, graphite légèrement chaud, reflets plus présents.
      large: make("#7C818A", 0.92, 0.36, 3.3),
      // Terre : graphite neutre équilibré.
      medium: make("#80868F", 0.9, 0.36, 3.2),
      // Lune : plus froide, plus mate, un peu plus sombre.
      small: make("#60666E", 0.84, 0.5, 2.5),
    };
  }, []);
  useEffect(
    () => () => {
      sphereMaterials.large.dispose();
      sphereMaterials.medium.dispose();
      sphereMaterials.small.dispose();
    },
    [sphereMaterials],
  );
  // CS-H02 — texture de bords adoucis pour les Lightformers (générée UNE
  // seule fois, canvas 2D local, aucun asset réseau) : blanc au centre, fondu
  // vers le noir sur les bords. L'environnement étant noir hors sources, le
  // noir = « pas de lumière » : le reflet des softboxes devient une bande
  // à contours progressifs au lieu d'une fenêtre à arêtes vives.
  const softEdgeMap = useMemo(() => {
    const size = 128;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      const img = ctx.createImageData(size, size);
      const smooth = (u: number) => {
        const t = THREE.MathUtils.clamp(Math.min(u, 1 - u) / SOFT_EDGE, 0, 1);
        return t * t * (3 - 2 * t);
      };
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          const v = Math.round(255 * smooth((x + 0.5) / size) * smooth((y + 0.5) / size));
          const i = (y * size + x) * 4;
          img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
          img.data[i + 3] = 255;
        }
      }
      ctx.putImageData(img, 0, 0);
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.NoColorSpace;
    return texture;
  }, []);
  useEffect(() => () => softEdgeMap.dispose(), [softEdgeMap]);
  // Remplissage d'environnement très faible et neutre (évite les noirs
  // absolus sur les sphères) : couleur NEUTRAL atténuée, valeurs linéaires.
  const envFillColor = useMemo(() => new THREE.Color(NEUTRAL_SECONDARY).multiplyScalar(ENV_FILL_INTENSITY), []);

  const largeBallScale = LARGE_RADIUS / ballRawRadius;
  const mediumBallScale = MEDIUM_RADIUS / ballRawRadius;
  const smallBallScale = SMALL_RADIUS / ballRawRadius;

  // 5 filaments — génération procédurale biaisée horizontale (micro-sprint
  // "Hero filaments random avec biais horizontal"). Remplace les 5 courbes
  // fixes CS-S6B/C (mêmes bornes d'espace x/y/z conservées à l'identique,
  // seule la logique de génération change) : ~75% des lignes reçoivent une
  // amplitude verticale fortement contrainte par rapport à leur étendue
  // horizontale (lignes tendues, peu pentues, "extension latérale"), le
  // reste garde une liberté verticale plus large pour préserver la variété
  // et éviter un rendu mécanique. Toujours procédural (Math.random),
  // calculé une seule fois par montage (déps `[]` inchangées) : le rendu
  // change à chaque chargement sans aucun coût par frame — ni la couleur/
  // opacité (JSX plus bas, inchangé) ni le reste du rig ne sont affectés.
  const HORIZONTAL_BIAS_PROBABILITY = 0.75;
  const rand = (min: number, max: number) => min + Math.random() * (max - min);

  const filamentPoints = useMemo(() => {
    const defs: [number, number, number][][] = Array.from({ length: 5 }, () => {
      const horizontalBias = Math.random() < HORIZONTAL_BIAS_PROBABILITY;
      const pointCount = Math.random() < 0.5 ? 3 : 4;
      // Étendue horizontale large, façon "traverse tout le champ de vision" —
      // mêmes bornes x que l'ancien jeu de courbes fixes (-4.6 à 4.6).
      const xStart = rand(-4.6, -3.3);
      const xEnd = rand(3.3, 4.6);
      const z = rand(-4.4, -2.6);
      const yCenter = rand(-1.7, 1.7);
      // Amplitude verticale : contrainte (biais horizontal, ~70-80% des cas)
      // ou libre (variété, comme les anciennes courbes les plus pentues).
      const verticalSpread = horizontalBias ? rand(0.15, 0.55) : rand(0.9, 2.0);

      return Array.from({ length: pointCount }, (_, p) => {
        const t = p / (pointCount - 1);
        const x = THREE.MathUtils.lerp(xStart, xEnd, t) + rand(-0.3, 0.3);
        const y = yCenter + rand(-verticalSpread, verticalSpread);
        const pz = z + rand(-0.3, 0.3);
        return [x, y, pz] as [number, number, number];
      });
    });
    return defs.map((pts) => new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))).getPoints(48));
  }, []);

  useFrame((state, delta) => {
    const rig = rigRef.current;
    const filamentsRig = filamentsRigRef.current;
    if (!rig || !filamentsRig) return;

    if (!measured.current) {
      const heroEl = document.querySelector(".home-hero");
      heroHeight.current = heroEl instanceof HTMLElement && heroEl.offsetHeight > 0 ? heroEl.offsetHeight : 600;
      lastScrollY.current = window.scrollY;
      measured.current = true;
    }

    const scrollY = window.scrollY;
    // Progression 0 (haut de page, ancrage droite) -> 1 (scène recentrée,
    // devenue fond permanent) sur la hauteur réelle du Hero. INCHANGÉ.
    const progress = THREE.MathUtils.clamp(scrollY / Math.max(heroHeight.current, 1), 0, 1);

    // V2 ANCRAGE RESPONSIVE 3D ÉTAPE 2 — position HORIZONTALE de repos
    // (progress=0, haut du Hero) dérivée du centre RÉEL de
    // `.home-hero__stage` (mesuré dans HeroScene.tsx), jamais d'une
    // fraction arbitraire du viewport plein écran (`RIGHT_FRACTION`, repli
    // UNIQUEMENT tant que `heroAnchor` n'est pas encore mesuré). Cause
    // exacte corrigée ici (voir rapport pour la démonstration complète) :
    // `RIGHT_FRACTION * viewport.width` ignorait que `.container` est
    // plafonné (`--content-width`, global.css) — sur un écran large, le
    // stage réel (donc le texte auquel il doit rester visuellement
    // rattaché) n'avance plus au-delà de ce plafond, alors que l'ancienne
    // fraction, purement proportionnelle à la largeur de la FENÊTRE,
    // continuait de grandir : la composition dérivait loin du texte plafonné.
    // Vertical (Y) : DÉLIBÉRÉMENT INCHANGÉ (`LARGE_ANCHOR.y`, plus bas dans
    // ce fichier, reste l'unique pilote — rig.position.y reste 0 à toutes
    // les phases de scroll, comme avant ce sprint). Audit détaillé (voir
    // rapport) : contrairement à l'axe X, l'axe Y d'un plan à z=0 pour une
    // caméra perspective à FOV fixe est INDÉPENDANT de la résolution/du
    // ratio d'aspect (seule la largeur du plan visible varie avec l'aspect,
    // sa hauteur ne dépend que du FOV/de la distance) — vérifié à la fois
    // analytiquement et par un test de redimensionnement EN DIRECT (même
    // session, même horloge d'orbite, comparaison 1440×900 -> 2560×1440) :
    // à la même phase orbitale exacte, le dégagement vertical entre le
    // header et la sphère moyenne était plus grand à 2560×1440 qu'à
    // 1440×900, jamais l'inverse. Un ancrage Y basé sur le centre littéral
    // du stage a été testé puis ABANDONNÉ : ce centre se trouve, par
    // construction de la grille (`align-items:center`), sensiblement plus
    // haut que `LARGE_ANCHOR.y` (délibérément choisi bas pour laisser de la
    // place à l'orbite de la Terre) — le substituer aurait rapproché la
    // composition du header au lieu de l'en éloigner, une RÉGRESSION.
    const anchorX = heroAnchor ? (heroAnchor.fracX - 0.5) * state.viewport.width : state.viewport.width * RIGHT_FRACTION;
    const targetX = THREE.MathUtils.lerp(anchorX, 0, progress);
    const targetZ = THREE.MathUtils.lerp(0, -1.15, progress);
    // CS-H06 — cadrage grands écrans (voir FIT_REF_HEIGHT) : facteur d'échelle
    // et remontée, estompés par le progress ; 1 et 0 à ≤ FIT_REF_HEIGHT.
    const vh = state.size.height;
    const fitScale = THREE.MathUtils.lerp(vh > FIT_REF_HEIGHT ? FIT_REF_HEIGHT / vh : 1, 1, progress);
    const targetY =
      vh > FIT_REF_HEIGHT ? ((FIT_SHIFT_UP * (vh - FIT_REF_HEIGHT) * state.viewport.height) / vh) * (1 - progress) : 0;
    const targetScale = THREE.MathUtils.lerp(1, 0.82, progress) * fitScale;
    // V2 HERO 3D RÉDUCTION 20% — 0.8 en haut du Hero -> 1.0 une fois le
    // Hero défilé. À progress=1 ceci vaut exactement 1 : aucune section
    // suivante n'est affectée.
    const heroFactor = THREE.MathUtils.lerp(HERO_SIZE_FACTOR, 1, progress);

    // Micro-sprint "sphères prêtes avant affichage" — conditions RÉELLES
    // (jamais un délai fixe, prompt §2) : environnement assigné + ancrage
    // DOM mesuré. `justRevealing` n'est vrai qu'UNE SEULE frame dans toute
    // la vie du composant (`revealedRef` latché juste après) : c'est le
    // moment précis où le rig doit être posé EXACTEMENT sur sa cible
    // (jamais un amorti en cours de route, voir plus bas) avant de devenir
    // visible, pour garantir zéro saut visuel à l'apparition.
    const ready = envReady.current && heroAnchor !== null;
    const justRevealing = ready && !revealedRef.current;

    if (reducedMotion) {
      // CS-S6B §14 — pose stable/apaisée, INCHANGÉ dans son principe :
      // le repositionnement droite -> centre reste appliqué (utile, piloté
      // par le scroll de l'utilisateur), sans lissage/glisser continu, et
      // SANS aucune sous-animation décorative. CS-S6D : la pose statique
      // montre maintenant un "instantané" de la hiérarchie orbitale
      // (angle de référence = phase de départ de chaque orbite) plutôt que
      // les anciennes positions de base indépendantes — la relation
      // grosse/moyenne/petite reste lisible même figée.
      rig.position.set(targetX, targetY, targetZ);
      rig.scale.setScalar(targetScale);
      filamentsRig.position.x = targetX;

      sunEllipseOffset(SUN_ELLIPSE_PHASE, largeOffsetVec.current);
      largePos.current.copy(LARGE_ANCHOR).add(largeOffsetVec.current);
      // V2 HERO 3D RÉDUCTION 20% — seul le RAYON passé à orbitOffset est mis
      // à l'échelle par heroFactor ; angle (phase de référence ici), axe et
      // inclinaison INCHANGÉS.
      orbitOffset(MEDIUM_ORBIT_RADIUS * heroFactor, MEDIUM_PHASE, MEDIUM_TILT_AXIS, MEDIUM_TILT_ANGLE, mediumOffsetVec.current);
      mediumPos.current.copy(largePos.current).add(mediumOffsetVec.current);
      orbitOffset(SMALL_ORBIT_RADIUS * heroFactor, SMALL_PHASE, SMALL_TILT_AXIS, SMALL_TILT_ANGLE, smallOffsetVec.current);
      smallPos.current.copy(mediumPos.current).add(smallOffsetVec.current);

      if (largeMeshRef.current) {
        largeMeshRef.current.position.copy(largePos.current);
        largeMeshRef.current.scale.setScalar(largeBallScale * heroFactor);
      }
      if (mediumMeshRef.current) {
        mediumMeshRef.current.position.copy(mediumPos.current);
        mediumMeshRef.current.scale.setScalar(mediumBallScale * heroFactor);
      }
      if (smallMeshRef.current) {
        smallMeshRef.current.position.copy(smallPos.current);
        smallMeshRef.current.scale.setScalar(smallBallScale * heroFactor);
      }
      // CS-H03 — synchro des tracés (mêmes centres/rayons que ci-dessus).
      if (orbitARef.current) {
        orbitARef.current.position.copy(largePos.current);
        orbitARef.current.scale.setScalar(MEDIUM_ORBIT_RADIUS * heroFactor);
      }
      if (orbitBRef.current) {
        orbitBRef.current.position.copy(mediumPos.current);
        orbitBRef.current.scale.setScalar(SMALL_ORBIT_RADIUS * heroFactor);
      }
      // Reveal — cette branche pose déjà TOUJOURS une position exacte
      // (jamais d'amorti), donc aucun "snap" supplémentaire n'est requis
      // ici : la pose ci-dessus est déjà, par construction, la bonne pose
      // pour le scroll/l'ancrage courants.
      if (justRevealing) {
        revealedRef.current = true;
        setRevealed(true);
      }
      return;
    }

    // --- Énergie scroll : attaque rapide, relâchement doux (CS-S6B/C, INCHANGÉ) -
    const scrollDelta = Math.abs(scrollY - lastScrollY.current);
    lastScrollY.current = scrollY;
    const instantVelocity = scrollDelta / Math.max(delta, 1 / 240);
    const targetEnergy = THREE.MathUtils.clamp(instantVelocity / VELOCITY_FOR_MAX_ENERGY, 0, 1);
    const energyLambda = targetEnergy > energy.current ? ENERGY_ATTACK_LAMBDA : ENERGY_RELEASE_LAMBDA;
    energy.current = THREE.MathUtils.damp(energy.current, targetEnergy, energyLambda, delta);

    // --- Rig sphères : translation + retrait + échelle, amorti (mécanique
    // de damping continue INCHANGÉE). SEULE nouveauté (micro-sprint
    // "sphères prêtes avant affichage") : sur l'unique frame où la
    // composition devient visible (`justRevealing`), poser directement la
    // cible SANS amorti — sinon la toute première frame visible montrerait
    // le rig encore "en chemin" depuis sa valeur initiale (0/0/1), soit
    // exactement le déplacement provisoire refusé par Sébastien. Toutes
    // les frames suivantes reprennent l'amorti normal, à l'identique.
    if (justRevealing) {
      rigX.current = targetX;
      rigY.current = targetY;
      rigZ.current = targetZ;
      rigScale.current = targetScale;
    } else {
      rigX.current = THREE.MathUtils.damp(rigX.current, targetX, RIG_LAMBDA, delta);
      rigY.current = THREE.MathUtils.damp(rigY.current, targetY, RIG_LAMBDA, delta);
      rigZ.current = THREE.MathUtils.damp(rigZ.current, targetZ, RIG_LAMBDA, delta);
      rigScale.current = THREE.MathUtils.damp(rigScale.current, targetScale, RIG_LAMBDA, delta);
    }
    rig.position.x = rigX.current;
    rig.position.y = rigY.current;
    rig.position.z = rigZ.current;
    rig.scale.setScalar(rigScale.current);

    // --- Filaments : même cible, damping plus lent (INCHANGÉ) -----------
    filamentsRigX.current = THREE.MathUtils.damp(filamentsRigX.current, targetX, FILAMENTS_LAMBDA, delta);
    filamentsRig.position.x = filamentsRigX.current;
    filamentsRig.rotation.y += delta * (0.012 + energy.current * 0.01);

    // --- Pointeur : appliqué UNIQUEMENT à la grosse sphère (le centre) —
    // moyenne et petite en héritent indirectement puisqu'elles sont
    // définies relativement à sa position. Influence décroissante à
    // mesure que la scène recentre (INCHANGÉ dans le principe).
    const pointerInfluence = pointerEnabled ? 1 - progress : 0;
    const pointerOffsetX = pointerRef.current.x * 0.18 * pointerInfluence;
    const pointerOffsetY = -pointerRef.current.y * 0.12 * pointerInfluence;

    // HOME ORBITAL V2 — réaction globale douce (yaw/pitch ≤ 3.2°/2.0°) sur
    // un groupe parent des sphères : jamais appliquée aux positions
    // orbitales logiques, jamais cumulée (cible recalculée à chaque frame),
    // nulle sous reduced-motion, hors pointeur fin et une fois la scène
    // recentrée (pointerInfluence → 0).
    const reactionInfluence = reducedMotion ? 0 : pointerInfluence;
    pointerYaw.current = THREE.MathUtils.damp(
      pointerYaw.current,
      pointerRef.current.x * POINTER_YAW_MAX * reactionInfluence,
      POINTER_REACTION_LAMBDA,
      delta,
    );
    pointerPitch.current = THREE.MathUtils.damp(
      pointerPitch.current,
      pointerRef.current.y * POINTER_PITCH_MAX * reactionInfluence,
      POINTER_REACTION_LAMBDA,
      delta,
    );
    if (pointerGroupRef.current) {
      pointerGroupRef.current.rotation.set(pointerPitch.current, pointerYaw.current, 0);
    }

    const t = state.clock.elapsedTime;

    // --- CS-S6E — Sphère 1 (GROSSE / "soleil") : ellipse propre, inclinée
    // ~25°, jamais une simple dérive. Vitesse angulaire la plus lente du
    // système (0.22 rad/s < 0.5 rad/s de la moyenne) : reste "le centre",
    // jamais la plus agitée. -----------------------------------------------
    sunEllipseOffset(t * SUN_ELLIPSE_SPEED + SUN_ELLIPSE_PHASE, largeOffsetVec.current);
    largePos.current.set(
      LARGE_ANCHOR.x + largeOffsetVec.current.x + pointerOffsetX,
      LARGE_ANCHOR.y + largeOffsetVec.current.y + pointerOffsetY,
      LARGE_ANCHOR.z + largeOffsetVec.current.z,
    );

    // --- CS-S6D — Sphère 2 (MOYENNE) : orbite la grosse, rayon amplifié
    // légèrement par l'énergie de scroll (gonflement, pas accélération).
    // V2 HERO 3D RÉDUCTION 20% — rayon mis à l'échelle par heroFactor
    // (angle t*MEDIUM_ORBIT_SPEED+MEDIUM_PHASE, axe, inclinaison : INCHANGÉS,
    // donc la Terre continue de tourner autour du Soleil exactement pareil,
    // juste sur un cercle temporairement plus petit près du chargement). --
    const mediumRadius = MEDIUM_ORBIT_RADIUS * heroFactor * (1 + energy.current * ENERGY_ORBIT_BOOST);
    const mediumNominalAngle = t * MEDIUM_ORBIT_SPEED + MEDIUM_PHASE;

    // --- CS-H04 — décalage angulaire magnétique (Terre uniquement) ---------
    // Tangente écran de l'orbite au point nominal de la Terre (méthode A),
    // projection du vecteur Terre->curseur dessus, enveloppe de proximité en
    // pixels, fondu au scroll (1-progress). Cible = 0 si pointeur
    // inactif/non éligible : retour progressif à la trajectoire nominale.
    let magTarget = 0;
    if (pointerEnabled && pointerRef.current.active && progress < 1) {
      rig.updateWorldMatrix(true, false);
      const sw = state.size.width;
      const sh = state.size.height;
      projectEarthPoint(mediumNominalAngle, mediumRadius, largePos.current, rig, state.camera, sw, sh, _magLocal);
      projectEarthPoint(mediumNominalAngle + MAG_EPS, mediumRadius, largePos.current, rig, state.camera, sw, sh, _magA);
      projectEarthPoint(mediumNominalAngle - MAG_EPS, mediumRadius, largePos.current, rig, state.camera, sw, sh, _magB);
      const tx = (_magA.x - _magB.x) / (2 * MAG_EPS);
      const ty = (_magA.y - _magB.y) / (2 * MAG_EPS);
      const tLen = Math.hypot(tx, ty); // px par rad
      const dx = (pointerRef.current.x * 0.5 + 0.5) * sw - _magLocal.x;
      const dy = (pointerRef.current.y * 0.5 + 0.5) * sh - _magLocal.y;
      const dist = Math.hypot(dx, dy);
      if (Number.isFinite(tLen) && Number.isFinite(dist) && tLen > 1e-3) {
        const signedPull = THREE.MathUtils.clamp((dx * tx + dy * ty) / tLen / MAG_PULL_PX, -1, 1);
        const proximity = 1 - smoothstep01(MAG_INNER_PX, MAG_OUTER_PX, dist);
        const edgeOn = smoothstep01(MAG_TANGENT_MIN_PX / 2, MAG_TANGENT_MIN_PX * 2, tLen);
        magTarget = signedPull * MAG_MAX_PHASE * proximity * edgeOn * (1 - progress);
      }
    }
    const magDelta = Math.min(delta, MAG_MAX_DELTA);
    const magNext = THREE.MathUtils.damp(magPhase.current, magTarget, MAG_LAMBDA, magDelta);
    const magStep = MAG_MAX_RATE * magDelta;
    magPhase.current += THREE.MathUtils.clamp(magNext - magPhase.current, -magStep, magStep);

    orbitOffset(mediumRadius, mediumNominalAngle + magPhase.current, MEDIUM_TILT_AXIS, MEDIUM_TILT_ANGLE, mediumOffsetVec.current);
    mediumPos.current.copy(largePos.current).add(mediumOffsetVec.current);

    // --- CS-S6D — Sphère 3 (PETITE) : orbite la moyenne, hérite donc
    // indirectement de son mouvement (et de celui de la grosse). Même
    // principe heroFactor que ci-dessus, même logique inchangée. ---------
    const smallRadius = SMALL_ORBIT_RADIUS * heroFactor * (1 + energy.current * ENERGY_ORBIT_BOOST);
    orbitOffset(smallRadius, t * SMALL_ORBIT_SPEED + SMALL_PHASE, SMALL_TILT_AXIS, SMALL_TILT_ANGLE, smallOffsetVec.current);
    smallPos.current.copy(mediumPos.current).add(smallOffsetVec.current);

    // --- Répulsion douce (CS-S6C, renforcée CS-S6F) : sécurité géométrique,
    // pas une force physique. Les paires Soleil-Terre et Terre-Lune ne
    // peuvent structurellement jamais se chevaucher (rayon d'orbite >
    // somme des rayons + marge, garanti par construction). La paire
    // Soleil-Lune, elle, n'a qu'une borne résiduelle de 0.15 unité au-delà
    // du seuil de contact (voir §ANALYSE COLLISION) : c'est le seul cas où
    // ce filet peut réellement intervenir, et seulement pour une correction
    // faible désormais (0.56 unité de dépassement possible avant ce sprint,
    // 0.15 après). ----------------------------------------------------------
    const positions = [largePos.current, mediumPos.current, smallPos.current];
    // V2 HERO 3D RÉDUCTION 20% — rayons de sécurité mis à l'échelle par
    // heroFactor pour rester cohérents avec la taille RENDUE des sphères
    // (20% plus petites près du chargement). À progress=1, heroFactor=1 :
    // radii strictement INCHANGÉS, comme le reste du filet de sécurité.
    const radii = [LARGE_RADIUS * heroFactor, MEDIUM_RADIUS * heroFactor, SMALL_RADIUS * heroFactor];
    for (let a = 0; a < positions.length; a++) {
      for (let b = a + 1; b < positions.length; b++) {
        const pa = positions[a];
        const pb = positions[b];
        const minDist = radii[a] + radii[b] + REPULSION_MARGIN;
        const diff = pb.clone().sub(pa);
        const dist = diff.length();
        if (dist > 0.0001 && dist < minDist) {
          const push = diff.multiplyScalar((minDist - dist) / dist / 2);
          pa.sub(push);
          pb.add(push);
        }
      }
    }

    if (largeMeshRef.current) {
      largeMeshRef.current.position.copy(largePos.current);
      largeMeshRef.current.scale.setScalar(largeBallScale * heroFactor);
    }
    if (mediumMeshRef.current) {
      mediumMeshRef.current.position.copy(mediumPos.current);
      mediumMeshRef.current.scale.setScalar(mediumBallScale * heroFactor);
    }
    if (smallMeshRef.current) {
      smallMeshRef.current.position.copy(smallPos.current);
      smallMeshRef.current.scale.setScalar(smallBallScale * heroFactor);
    }

    // CS-H03 — synchro des tracés, APRÈS la répulsion : centre = position
    // réelle du parent cette frame ; échelle = rayon effectif déjà calculé
    // (heroFactor × énergie). Aucune position de sphère n'est modifiée.
    if (orbitARef.current) {
      orbitARef.current.position.copy(largePos.current);
      orbitARef.current.scale.setScalar(mediumRadius);
    }
    if (orbitBRef.current) {
      orbitBRef.current.position.copy(mediumPos.current);
      orbitBRef.current.scale.setScalar(smallRadius);
    }

    // Reveal — déclenché ICI, après que le rig ET les 3 sphères ont déjà
    // reçu leur pose correcte pour cette frame (snap ci-dessus + positions
    // orbitales toujours exactes) : la première frame réellement peinte
    // avec `revealed=true` est donc déjà la bonne, jamais une frame
    // intermédiaire. Un seul flag pour tout le rig (prompt §3 : "ne pas
    // révéler séparément" les 3 sphères dans des états incohérents).
    if (justRevealing) {
      revealedRef.current = true;
      setRevealed(true);
    }
  });

  return (
    <>
      {/* Lumières — CS-S6D §7 : intensités nettement relevées (demande
          explicite "augmenter encore l'intensité lumineuse sur les
          artefacts 3D"), sans toucher la structure (toujours 1 clé + 1 rim
          + 1 point Ember, pas de shadow map). La rim (2e directionalLight)
          est celle qui révèle le mieux les volumes en contre-jour : son
          intensité est celle qui a le plus augmenté. */}
      {/* HOME ORBITAL V2 — lumière calme et sculptante : clé ivoire douce,
          contre-jour neutre, point Ember subtil, remplissage faible pour
          garder des noirs profonds. Les reflets larges viennent de
          l'environnement procédural ci-dessous (softboxes), pas d'un
          panorama. */}
      <ambientLight intensity={0.22} />
      <directionalLight position={[3.5, 4, 5]} intensity={0.7} color={IVORY} />
      <directionalLight position={[-4, -1.5, -2]} intensity={0.45} color={NEUTRAL_SECONDARY} />
      <pointLight position={[1.4, 1.1, 2.2]} intensity={0.3} color={EMBER} distance={6} decay={2} />

      {/* Environnement de studio PROCÉDURAL (bake unique, jamais affiché en
          fond : background={false}, canvas transparent inchangé). Grandes
          sources rectangulaires : reflets larges, sans détail identifiable. */}
      <Environment resolution={128} frames={1} background={false}>
        <mesh scale={60}>
          <sphereGeometry args={[1, 24, 16]} />
          <meshBasicMaterial color={envFillColor} side={THREE.BackSide} toneMapped={false} />
        </mesh>
        <Lightformer form="rect" map={softEdgeMap} color={IVORY} intensity={8} position={[3, 3.4, 3]} scale={[11, 3.4, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" map={softEdgeMap} color={NEUTRAL_SECONDARY} intensity={6} position={[-4, 0.5, 2.5]} scale={[3.4, 8.5, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" map={softEdgeMap} color={COPPER} intensity={6} position={[3.6, -2.2, 2]} scale={[1.5, 4.6, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" map={softEdgeMap} color={IVORY} intensity={4} position={[0, 0.5, -4]} scale={[11, 1.8, 1]} />
        <Lightformer form="rect" map={softEdgeMap} color={NEUTRAL_SECONDARY} intensity={3.5} position={[0, -3.2, 3]} scale={[11, 2.6, 1]} target={[0, 0, 0]} />
      </Environment>

      {/* Filaments — géométrie générée ci-dessus (biais horizontal) ;
          rendu (couleur/opacité alternée, rig, mouvement) INCHANGÉ. */}
      <group ref={filamentsRigRef}>
        {filamentPoints.map((points, i) => (
          <Line
            key={i}
            points={points}
            color={i % 2 === 0 ? IVORY : EMBER}
            transparent
            opacity={i % 2 === 0 ? 0.12 : 0.09}
            lineWidth={1}
            depthWrite={false}
          />
        ))}
      </group>

      {/* Rig des sphères — hiérarchie orbitale CS-S6D : grosse (centre),
          moyenne (orbite la grosse), petite (orbite la moyenne). Positions
          initiales JSX = ancrage/orbite à l'angle de phase de départ,
          pour éviter tout flash de position avant le premier useFrame.
          Micro-sprint "sphères prêtes avant affichage" — `visible={revealed}`
          (state, jamais une ref seule ici : la prop JSX doit refléter le
          basculement de façon stable, immunisée contre un futur re-render
          dû à un nouvel `heroAnchor` au resize, prompt §4 "pas une animation
          de rechargement à chaque resize") masque TOUT le rig (donc les 3
          sphères ensemble, jamais séparément) tant que l'environnement HDR
          et l'ancrage DOM ne sont pas prêts. Les filaments (`filamentsRigRef`
          ci-dessus) restent NON concernés, toujours visibles. */}
      <group ref={pointerGroupRef}>
      <group ref={rigRef} visible={revealed}>
        {/* CS-H03 — tracés d'orbites (position/échelle pilotées dans useFrame). */}
        <lineLoop ref={orbitARef} geometry={orbitGeometry} material={orbitMaterials.a} quaternion={ORBIT_A_QUATERNION} />
        <lineLoop ref={orbitBRef} geometry={orbitGeometry} material={orbitMaterials.b} quaternion={ORBIT_B_QUATERNION} />
        {/* PROMPT_CLAUDE_CODE_BALL_GLB_3_CORPS_TAILLES_ORIGINALES.txt — les
            3 sphères procédurales (<sphereGeometry> + sphereMaterial,
            commentées ci-dessous chacune, jamais supprimées) sont
            remplacées par 3 <mesh> partageant LA MÊME geometry/material
            de BALL.glb (useHeroBallModel). Seul le `scale` diffère par
            sphère (voir calcul plus haut) : hiérarchie de tailles Soleil >
            Terre > Lune inchangée, position/mouvement/orbites INCHANGÉS.
            Retrait : remplacer chaque <mesh> par le bloc commenté
            au-dessus de lui — ET restaurer la déclaration
            `const sphereMaterial = useMemo(...)` retirée en CS-S13 (dead
            code : plus aucun <mesh> actif ne la référençait, uniquement
            ces blocs commentés). */}
        {/*
        <mesh ref={largeMeshRef} position={largePos.current} material={sphereMaterial}>
          <sphereGeometry args={[LARGE_RADIUS, 40, 40]} />
        </mesh>
        */}
        <mesh
          ref={largeMeshRef}
          position={largePos.current}
          geometry={ballGeometry}
          material={sphereMaterials.large}
          scale={largeBallScale * HERO_SIZE_FACTOR}
        />
        {/*
        <mesh ref={mediumMeshRef} position={mediumPos.current} material={sphereMaterial}>
          <sphereGeometry args={[MEDIUM_RADIUS, 40, 40]} />
        </mesh>
        */}
        <mesh
          ref={mediumMeshRef}
          position={mediumPos.current}
          geometry={ballGeometry}
          material={sphereMaterials.medium}
          scale={mediumBallScale * HERO_SIZE_FACTOR}
        />
        {/*
        <mesh ref={smallMeshRef} position={smallPos.current} material={sphereMaterial}>
          <sphereGeometry args={[SMALL_RADIUS, 32, 32]} />
        </mesh>
        */}
        <mesh
          ref={smallMeshRef}
          position={smallPos.current}
          geometry={ballGeometry}
          material={sphereMaterials.small}
          scale={smallBallScale * HERO_SIZE_FACTOR}
        />
      </group>
      </group>
    </>
  );
}
