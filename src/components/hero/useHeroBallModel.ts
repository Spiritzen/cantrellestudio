// useHeroBallModel — CS-H08 (candidat expérimental). Fournit la geometry
// PARTAGÉE des trois sphères du Hero. Depuis CS-H08, elle est générée
// localement (THREE.SphereGeometry) au lieu d'être extraite de BALL.glb :
// plus aucune requête réseau du GLB depuis le Hero (BALL.glb reste dans le
// dépôt comme filet de sécurité, il n'est plus importé ici). Seul consommateur
// : HeroSpheres.tsx. Le matériau du GLB n'était déjà pas utilisé.
//
// Normalisation équivalente à l'ancien code : HeroSpheres convertit les rayons
// validés (LARGE/MEDIUM/SMALL_RADIUS) en scale = rayon / rawRadius. Le GLB
// avait un rayon moyen de sommets de 0,99983 (mesuré) et une boundingSphere
// de 1,00808 (utilisée comme rawRadius) : taille visuelle = 0,99983/1,00808
// ≈ 0,9918 × rayon voulu. Pour conserver EXACTEMENT cette taille visuelle
// sans toucher aux constantes de scène, la sphère générée a le rayon moyen
// du GLB et `rawRadius` reste la valeur historique du GLB.
import { useEffect, useMemo } from "react";
import * as THREE from "three";

const GLB_MEAN_VERTEX_RADIUS = 0.99983;
const GLB_BOUNDING_RADIUS = 1.00808;
const SEGMENTS = 64;

export function useHeroBallModel() {
  // Créée UNE fois par montage (jamais dans useFrame), partagée par référence
  // entre les 3 <mesh> ; ce hook en est le seul propriétaire.
  const geometry = useMemo(() => new THREE.SphereGeometry(GLB_MEAN_VERTEX_RADIUS, SEGMENTS, SEGMENTS), []);

  // Libération au démontage uniquement (three réalloue les buffers GPU si la
  // géométrie est de nouveau rendue, donc sans risque en StrictMode).
  useEffect(() => () => geometry.dispose(), [geometry]);

  return { geometry, rawRadius: GLB_BOUNDING_RADIUS };
}
