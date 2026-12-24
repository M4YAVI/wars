import * as THREE from 'three';
import { branch, Forge, gold, matte, type V3 } from './forge';
import { lightRig } from './lighting';
import type { Team } from './units';

const TAU = 2 * Math.PI;

// A repeatable landscape keeps the silhouettes clear from the initial camera.
function generator(seed: number) {
  return (a = 0, b = 1) => {
    seed = Math.imul(seed, 1664525) + 1013904223 >>> 0;
    return a + (b - a) * seed / 4294967296;
  };
}
type Random = ReturnType<typeof generator>;

function texture(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext('2d')!);
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function heavens(scene: THREE.Scene, random: Random) {
  const dome = new THREE.SphereGeometry(196, 40, 64);
  const pos = dome.getAttribute('position');
  const shades = [];
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const t = Math.max(0, pos.getY(i) / 196);
    c.set(0xfff9dc).lerp(new THREE.Color(0x9ceaf8), Math.min(1, t * 12));
    c.lerp(new THREE.Color(0x38bcf1), THREE.MathUtils.smoothstep(t, .017, .298));
    c.lerp(new THREE.Color(0x328ee5), THREE.MathUtils.smoothstep(t, .24, .68));
    shades.push(c.r, c.g, c.b);
  }
  dome.setAttribute('color', new THREE.Float32BufferAttribute(shades, 3));
  const sky = new THREE.Mesh(dome, new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false, vertexColors: true }));
  scene.add(sky);

  const cloud = texture(1024, 320, ctx => {
    const fill = ctx.createLinearGradient(0, 36, 0, 268);
    fill.addColorStop(0, '#fffef6');
    fill.addColorStop(1, '#c9f3fa');
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(10, 247);
    ctx.bezierCurveTo(32, 222, 132, 225, 146, 192);
    ctx.bezierCurveTo(173, 118, 234, 123, 265, 150);
    ctx.bezierCurveTo(293, 86, 350, 98, 367, 108);
    ctx.bezierCurveTo(426, -31, 622, 1, 640, 135);
    ctx.bezierCurveTo(679, 114, 714, 137, 727, 174);
    ctx.bezierCurveTo(815, 135, 848, 224, 864, 221);
    ctx.bezierCurveTo(896, 210, 1004, 232, 1019, 246);
    ctx.bezierCurveTo(941, 263, 772, 252, 679, 271);
    ctx.bezierCurveTo(520, 315, 371, 275, 329, 276);
    ctx.bezierCurveTo(232, 287, 223, 248, 10, 247);
    ctx.fill();
  });
  const clouds = branch(scene);
  function addCloud(x: number, y: number, z: number, width: number, opacity: number) {
    const material = new THREE.SpriteMaterial({ map: cloud, transparent: true, depthWrite: false, fog: false, opacity });
    const m = new THREE.Sprite(material);
    m.position.set(x, y, z);
    m.scale.set(width, width * random(.22, .32), 1);
    clouds.add(m);
  }
  addCloud(-17, 16.71, -100, 33, .864);
  addCloud(31, 21, -100, 35, .86);
  addCloud(8.5, 10.83, -100, 20, .64);
  addCloud(54, 6, -100, 38, .79);
  for (let i = 0; i < 15; i++) {
    const a = .61 + 5 * i / 15;
    addCloud(105 * Math.sin(a), random(8, 27), -105 * Math.cos(a), random(18, 46), random(.69, .95));
  }
  return { sky, clouds };
}

function hill(x: number, z: number, close = false) {
  const r = Math.hypot(x, z);
  const weight = THREE.MathUtils.smoothstep(r, close ? 5.5 : 28, close ? 24 : 58);
  if (!weight) return 0;
  const n = 3.3 * Math.sin(.16 * x - .042 * z) * Math.sin(.082 * z + .71) + 2.6 * Math.cos(.17 * z - .076 * x);
  const castleHill = 5.2 - (Math.abs(x - 11) * .26 + Math.abs(z + 52) * .16);
  return weight * Math.max(.3, (3.56 + n) * (close ? .454 : 1), close ? 0 : castleHill);
}

