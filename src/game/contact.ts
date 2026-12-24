import { Matrix4, Quaternion, Vector3 } from 'three';
import { shieldDims } from './armory';
import type { UnitType, Zone } from './units';
import { type Model, SIDES } from './model';

export const clamp = (n: number, min = 0, max = 1) => Math.max(min, Math.min(max, n));
export const random = (a: number, b: number) => a + Math.random() * (b - a);
export const vec = (x = 0, y = 0, z = 0) => new Vector3(x, y, z);
export const q = () => new Quaternion();
export const X = vec(1), Y = vec(0, 1), Z = vec(0, 0, 1), DOWN = vec(0, -1);
export const smooth = (start: number, end: number, x: number) => {
  const t = clamp((x - start) / (end - start));
  return t * t * (3 - 2 * t);
};

export interface Capsule {
  zone: Zone;
  a: Vector3;
  b: Vector3;
  r: number;
  active: boolean;
}

export function hitBoxes(m: Model) {
  const entries: Capsule[] = [];
  const links: (() => void)[] = [];
  const add = (zone: Zone, parent: THREE.Object3D, from: number, to: number, radius: number) => {
    const a = vec(), b = vec();
    entries.push({ zone, a, b, r: radius * m.root.scale.x, active: true });
    links.push(() => {
      a.set(0, from, 0).applyMatrix4(parent.matrixWorld);
      b.set(0, to, 0).applyMatrix4(parent.matrixWorld);
    });
  };
  add('head', m.head, .096, .206, .171);
  add('torso', m.spine, .224, .383, .218);
  add('waist', m.hips, -.035, .145, .175);
  for (const side of SIDES) {
    const b = m[side];
    add(`arm${side}`, b.shoulder, .006, -.279, .106);
    add(`fore${side}`, b.elbow, -.016, -.341, .09);
    add(`leg${side}`, b.hip, -.055, -.381, .107);
    add(`shin${side}`, b.knee, -.006, -.43, .101);
  }
  return {
    entries,
    refresh() {
      m.root.updateMatrixWorld(true);
      for (let i = 0; i < entries.length; i++) if (entries[i].active) links[i]();
    },
  };
}

export interface Intersection { t: number; zone: Zone | 'shield'; point: Vector3; normal: Vector3 }
const u = vec(), v = vec(), w = vec(), axis = vec(), normal = vec(), hit = vec();
const inverse = q();
const rotation = new Matrix4();

// Closest points on two finite segments. We trace both moving blades and fast
// projectiles this way, rather than applying damage to a randomly selected limb.
function castCapsule(from: Vector3, to: Vector3, width: number, body: Capsule) {
  u.subVectors(to, from);
  v.subVectors(body.b, body.a);
  w.subVectors(from, body.a);
  const a = u.lengthSq() + 1e-10, b = u.dot(v), c = v.lengthSq() + 1e-10;
  const d = u.dot(w), e = v.dot(w);
  let s = clamp((b * e - c * d) / Math.max(1e-10, a * c - b * b));
  const t = clamp((b * s + e) / c);
  s = clamp((b * t - d) / a);
  hit.copy(from).addScaledVector(u, s);
  axis.copy(body.a).addScaledVector(v, t);
  const r = body.r + width;
  const dist2 = axis.distanceToSquared(hit);
  if (dist2 > r * r) return Infinity;
  s = clamp(s - Math.sqrt((r * r - dist2) / a));
  hit.copy(from).addScaledVector(u, s);
  normal.subVectors(hit, axis).normalize();
  hit.copy(axis).addScaledVector(normal, body.r);
  return s;
}

function castShield(from: Vector3, to: Vector3, width: number, shield: THREE.Group, type: UnitType) {
  inverse.setFromRotationMatrix(rotation.extractRotation(shield.matrixWorld));
  normal.copy(Z).applyQuaternion(inverse);
  inverse.invert();
  const [rx, ry, depth] = shieldDims(type);
  axis.setFromMatrixPosition(shield.matrixWorld);
  const scale = v.setFromMatrixScale(shield.matrixWorld).x;
  axis.addScaledVector(normal, scale * depth);
  const z0 = w.subVectors(from, axis).dot(normal);
  const z1 = w.subVectors(to, axis).dot(normal);
  if (z0 < -width || z1 > width || z1 >= z0) return Infinity;
  const t = clamp(z0 / (z0 - z1));
  hit.lerpVectors(from, to, t);
  w.subVectors(hit, axis).applyQuaternion(inverse);
  const dx = Math.abs(w.x) / (rx * scale + width);
  const dy = Math.abs(w.y) / (ry * scale + width);
  if (type === 'legionary' ? Math.max(dx, dy) > 1 : dx * dx + dy * dy > 1) return Infinity;
  return t;
}

export function cast(from: Vector3, to: Vector3, width: number, boxes: Capsule[], shield: THREE.Group | null, type: UnitType) {
  let closest: Intersection | null = null;
  if (shield) {
    const t = castShield(from, to, width, shield, type);
    if (t < Infinity) closest = { t, zone: 'shield', point: hit.clone(), normal: normal.clone() };
  }
  for (const box of boxes) {
    if (!box.active) continue;
    const t = castCapsule(from, to, width, box);
    if (t < (closest ? closest.t : Infinity)) closest = { t, zone: box.zone, point: hit.clone(), normal: normal.clone() };
  }
  return closest;
}