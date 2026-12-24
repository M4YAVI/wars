import * as THREE from 'three';
import { clamp, random, vec, Y } from './contact';
import type { BloodTone, Burst } from './Soldier';

// Deep, physically grounded arterial/venous crimson tones (never washes out to pink under sun/ACES)
const colors: Record<Burst, number[]> = {
  blood: [0x540307, 0x380104, 0x6b060b],
  bloodMist: [0x470206, 0x5c050a, 0x2c0103],
  bloodGreen: [0x1c9933, 0x0e5c1d, 0x3cc754],
  bloodZombie: [0x304a16, 0x1e300d, 0x456322],
  bloodDemon: [0x8f1207, 0xc9350c, 0x420502],
  dust: [0xdcc288, 0xd4c28e, 0xe8d8a2],
  step: [0xcbb86e, 0xd4ca82, 0xc9b579],
  spark: [0xffd045, 0xfff094, 0xfffce0],
  splinter: [0x9e5430, 0xc48535, 0x693a24],
  smoke: [0xd9cfc6, 0xede3cc, 0x999396],
  trail: [0xffdf62, 0xffefca, 0xffb23d],
  fire: [0xff5e14, 0xffb71c, 0xffe95c],
  hex: [0xb833ff, 0xe86bff, 0x6e18c9],
  plasma: [0x4cff3d, 0xa4ff78, 0x1fc435],
};