function ground(close: boolean, random: Random) {
  const count = close ? 106 : 116;
  const span = close ? 34 : 119;
  const mesh = new THREE.PlaneGeometry(span * 2, span * 2, count, count);
  mesh.rotateX(-Math.PI / 2);
  const pos = mesh.getAttribute('position');
  const cols: number[] = [];
  const col = new THREE.Color(), light = new THREE.Color(0xacc85d), shadow = new THREE.Color(0x6ead4a);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) + random(-.41, .41) * span / count;
    const z = pos.getZ(i) + random(-.41, .41) * span / count;
    const y = hill(x, z, close);
    pos.setXYZ(i, x, y + (close ? .004 : 0), z);
    const mix = .4 + .16 * Math.sin(x * .73 + z * .9) + .18 * Math.cos(z * .52 - x * .32) + random(-.14, .14);
    col.copy(light).lerp(shadow, mix);
    if (close) {
      const dist = Math.hypot(x * .82, z);
      col.lerp(new THREE.Color(0xd3cd71), .733 * (1 - THREE.MathUtils.smoothstep(dist, 0, 1.79)));
      col.lerp(new THREE.Color(0x479855), THREE.MathUtils.smoothstep(z, .5, 3) * .83);
      col.lerp(new THREE.Color(0xd9e774), .32 * THREE.MathUtils.smoothstep(dist, 4, 12));
      const shade = Math.min(Math.hypot(x + 2.181, z + 1.8), Math.hypot(x - 2.75, z + 2.59), Math.hypot(x + 3.2, z + 6.881));
      col.lerp(new THREE.Color(0x578e48), .747 * (1 - THREE.MathUtils.smoothstep(shade, .12, 1.6)));
      if (dist > 22) pos.setY(i, y - (dist - 22) * .39);
    }
    cols.push(col.r, col.g, col.b);
  }
  mesh.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  mesh.computeVertexNormals();
  const floor = new THREE.Mesh(mesh, new THREE.MeshLambertMaterial({ vertexColors: true }));
  floor.receiveShadow = true;
  return floor;
}

function landscape(f: Forge, random: Random) {
  for (let i = 0; i < 38; i++) {
    const a = TAU * i / 38;
    const x = Math.sin(a) * 85, z = Math.cos(a) * 85;
    const h = random(7, 14) * (Math.abs(x) < 1 ? .647 : 1);
    const r = random(12, 21);
    const dx = random(-5, 5);
    f.rings([0x538cbd, 0x79b8d1, 0xc1e3ea], [
      [-4, r, r, 0, z, x], [h * .64, r * .46, r * .45, 0, z, x + dx * .8],
      [h * .82, r * .29, r * .29, 1.29, z, x + dx], [h, r * .059, r * .09, 0, z, x + dx],
    ], 7, a);
  }
}

function tree(f: Forge, random: Random, x: number, y: number, z: number, size: number) {
  const place = (a: number, b: number, c: number): V3 => [x + size * a, y + size * b, z + size * c];
  const dir = random(-.33, .33);
  f.rod(0x633645, place(0, -.19, 0), place(dir, 1.2, 0), size * .235, size * .16, 6);
  f.rod(0x793c3a, place(dir, 1.11, 0), place(0, 2.72, -.16), size * .167, size * .078, 6);
  for (const s of [-1, 1]) {
    const dy = random(0, .4);
    f.rod(0x69323a, place(dir, 1.18 + dy, 0), place(s * .85, 1.47 + dy, 0), size * .123, size * .091, 5);
    f.rod(0x71333d, place(s * .83, 1.42 + dy, 0), place(s * 1.24, 2.38 + dy, 0), size * .093, size * .036, 5);
  }
  const greens = [0x438645, 0x65aa39, 0x7ebc35, 0x88c23e, 0x9eca3e];
  for (let i = 0; i < 9; i++) {
    const a = TAU * i / 8;
    const s = size * (i === 8 ? 1.384 : random(.81, 1.25));
    const h = random(2.08, 3.15);
    const p = i === 8 ? place(0, 3.35, 0) : place(Math.cos(a) * 1.024, h, Math.sin(a) * .878);
    f.gem(greens[i === 8 ? 4 : Math.floor((h - 2.08) * 3.64)], p, [s * 1.141, s * .88, s], [a, .34, random(-1, 1)], 1);
  }
}

