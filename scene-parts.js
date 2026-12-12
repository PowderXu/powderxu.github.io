import * as THREE from "./vendor/three.module.min.js";

// Round only the edges. Large flat faces retain their original dimensions.
export function roundedBox(width, height, depth, radius = 0.035) {
  const box = new THREE.BoxGeometry(width, height, depth, 5, 5, 5);
  const { position, normal } = box.attributes;
  const r = Math.min(radius, width / 2, height / 2, depth / 2);
  const half = new THREE.Vector3(width, height, depth).multiplyScalar(0.5);
  const inner = half.clone().subScalar(r);
  const point = new THREE.Vector3();
  const edge = new THREE.Vector3();

  for (let i = 0; i < position.count; i++) {
    point.fromBufferAttribute(position, i).divide(half);
    edge.copy(point).multiplyScalar(5).clampScalar(-1, 1);
    const direction = point.addScaledVector(edge, -0.2).normalize();
    normal.setXYZ(i, direction.x, direction.y, direction.z);
    edge.multiply(inner).addScaledVector(direction, r);
    position.setXYZ(i, edge.x, edge.y, edge.z);
  }
  return box;
}

export function glowTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const context = canvas.getContext("2d");
  const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, "#fff");
  gradient.addColorStop(0.42, "#ffffff55");
  gradient.addColorStop(1, "#ffffff00");
  context.fillStyle = gradient;
  context.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(canvas);
}