const props: Record<Burst, [number, number, number, number, number]> = {
  // count, initial speed, scale, lifetime, gravity
  blood: [26, 4.15, .019, 1.85, 10.2],
  bloodMist: [10, 1.35, .18, .44, .7],
  bloodGreen: [22, 3.6, .02, 1.75, 10.2],
  bloodZombie: [22, 3.1, .022, 1.75, 10.2],
  bloodDemon: [26, 3.9, .021, 1.6, 8.6],
  dust: [12, 1.024, .084, .531, 1.5],
  step: [4, .531, .036, .315, 1.9],
  spark: [20, 3.65, .019, .29, 7.24],
  splinter: [13, 2.774, .032, .571, 9.81],
  smoke: [18, 1.62, .115, .82, -1.13],
  trail: [4, .267, .022, .115, 0],
  fire: [28, 4.1, .125, .68, -2.5],
  hex: [22, 3.2, .082, .56, -1.2],
  plasma: [16, 3.6, .046, .36, 1.2],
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

interface MistPuff {
  x: THREE.Vector3;
  v: THREE.Vector3;
  life: number;
  duration: number;
  size: number;
  color: THREE.Color;
}

interface Pool {
  x: number;
  z: number;
  size: number;
  age: number;
  id: number;
  freshHex: number;
  driedHex: number;
  angle: number;
}

interface ShockRing {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  age: number;
  duration: number;
  maxScale: number;
}

interface SlashRibbon {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  age: number;
  duration: number;
}

// Layer 1: Realistic organic coagulating blood pool (thick dark core + translucent wet edge, zero fake polka dots)
function createPoolTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 512);
  const cx = 256, cy = 256;

  // Outer translucent seeping rim
  const rim = ctx.createRadialGradient(cx, cy, 40, cx, cy, 224);
  rim.addColorStop(0, 'rgba(215, 215, 215, 0.96)');
  rim.addColorStop(0.55, 'rgba(205, 205, 205, 0.92)');
  rim.addColorStop(0.82, 'rgba(185, 185, 185, 0.58)');
  rim.addColorStop(0.95, 'rgba(160, 160, 160, 0.16)');
  rim.addColorStop(1, 'rgba(140, 140, 140, 0)');

  ctx.fillStyle = rim;
  ctx.beginPath();
  const lobes = 48;
  for (let i = 0; i <= lobes; i++) {
    const a = (i / lobes) * Math.PI * 2;
    const r = 172
      + Math.sin(a * 2 + 0.7) * 26
      + Math.cos(a * 3 - 0.5) * 20
      + Math.sin(a * 5 + 1.2) * 14
      + Math.cos(a * 7 - 0.8) * 7;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();

  // Deeper dense core (darker center where blood pools thickest)
  const core = ctx.createRadialGradient(cx - 10, cy - 8, 8, cx, cy, 138);
  core.addColorStop(0, 'rgba(115, 115, 115, 0.95)');
  core.addColorStop(0.65, 'rgba(155, 155, 155, 0.55)');
  core.addColorStop(1, 'rgba(180, 180, 180, 0)');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(cx, cy, 138, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Layer 2: Directional high-velocity impact splatter fan (elongated along Z forward)
function createStreakTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 512);

  // Impact base near bottom-center (256, 410), spraying upward toward (256, 40)
  const ox = 256, oy = 408;
  const rays = [
    { ang: 0, len: 310, w: 22 },
    { ang: -0.14, len: 270, w: 16 },
    { ang: 0.13, len: 285, w: 17 },
    { ang: -0.28, len: 220, w: 12 },
    { ang: 0.26, len: 235, w: 13 },
    { ang: -0.44, len: 155, w: 9 },
    { ang: 0.42, len: 168, w: 9 },
    { ang: -0.06, len: 345, w: 10 },
    { ang: 0.07, len: 335, w: 11 },
  ];

  // Central impact splash
  const baseGrad = ctx.createRadialGradient(ox, oy, 6, ox, oy, 54);
  baseGrad.addColorStop(0, 'rgba(155,155,155,0.95)');
  baseGrad.addColorStop(0.7, 'rgba(185,185,185,0.72)');
  baseGrad.addColorStop(1, 'rgba(185,185,185,0)');
  ctx.fillStyle = baseGrad;
  ctx.beginPath();
  ctx.ellipse(ox, oy, 46, 56, 0, 0, Math.PI * 2);
  ctx.fill();

  // Elongated directional ballistic/blade arterial streaks
  for (const r of rays) {
    ctx.save();
    ctx.translate(ox, oy);
    ctx.rotate(r.ang);
    const g = ctx.createLinearGradient(0, 0, 0, -r.len);
    g.addColorStop(0, 'rgba(165,165,165,0.92)');
    g.addColorStop(0.55, 'rgba(195,195,195,0.78)');
    g.addColorStop(0.88, 'rgba(205,205,205,0.45)');
    g.addColorStop(1, 'rgba(205,205,205,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-r.w * 0.5, 0);
    ctx.quadraticCurveTo(-r.w * 0.25, -r.len * 0.55, -r.w * 0.12, -r.len);
    ctx.arc(0, -r.len, r.w * 0.14, Math.PI, 0, false);
    ctx.quadraticCurveTo(r.w * 0.25, -r.len * 0.55, r.w * 0.5, 0);
    ctx.closePath();
    ctx.fill();

    // Terminal elongated teardrop beyond streak
    ctx.beginPath();
    ctx.ellipse(0, -r.len - 18, r.w * 0.24, r.w * 0.62, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(190,190,190,0.76)';
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Layer 3: Soft organic small droplet splatter for landed 3D droplets
function createDropTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 128, 128);
  const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 52);
  g.addColorStop(0, 'rgba(150,150,150,0.94)');
  g.addColorStop(0.6, 'rgba(185,185,185,0.78)');
  g.addColorStop(0.88, 'rgba(195,195,195,0.28)');
  g.addColorStop(1, 'rgba(195,195,195,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  for (let i = 0; i <= 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    const rad = 42 + Math.sin(a * 3 + 0.5) * 7 + Math.cos(a * 5) * 4;
    const x = 64 + Math.cos(a) * rad;
    const y = 64 + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Soft translucent radial cloud puff for arterial aerosol mist
function createMistTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  g.addColorStop(0, 'rgba(255,255,255,0.68)');
  g.addColorStop(0.45, 'rgba(245,245,245,0.34)');
  g.addColorStop(0.78, 'rgba(220,220,220,0.1)');
  g.addColorStop(1, 'rgba(200,200,200,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const dummy = new THREE.Object3D();
const vec3 = vec();
const limit = 3800;
const mistLimit = 420;
const maxPools = 240;
const maxStreaks = 320;
const maxTinyDrops = 900;
const tmpColor = new THREE.Color();
const tmpDried = new THREE.Color();

function poolPalette(tone: BloodTone, id: number): [number, number] {
  if (tone === 'green') return [0x147a27, 0x093b12];
  if (tone === 'zombie') return [0x2b4214, 0x152109];
  if (tone === 'demon') return [0x7d1007, 0x2b0402];
  // Real blood on grass/stone: dark wet crimson drying to very dark maroon-black
  return [id % 2 ? 0x590307 : 0x470205, 0x1b0102];
}

export class Effects {
  intensity = 1;
  private scene: THREE.Scene;
  private sparks = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(1, 0),
    new THREE.MeshStandardMaterial({ roughness: 0.26, metalness: 0.08 }),
    limit,
  );
  // Soft volumetric blood mist puffs (billboarded to camera)
  private mistMesh = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      map: createMistTexture(),
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
    mistLimit,
  );
  // Layer 1: Expanding coagulating dark-crimson pools
  private poolMesh = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(2.15, 2.15).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: createPoolTexture(),
      transparent: true,
      roughness: 0.28,
      metalness: 0.04,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
    maxPools,
  );
  // Layer 2: Directional impact spray streaks
  private streakMesh = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(1.75, 2.25).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: createStreakTexture(),
      transparent: true,
      roughness: 0.34,
      metalness: 0.03,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    }),
    maxStreaks,
  );
  // Layer 3: Fine ground splatter drops from landed 3D arcs
  private tinyMesh = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: createDropTexture(),
      transparent: true,
      roughness: 0.36,
      metalness: 0.02,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
    }),
    maxTinyDrops,
  );

  private particles: Particle[] = [];
  private mists: MistPuff[] = [];
  private pools: Pool[] = [];
  private rings: ShockRing[] = [];
  private slashes: SlashRibbon[] = [];
  private ringGeo = new THREE.RingGeometry(0.74, 1.0, 28);
  private slashGeo = new THREE.PlaneGeometry(1, 1);
  private nextPoolId = 0;
  private nextStreakId = 0;
  private nextTinyId = 0;
  private n = 0;
  private mistN = 0;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    for (const mesh of [this.poolMesh, this.streakMesh, this.tinyMesh]) {
      mesh.receiveShadow = true;
    }
    for (const mesh of [this.sparks, this.mistMesh, this.poolMesh, this.streakMesh, this.tinyMesh]) {
      mesh.frustumCulled = false;
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.count = 0;
      scene.add(mesh);
    }
  }

  ring(point: THREE.Vector3, colorHex = 0xffdf52, maxScale = 1.65, duration = 0.28) {
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(this.ringGeo, mat);
    mesh.position.copy(point);
    mesh.rotation.x = -Math.PI / 2;
    mesh.scale.setScalar(0.18);
    this.scene.add(mesh);
    this.rings.push({ mesh, mat, age: 0, duration, maxScale });
  }

  slash(from: THREE.Vector3, to: THREE.Vector3, colorHex = 0xfff0b8, width = 0.14) {
    const len = from.distanceTo(to);
    if (len < 0.05) return;
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(this.slashGeo, mat);
    mesh.position.lerpVectors(from, to, 0.5);
    const dir = vec3.subVectors(to, from).normalize();
    mesh.quaternion.setFromUnitVectors(Y, dir);
    mesh.scale.set(width, len * 1.15, 1);
    this.scene.add(mesh);
    this.slashes.push({ mesh, mat, age: 0, duration: 0.13 });
  }

  emit(kind: Burst, pt: THREE.Vector3, dir = Y, mult = 1) {
    const isBlood = kind === 'blood' || kind === 'bloodMist' || kind === 'bloodGreen' || kind === 'bloodZombie' || kind === 'bloodDemon';
    if (isBlood && !this.intensity) return;

    if (kind === 'bloodMist') {
      const amount = Math.round(props.bloodMist[0] * mult * this.intensity);
      for (let i = 0; i < amount && this.mistN < mistLimit; i++) {
        const m = this.mists[this.mistN] ??= { x: vec(), v: vec(), life: .44, duration: .44, size: .2, color: new THREE.Color() };
        this.mistN++;
        m.x.copy(pt);
        m.v.set(random(-1, 1), random(-.15, .85), random(-1, 1)).multiplyScalar(.85);
        if (dir !== Y) m.v.addScaledVector(dir, 1.45);
        m.v.multiplyScalar(random(.4, 1.35));
        m.size = random(.18, .38) * Math.min(1.8, Math.max(.7, mult));
        m.life = m.duration = random(.28, .52);
        m.color.setHex(colors.bloodMist[i % 3]);
      }
      return;
    }

    const [count, speed, size, life] = props[kind];
    const amount = Math.round(count * mult * (isBlood ? this.intensity : 1));
    for (let i = 0; i < amount && this.n < limit; i++) {
      const b = this.particles[this.n] ??= { x: vec(), v: vec(), life, duration: life, width: size, kind, color: new THREE.Color() };
      this.n++;
      b.kind = kind;
      b.x.copy(pt);
      const arterial = kind === 'blood' || kind === 'bloodGreen' || kind === 'bloodZombie' || kind === 'bloodDemon';
      const spray = kind === 'smoke' ? .366 : arterial ? .62 : kind === 'fire' ? 1.15 : .967;
      b.v.set(random(-1, 1), random(arterial ? -.08 : -.321, 1.12), random(-1, 1)).multiplyScalar(spray);
      if (dir !== Y) b.v.addScaledVector(dir, arterial ? 1.68 : .78);
      b.v.multiplyScalar(random(.35, 1.45) * speed);
      b.width = size * random(.45, 1.48);
      b.life = b.duration = life * random(.58, 1.26);
      b.color.setHex(colors[kind][i % 3]);
    }
    if (kind === 'blood' && mult >= .35) this.emit('bloodMist', pt, dir, mult * .85);
    if (kind === 'bloodDemon' && mult >= .6) this.emit('fire', pt, dir, mult * .3);
    if (kind === 'smoke') this.emit('spark', pt, dir, .7);
    if (kind === 'fire') {
      this.emit('smoke', pt, dir, mult * .55);
      this.emit('spark', pt, dir, mult * .85);
    }
  }

  // Paint directional impact splatter streak along the blow direction
  streak(pt: THREE.Vector3, dir: THREE.Vector3, size: number, tone: BloodTone = 'red') {
    if (!this.intensity) return;
    const id = this.nextStreakId++ % maxStreaks;
    this.streakMesh.count = Math.min(maxStreaks, this.nextStreakId);
    const s = size * clamp(this.intensity, .65, 1.55);
    const [freshHex] = poolPalette(tone, id);
    const yaw = Math.atan2(dir.x, dir.z);
    dummy.position.set(pt.x + dir.x * s * .42, .016 + .00001 * id, pt.z + dir.z * s * .42);
    dummy.scale.set(s * .85, 1, s * 1.15);
    dummy.rotation.set(0, yaw + Math.PI, 0);
    dummy.updateMatrix();
    this.streakMesh.setMatrixAt(id, dummy.matrix);
    tmpColor.setHex(freshHex);
    this.streakMesh.setColorAt(id, tmpColor);
    this.streakMesh.instanceMatrix.needsUpdate = true;
    if (this.streakMesh.instanceColor) this.streakMesh.instanceColor.needsUpdate = true;
  }

  // Paint a growing dark-crimson pool (on deaths/major bleeds) or fine droplet (when 3D droplets land)
  spot(pt: THREE.Vector3, size: number, grow = false, tone: BloodTone = 'red') {
    if (!this.intensity) return;
    if (grow) {
      const id = this.nextPoolId++ % maxPools;
      const old = this.pools.findIndex(p => p.id === id);
      if (old >= 0) this.pools.splice(old, 1);
      this.poolMesh.count = Math.min(maxPools, this.nextPoolId);
      const scaled = size * clamp(this.intensity, .65, 1.45);
      const [freshHex, driedHex] = poolPalette(tone, id);
      const angle = random(0, Math.PI * 2);
      this.pools.push({ x: pt.x, z: pt.z, age: 0, size: scaled, id, freshHex, driedHex, angle });
      this.paintPool(pt.x, pt.z, .04, id, freshHex, 0, driedHex, angle);
      return;
    }
    const id = this.nextTinyId++ % maxTinyDrops;
    this.tinyMesh.count = Math.min(maxTinyDrops, this.nextTinyId);
    const r = clamp(size * clamp(this.intensity, .6, 1.35), .04, .24);
    const [freshHex, driedHex] = poolPalette(tone, id);
    dummy.position.set(pt.x, .018 + .000008 * id, pt.z);
    dummy.scale.set(r * random(.85, 1.35), 1, r * random(.8, 1.25));
    dummy.rotation.set(0, random(0, Math.PI * 2), 0);
    dummy.updateMatrix();
    this.tinyMesh.setMatrixAt(id, dummy.matrix);
    tmpColor.setHex(freshHex).lerp(tmpDried.setHex(driedHex), random(.15, .55));
    this.tinyMesh.setColorAt(id, tmpColor);
    this.tinyMesh.instanceMatrix.needsUpdate = true;
    if (this.tinyMesh.instanceColor) this.tinyMesh.instanceColor.needsUpdate = true;
  }

  private paintPool(x: number, z: number, r: number, id: number, colorHex: number, mix: number, driedHex: number, angle: number) {
    dummy.position.set(x, .013 + .000014 * id, z);
    dummy.scale.set(r * 1.15, 1, r * .96);
    dummy.rotation.set(0, angle, 0);
    dummy.updateMatrix();
    this.poolMesh.setMatrixAt(id, dummy.matrix);
    tmpColor.setHex(colorHex);
    if (mix > 0) tmpColor.lerp(tmpDried.setHex(driedHex), mix);
    this.poolMesh.setColorAt(id, tmpColor);
    this.poolMesh.instanceMatrix.needsUpdate = true;
    if (this.poolMesh.instanceColor) this.poolMesh.instanceColor.needsUpdate = true;
  }

  update(dt: number, camera?: THREE.Camera) {
    for (const p of this.pools) {
      if (p.age > 8.5) continue;
      p.age += dt;
      // Pools seep outward smoothly & darken/coagulate realistically over 8.5s
      const spread = p.size * (1 - Math.exp(-p.age * .88));
      const coagulate = clamp(p.age / 8.2, 0, 1);
      this.paintPool(p.x, p.z, spread, p.id, p.freshHex, coagulate, p.driedHex, p.angle);
    }

    // Update shockwave rings
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.age += dt;
      const t = r.age / r.duration;
      if (t >= 1) {
        r.mesh.removeFromParent();
        r.mat.dispose();
        this.rings.splice(i, 1);
        continue;
      }
      const ease = 1 - Math.pow(1 - t, 3);
      r.mesh.scale.setScalar(0.18 + r.maxScale * ease);
      r.mat.opacity = 0.85 * (1 - t);
    }

    // Update weapon slash ribbons
    for (let i = this.slashes.length - 1; i >= 0; i--) {
      const s = this.slashes[i];
      s.age += dt;
      const t = s.age / s.duration;
      if (t >= 1) {
        s.mesh.removeFromParent();
        s.mat.dispose();
        this.slashes.splice(i, 1);
        continue;
      }
      s.mat.opacity = 0.72 * (1 - t);
    }

    // Update volumetric crimson aerosol mist puffs
    for (let i = 0; i < this.mistN; i++) {
      const m = this.mists[i];
      m.v.multiplyScalar(Math.exp(-dt * 4.2));
      m.v.y -= 0.7 * dt;
      m.x.addScaledVector(m.v, dt);
      m.life -= dt;
      if (m.life <= 0) {
        this.mists[i] = this.mists[--this.mistN];
        this.mists[this.mistN] = m;
        i--;
        continue;
      }
      const t = m.life / m.duration;
      const sc = m.size * (1.85 - t * 0.9) * Math.sin(Math.min(1, t * 2.2) * Math.PI * 0.5);
      dummy.position.copy(m.x);
      if (camera) dummy.quaternion.copy(camera.quaternion);
      else dummy.quaternion.identity();
      dummy.scale.set(sc, sc, 1);
      dummy.updateMatrix();
      this.mistMesh.setMatrixAt(i, dummy.matrix);
      this.mistMesh.setColorAt(i, m.color);
    }
    this.mistMesh.count = this.mistN;
    this.mistMesh.instanceMatrix.needsUpdate = true;
    if (this.mistMesh.instanceColor) this.mistMesh.instanceColor.needsUpdate = true;

    // Update 3D particles & flying liquid blood arcs
    for (let i = 0; i < this.n; i++) {
      const b = this.particles[i];
      b.v.y -= props[b.kind][4] * dt;
      b.x.addScaledVector(b.v, dt);
      b.life -= dt;
      if (b.life <= 0 || b.x.y < .01) {
        const droplet = b.kind === 'blood' || b.kind === 'bloodGreen' || b.kind === 'bloodZombie' || b.kind === 'bloodDemon';
        if (droplet && b.x.y < .01 && Math.random() < .52) {
          const tone: BloodTone = b.kind === 'bloodGreen' ? 'green' : b.kind === 'bloodZombie' ? 'zombie' : b.kind === 'bloodDemon' ? 'demon' : 'red';
          this.spot(b.x, b.width * random(3.2, 7.2), false, tone);
        }
        this.particles[i] = this.particles[--this.n];
        this.particles[this.n] = b;
        i--;
        continue;
      }
      const t = b.life / b.duration;
      const isDroplet = b.kind === 'blood' || b.kind === 'bloodGreen' || b.kind === 'bloodZombie' || b.kind === 'bloodDemon';
      const stretch = b.kind === 'spark' || b.kind === 'splinter' || b.kind === 'plasma';
      const size = b.width * (
        isDroplet ? .86 + .24 * t
          : b.kind === 'smoke' || b.kind === 'fire' ? 3.1 * Math.sin(t * Math.PI) * t
          : t
      );
      dummy.position.copy(b.x);
      const speedLen = b.v.length();
      const sy = isDroplet ? size * clamp(1.6 + speedLen * .55, 1.6, 5.2) : stretch ? size * 3.85 : size;
      dummy.scale.set(size, sy, size);
      if (speedLen > .001) dummy.quaternion.setFromUnitVectors(Y, vec3.copy(b.v).divideScalar(speedLen));
      dummy.updateMatrix();
      this.sparks.setMatrixAt(i, dummy.matrix);
      this.sparks.setColorAt(i, b.color);
    }
    this.sparks.count = this.n;
    this.sparks.instanceMatrix.needsUpdate = true;
    if (this.sparks.instanceColor) this.sparks.instanceColor.needsUpdate = true;
  }

  clear() {
    this.n = this.mistN = this.sparks.count = this.mistMesh.count = 0;
    this.nextPoolId = this.nextStreakId = this.nextTinyId = 0;
    this.poolMesh.count = this.streakMesh.count = this.tinyMesh.count = 0;
    this.pools.length = 0;
    for (const r of this.rings) { r.mesh.removeFromParent(); r.mat.dispose(); }
    this.rings.length = 0;
    for (const s of this.slashes) { s.mesh.removeFromParent(); s.mat.dispose(); }
    this.slashes.length = 0;
  }
}