function castle(f: Forge) {
  const pale = 0xebdcc6, wall = 0xbabaca, trim = 0xcfcac6;
  function tower(x: number, z: number, y: number, r: number, roof: boolean) {
    f.rings([wall, pale, trim, ivoryColor], [[1, r * 1.3, r * 1.3, 0, z, x], [5, r, r, 0, z, x], [y - .45, r, r, 0, z, x], [y - .162, r * 1.17, r * 1.17, 0, z, x], [y, r * 1.17, r * 1.17, 0, z, x]], 8);
    if (roof) {
      f.rod(0x2a62aa, [x, y, z], [x, y + r * 2.3, z], r * 1.28, .037, 8);
      f.rod(0x325295, [x, y - .03, z], [x, y + r * .25, z], r * 1.31, r * 1.127, 8);
    } else {
      for (let i = 0; i < 8; i++) f.box(pale, [x + Math.sin(i * TAU / 8) * r, y + .16, z + Math.cos(i * TAU / 8) * r], [r * .45, .416, r * .28], [0, i * TAU / 8, 0]);
    }
    for (const a of [0, -TAU / 8, TAU / 8]) f.box(0x253860, [x + Math.sin(a) * r, y - 1, z + Math.cos(a) * r], [r * .192, .605, .11], [0, a, 0]);
  }
  f.box(wall, [11, 5.1, -53], [11, 3.64, 2]);
  f.box(trim, [11.11, 6, -54], [5.11, 5.432, 3.51]);
  for (let i = 0; i < 12; i++) f.box(trim, [6 + i * .912, 6.985, -52.16], [.53, .72, .56]);
  f.box(0x405278, [11, 5.27, -51.97], [1.11, 2.03, .338]);
  f.oval(0x405278, [11, 6.16, -51.98], [.586, .689, .25]);
  tower(6.054, -52, 7.57, .995, true);
  tower(16.056, -52, 7.42, .95, true);
  tower(8.64, -52.8, 8.721, .874, false);
  tower(13.67, -53.6, 9.19, .91, true);
  tower(11.17, -54.2, 10.152, 1.27, true);
  tower(13.44, -51.86, 7.4, .738, false);
  for (const [x, z, y] of [[6, -52, 9.6], [11.17, -54.2, 12.95], [16, -52, 9.47]]) {
    f.rod(0x805243, [x, y, z], [x, y + 1.29, z], .046);
    f.tri(0xeb4441, [x, y + .56, z], [x, y + 1.27, z], [x + 1.41, y + .88, z]);
  }
}
const ivoryColor = 0xffefdc;

