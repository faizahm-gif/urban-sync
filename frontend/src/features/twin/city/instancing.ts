import { useLayoutEffect, type RefObject } from 'react';
import * as THREE from 'three';

const dummy = new THREE.Object3D();
const color = new THREE.Color();

/**
 * Writes per-instance transforms (and optional colours) into an InstancedMesh.
 * `apply` positions the shared dummy object for each item.
 */
export function useInstanceLayout<T>(
  ref: RefObject<THREE.InstancedMesh | null>,
  items: readonly T[],
  apply: (item: T, o: THREE.Object3D, index: number) => string | void,
) {
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    items.forEach((item, i) => {
      dummy.position.set(0, 0, 0);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      const c = apply(item, dummy, i);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      if (c) mesh.setColorAt(i, color.set(c));
    });
    mesh.count = items.length;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
    // `apply` is intentionally excluded: layouts are pure functions of `items`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ref, items]);
}
