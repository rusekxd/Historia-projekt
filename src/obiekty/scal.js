// Scalanie części obiektu z brył: jedna siatka na materiał (mniej wywołań rysowania, także w mapie cieni).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/**
 * Zastępuje wszystkie siatki wewnątrz `korzen` siatkami scalonymi według materiału.
 * Pozycja/obrót/skala samego `korzen` zostają bez zmian. Zwraca `korzen`.
 */
export function scalWgMaterialu(korzen) {
  korzen.updateMatrixWorld(true);
  const odwrotna = new THREE.Matrix4().copy(korzen.matrixWorld).invert();
  const grupy = new Map(); // material → BufferGeometry[]
  const doUsuniecia = [];
  korzen.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || Array.isArray(o.material)) return; // instancje zostają (wiosła, amfory)
    let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    for (const nazwa of Object.keys(g.attributes)) if (nazwa !== 'position' && nazwa !== 'normal') g.deleteAttribute(nazwa);
    if (!g.attributes.normal) g.computeVertexNormals();
    g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(odwrotna, o.matrixWorld));
    if (!grupy.has(o.material)) grupy.set(o.material, []);
    grupy.get(o.material).push(g);
    doUsuniecia.push(o);
  });
  if (doUsuniecia.length <= grupy.size) return korzen; // nic do zyskania
  for (const o of doUsuniecia) o.removeFromParent();
  // puste grupy pośrednie też zbędne
  for (const dziecko of [...korzen.children]) if (dziecko.isGroup && dziecko.children.length === 0) dziecko.removeFromParent();
  for (const [material, geos] of grupy) {
    const mesh = new THREE.Mesh(mergeGeometries(geos), material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    korzen.add(mesh);
  }
  return korzen;
}