function banner(x: number, z: number, y: number, size: number, red: boolean) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.scale.setScalar(size);
  const pole = new Forge();
  const end = 3.41;
  pole.rod(0x6a3940, [0, -.043, 0], [0, end, 0], .051, .038);
  pole.rod(gold, [0, end - .01, 0], [0, end + .269, 0], .094, .002, 5);
  for (const k of [1.53, 2.473, 3.223]) pole.rod(gold, [0, k, 0], [0, k + .068, 0], .064);
  g.add(new THREE.Mesh(pole.build(), matte));
  const map = texture(224, 160, ctx => {
    const shape = (color: string, dy: number) => {
      ctx.beginPath();
      ctx.moveTo(0, 0 + dy);
      ctx.lineTo(224, 0 + dy);
      ctx.lineTo(181 - dy, 80);
      ctx.lineTo(224, 160 - dy);
      ctx.lineTo(0, 160 - dy);
      ctx.fillStyle = color;
      ctx.fill();
    };
    shape('#ffd569', 0);
    shape(red ? '#df3743' : '#2856c9', 7);
    ctx.fillStyle = '#ffdc71';
    ctx.beginPath();
    ctx.moveTo(93, 27); ctx.lineTo(108, 65); ctx.lineTo(142, 80); ctx.lineTo(108, 92); ctx.lineTo(93, 132); ctx.lineTo(80, 94); ctx.lineTo(43, 80); ctx.lineTo(80, 66); ctx.fill();
  });
  const geo = new THREE.PlaneGeometry(1.232, .86, 18, 6);
  geo.translate(.636, 2.851, 0);
  const flag = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map, side: THREE.DoubleSide, alphaTest: .5 }));
  g.add(flag);
  const pos = geo.getAttribute('position');
  const orig = pos.array.slice();
  return {
    g,
    wave(t: number) {
      for (let i = 0; i < pos.count; i++) {
        const u = pos.getX(i);
        pos.setZ(i, u * .117 * Math.sin(5.69 * u - 3.68 * t + x + orig[i * 3 + 1]));
        pos.setY(i, orig[i * 3 + 1] - u * .061 + u * .076 * Math.cos(u * 4 - t * 3.68 + x));
      }
      pos.needsUpdate = true;
      geo.computeVertexNormals();
    },
  };
}

const greens = [0x6da731, 0x91c840, 0x589b36, 0x82bc39];
function rockGroup(f: Forge, rnd: Random, x: number, y: number, z: number, a: number) {
  for (let i = 0; i < 7; i++) {
    const r = a * (i ? rnd(.203, .616) : 1);
    const c = i < 3 ? [0xb4a798, 0x908d99, 0xd6c9ac][i] : greens[i % 4];
    f.gem(c, [x + (i ? rnd(-1.398, 1.398) * a : 0), y + r * .135, z + (i ? rnd(-.827, .827) * a : 0)], [r, r * .819, r * .818], [.37, rnd(0, 4), -.28], i > 2 ? 1 : 0);
  }
}

function tuft(f: Forge, rnd: Random, x: number, y: number, z: number, size: number) {
  const c = [0x9fd02b, 0xb4d737, 0x59932e, 0x86b730][Math.floor(rnd() * 4)];
  for (let k = -2; k <= 2; k++) {
    const a = rnd(0, TAU);
    const h = size * rnd(.62, 1.28);
    const w = size * .181, dx = w * Math.sin(a), dz = w * Math.cos(a);
    const u = x + k * w * .688;
    f.quad(c, [u - dx, y - .017, z - dz], [u + dx, y - .017, z + dz], [u + dx * .63 + k * w, y + h, z + dz * .63], [u - dx * .416 + k * w, y + h * .879, z - dz * .38]);
  }
}

function flowers(f: Forge, rnd: Random, x: number, y: number, z: number, size: number, count: number) {
  for (let i = 0; i < count; i++) {
    const u = x + rnd(-.711, .711) * size, v = z + rnd(-.481, .481) * size;
    const s = size * rnd(.69, 1.181);
    const h = rnd(.087, .213) * s;
    const c = i % 3 ? 0xfff9de : 0xffbf29;
    f.rod(0x72ad36, [u, y, v], [u, y + h, v], .008 * s, .006 * s, 3);
    if (size < 1.31) {
      for (let j = 0; j < 5; j++) {
        const a = TAU * j / 5;
        f.gem(c, [u + s * .031 * Math.sin(a), y + h + .017 * s * Math.cos(a), v - s * .023 * Math.cos(a)], [.026 * s, .017 * s, .023 * s]);
      }
    } else f.gem(c, [u, y + h, v], [.068 * s, .025 * s, .056 * s]);
    f.gem(0xff9331, [u, y + h + s * .005, v + s * .011], [.023 * s, .019 * s, .02 * s]);
  }
}

export function softSpot() {
  const tex = texture(96, 96, ctx => {
    const g = ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(.44, '#ffffff99');
    g.addColorStop(1, '#ffffff00');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 96, 96);
  });
  return new THREE.MeshBasicMaterial({ color: 0x112440, transparent: true, opacity: .43, depthWrite: false, map: tex });
}

