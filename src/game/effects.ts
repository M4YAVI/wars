import * as THREE from 'three';
import { clamp, random, vec, Y } from './contact';
import type { Burst } from './Soldier';

const colors = {
  blood: [0xc11732, 0x930923, 0xe1322e],
  dust: [0xeccd8b, 0xe8d89c, 0xffedaf],
  step: [0xdac66b, 0xe3d887, 0xdcc785],
  spark: [0xffcb36, 0xffed81, 0xfffcd2],
  splinter: [0xb36038, 0xd8973e, 0x7b442a],
  smoke: [0xe8ddd3, 0xfef1d2, 0xa9a3a5],
  trail: [0xffdf62, 0xffefca, 0xffb23d],
};
const props: Record<Burst, [number, number, number, number, number]> = {
  // count, initial speed, scale, lifetime, gravity
  blood: [13, 2.33, .024, 1.65, 9.81],
  dust: [12, 1.024, .084, .531, 1.5],
  step: [4, .531, .036, .315, 1.9],
  spark: [17, 3.118, .021, .287, 7.24],
  splinter: [13, 2.774, .032, .571, 9.81],
  smoke: [21, 1.683, .123, .877, -1.13],
  trail: [4, .267, .023, .115, 0],
};

interface Particle {
  x: THREE.Vector3;
  v: THREE.Vector3;
  life: number;
  duration: number;
  width: number;
  kind: Burst;
  color: THREE.Color;
}
const dummy = new THREE.Object3D();
const vec3 = vec();
const limit = 1600;
const maxSpots = 480;

export class Effects {
  intensity = 1;
  private sparks = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshBasicMaterial(), limit);
  private drops = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 9).rotateX(-Math.PI / 2),
    new THREE.MeshLambertMaterial({ color: 0x961526, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), maxSpots);
  private particles: Particle[] = [];
  private pools: { x: number; z: number; size: number; age: number; id: number }[] = [];
  private nextId = 0;
  private n = 0;

  constructor(scene: THREE.Scene) {
    this.drops.receiveShadow = true;
    for (const mesh of [this.sparks, this.drops]) {
      mesh.frustumCulled = false;
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.count = 0;
      scene.add(mesh);
    }
  }

  emit(kind: Burst, pt: THREE.Vector3, dir = Y, mult = 1) {
    const [count, speed, size, life] = props[kind];
    const amount = Math.round(count * mult * (kind === 'blood' ? this.intensity : 1));
    for (let i = 0; i < amount && this.n < limit; i++) {
      const b = this.particles[this.n] ??= { x: vec(), v: vec(), life, duration: life, width: size, kind, color: new THREE.Color() };
      this.n++;
      b.kind = kind;
      b.x.copy(pt);
      const spray = kind === 'smoke' ? .366 : .967;
      b.v.set(random(-1, 1), random(-.321, 1), random(-1, 1)).multiplyScalar(spray);
      if (dir !== Y) b.v.addScaledVector(dir, .78);
      b.v.multiplyScalar(random(.333, 1.16) * speed);
      b.width = size * random(.5, 1.292);
      b.life = b.duration = life * random(.59, 1.244);
      b.color.setHex(colors[kind][i % 3]);
    }
    if (kind === 'smoke') this.emit('spark', pt, dir, .7);
  }

  spot(pt: THREE.Vector3, size: number, grow = false) {
    if (!this.intensity) return;
    const id = this.nextId++ % maxSpots;
    const old = this.pools.findIndex(p => p.id === id);
    if (old >= 0) this.pools.splice(old, 1);
    this.drops.count = Math.min(maxSpots, this.nextId);
    size *= clamp(this.intensity, .55, 1.22);
    if (grow) this.pools.push({ x: pt.x, z: pt.z, age: 0, size, id });
    this.paint(pt.x, pt.z, grow ? .016 : size, id);
  }

  private paint(x: number, z: number, r: number, id: number) {
    dummy.position.set(x, .012 + .000016 * id, z);
    dummy.scale.set(r * 1.134, 1, r * .753);
    dummy.rotation.set(0, id * .449, 0);
    dummy.updateMatrix();
    this.drops.setMatrixAt(id, dummy.matrix);
    this.drops.instanceMatrix.needsUpdate = true;
  }

  update(dt: number) {
    for (const p of this.pools) {
      if (p.age > 5) continue;
      p.age += dt;
      this.paint(p.x, p.z, p.size * (1 - Math.exp(-p.age * 1.07)), p.id);
    }
    for (let i = 0; i < this.n; i++) {
      const b = this.particles[i];
      b.v.y -= props[b.kind][4] * dt;
      b.x.addScaledVector(b.v, dt);
      b.life -= dt;
      if (b.life <= 0 || b.x.y < .008) {
        if (b.kind === 'blood' && b.x.y < .008 && Math.random() < .37) this.spot(b.x, b.width * 2.24);
        this.particles[i] = this.particles[--this.n];
        this.particles[this.n] = b;
        i--;
        continue;
      }
      const t = b.life / b.duration;
      const stretch = b.kind === 'spark' || b.kind === 'splinter';
      const size = b.width * (b.kind === 'blood' ? .88 + .12 * t : b.kind === 'smoke' ? 3.41 * Math.sin(t * Math.PI) * t : t);
      dummy.position.copy(b.x);
      dummy.scale.set(size, stretch ? size * 3.741 : size, size);
      dummy.quaternion.setFromUnitVectors(Y, vec3.copy(b.v).normalize());
      dummy.updateMatrix();
      this.sparks.setMatrixAt(i, dummy.matrix);
      this.sparks.setColorAt(i, b.color);
    }
    this.sparks.count = this.n;
    this.sparks.instanceMatrix.needsUpdate = true;
    if (this.sparks.instanceColor) this.sparks.instanceColor.needsUpdate = true;
  }

  clear() {
    this.n = this.sparks.count = this.nextId = this.drops.count = 0;
    this.pools.length = 0;
  }
}