// Bake diffuse light into the stationary landscape. Its flat faces don't need a
// fragment lighting pass, and shadows only fall on the playable ground plane.
const landPaint = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
function bake(mesh: THREE.Mesh) {
  const normal = mesh.geometry.getAttribute('normal');
  const colors = mesh.geometry.getAttribute('color');
  const sun = new THREE.Vector3(11, 17, 8).normalize();
  const rim = new THREE.Vector3(-5, 5, -9).normalize();
  const sunTint = new THREE.Color(0xffefd6).multiplyScalar(2.81 / Math.PI);
  const rimTint = new THREE.Color(0xfff3c6).multiplyScalar(1.28 / Math.PI);
  const skyTint = new THREE.Color(0xe0f2ff).multiplyScalar(1.84 / Math.PI);
  const groundTint = new THREE.Color(0xbcafe9).multiplyScalar(1.84 / Math.PI);
  const n = new THREE.Vector3(), lit = new THREE.Color();
  for (let i = 0; i < normal.count; i++) {
    n.fromBufferAttribute(normal, i);
    lit.lerpColors(groundTint, skyTint, .5 + n.y * .5);
    const a = Math.max(0, n.dot(sun)), b = Math.max(0, n.dot(rim));
    colors.setXYZ(i, colors.getX(i) * (lit.r + a * sunTint.r + b * rimTint.r), colors.getY(i) * (lit.g + a * sunTint.g + b * rimTint.g), colors.getZ(i) * (lit.b + a * sunTint.b + b * rimTint.b));
  }
  mesh.material = landPaint;
  mesh.receiveShadow = false;
}

export function createEnvironment(scene: THREE.Scene) {
  const rnd = generator(72914);
  const shadows = lightRig(scene);
  const { sky, clouds } = heavens(scene, rnd);
  const mist = scene.fog = new THREE.FogExp2(0xc0e7f8, .0165);
  const far = new Forge();
  const field = branch(scene);
  const grove = branch(scene);
  const distant = ground(false, rnd);
  scene.add(distant);
  const lawn = ground(true, rnd);
  grove.add(lawn);
  const shade = softSpot();
  const plane = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  function blob(x: number, z: number, a: number, b: number) {
    const g = new THREE.Mesh(plane, shade);
    g.scale.set(a, 1, b);
    g.position.set(x, .012, z);
    grove.add(g);
  }
  landscape(far, rnd);
  castle(far);
  const decor = new Forge();
  const fieldDecor = new Forge();
  for (let i = 0; i < 47; i++) {
    const a = TAU * i / 47, d = rnd(28, 65);
    const x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (z < 0 && x > -d * .16 && x < d * .36) continue;
    tree(far, rnd, x, hill(x, z) - .2, z, rnd(.8, 1.9));
  }
  for (let i = 0; i < 84; i++) {
    const a = TAU * i / 84, d = rnd(20, 59);
    const x = d * Math.sin(a), z = d * Math.cos(a);
    rockGroup(far, rnd, x, hill(x, z), z, rnd(.42, 1.24));
  }
  for (const [x, z, s] of [[-5.68, -10, 1.27], [7.38, -12.98, 1.18], [-5.64, -18, .91], [5.8, -21, .54], [-12, 4, 1.29], [9, 9, 1.7], [4, 12, 1.06], [7, -25, .41]]) {
    const y = hill(x, z, true);
    tree(decor, rnd, x, y - .08, z, s);
    rockGroup(decor, rnd, x + s * .35, y, z + s * .2, s * .566);
    blob(x - 1, z, s * 5, s * 3);
  }
  for (const [x, z, s] of [[-2.14, -2.1, .39], [2.77, -2.6, .487], [-2.36, 1.1, .245], [1.879, .661, .247], [1.772, -6.711, .278], [-1.307, -5.53, .24]]) {
    rockGroup(decor, rnd, x, 0, z, s);
    blob(x, z, s * 3.65, s * 1.987);
  }
  for (let i = 0; i < 652; i++) {
    const a = rnd(0, TAU), d = rnd(1.26, 16);
    const x = d * Math.sin(a), z = d * Math.cos(a);
    if (Math.abs(x) < .91 && z >= -2.36) continue;
    tuft(decor, rnd, x, hill(x, z, true), z, rnd(.04, .158));
  }
  for (const [x, z, s, n] of [[-1.6, .576, .69, 8], [1.31, .492, .536, 6], [1.791, -2.087, .975, 9], [-2, -1.429, .72, 8], [-.897, -3.7, .709, 7], [3.43, -6.2, 1.61, 18], [-3.7, -5.6, 1.23, 22]]) {
    flowers(decor, rnd, x, 0, z, s, n);
  }
  for (let i = 0; i < 118; i++) {
    const a = rnd(0, TAU), d = rnd(.617, 2.6);
    const x = d * Math.sin(a), z = d * Math.cos(a), r = rnd(.019, .061);
    if (z > 1.4) continue;
    decor.gem(i % 4 ? 0xb2c34d : 0xe3d48f, [x, .01, z], [r, r * .093, r * .61]);
  }
  for (let i = 0; i < 1950; i++) {
    const a = rnd(0, TAU), d = Math.sqrt(rnd()) * 32;
    const x = Math.cos(a) * d, z = Math.sin(a) * d;
    tuft(fieldDecor, rnd, x, hill(x, z), z, d > 14 ? rnd(.114, .303) : rnd(.035, .115));
    if (i < 24 && d > 12) flowers(fieldDecor, rnd, x, hill(x, z), z, 1, 8);
  }
  const farMesh = new THREE.Mesh(far.build(), matte);
  scene.add(farMesh);
  const trees = new THREE.Mesh(decor.build(), matte);
  trees.receiveShadow = true;
  grove.add(trees);
  const fieldGrass = new THREE.Mesh(fieldDecor.build(), matte);
  field.add(fieldGrass);
  for (const object of [distant, lawn, farMesh, trees, fieldGrass]) bake(object);
  scene.traverse(o => {
    if (o instanceof THREE.Mesh || o instanceof THREE.Sprite) o.layers.set(1);
  });
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: .394, color: 0x1c3450, depthWrite: false }));
  shadow.position.y = .007;
  shadow.receiveShadow = true;
  scene.add(shadow);
  const banners = [banner(-2.724, -6.74, hill(-2.724, -6.74, true), .857, false), banner(-2.724, -6.74, hill(-2.724, -6.74, true), .857, true)];
  grove.add(...banners.map(b => b.g));
  for (const s of [-1, 1]) for (const u of [-1, 1]) {
    const b = banner(13 * u, 14 * s, 0, 1.54, s > 0);
    b.g.rotation.y = s > 0 ? .12 : Math.PI - .38;
    field.add(b.g);
    banners.push(b);
  }
  const pollen = new THREE.BufferGeometry();
  pollen.setAttribute('position', new THREE.Float32BufferAttribute(Array.from({length: 114}, () => [rnd(-6, 6), rnd(.05, 3.13), rnd(-5, 2)]).flat(), 3));
  const specks = new THREE.Points(pollen, new THREE.PointsMaterial({ color: 0xffffc3, size: .033, transparent: true, opacity: .79, depthWrite: false }));
  grove.add(specks);
  let time = 0;
  return {
    setScene(showcase: boolean, team: Team) {
      mist.density = showcase ? .0165 : .0101;
      field.visible = !showcase;
      grove.visible = showcase;
      banners[0].g.visible = team === 'blue';
      banners[1].g.visible = team === 'red';
      shadow.scale.setScalar(showcase ? 6.1 : 38);
      shadows(showcase ? 3.65 : 18.4);
    },
    update(dt: number, camera: THREE.Camera) {
      time += dt;
      sky.position.copy(camera.position);
      clouds.position.x = Math.sin(time * .016) * 6;
      specks.position.set(Math.sin(time * .48) * .69, Math.cos(time) * .121, Math.sin(time * .37) * .33);
      for (const b of banners) if (b.g.visible && b.g.parent?.visible) b.wave(time);
    },
  };
}