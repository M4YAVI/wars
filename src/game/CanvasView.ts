import * as THREE from 'three';

// Software devices use the same transformed meshes and hit tests. Drawing the
// flat faces directly avoids emulating a full material/shadow shader per pixel.
const sun = new THREE.Vector3(11, 17, 8).normalize();
const rim = new THREE.Vector3(-5, 5, -9).normalize();
const shadow = new THREE.Matrix4().set(1, -11 / 17, 0, 0, 0, 0, 0, .016, 0, -8 / 17, 1, 0, 0, 0, 0, 1);
const linear = new Uint8Array(4096);
for (let i = 0; i < linear.length; i++) {
  const v = i / 4095;
  linear[i] = Math.round(255 * (v < .0031308 ? v * 12.92 : v ** (1 / 2.4) * 1.055 - .055));
}
const light = (v: number) => linear[Math.min(4095, Math.max(0, Math.round(v * 4095)))];
const rgb = (r: number, g: number, b: number) => 0xff000000 | light(r) | light(g) << 8 | light(b) << 16;
const textures = new WeakMap<THREE.Texture, ImageData>();
function pixels(tex: THREE.Texture) {
  let data = textures.get(tex);
  if (!data) {
    const image = tex.image as HTMLCanvasElement;
    data = image.getContext('2d')!.getImageData(0, 0, image.width, image.height);
    textures.set(tex, data);
  }
  return data;
}

const pos = new THREE.Vector3(), normal = new THREE.Vector3(), half = new THREE.Vector3();
const model = new THREE.Matrix4(), transform = new THREE.Matrix4(), instance = new THREE.Matrix4();
const normals = new THREE.Matrix3();
const tint = new THREE.Color();
const white = new THREE.Color();

export class CanvasView {
  readonly domElement = document.createElement('canvas');
  private ctx = this.domElement.getContext('2d', { alpha: false, willReadFrequently: true })!;
  private width = 0;
  private height = 0;
  private frame!: ImageData;
  private depth!: Float32Array;
  private visible!: Uint32Array;
  private shadowMask!: Uint8Array;
  private background!: Uint32Array;
  private ground!: Float32Array;
  private readonly last = new THREE.Matrix4();
  private readonly vp = new THREE.Matrix4();
  private readonly frustum = new THREE.Frustum();
  private sceneVersion = -1;
  private fog = 0;
  private eye = new THREE.Vector3();
  private projected = new Float32Array(0);
  private layers: THREE.Mesh[] = [];
  private dynamic: THREE.Mesh[] = [];
  private instances: THREE.InstancedMesh[] = [];
  private clouds: THREE.Sprite[] = [];
  private motes: THREE.Points[] = [];

  setSize(w: number, h: number) {
    const ratio = Math.min(2, Math.sqrt(4280000 / (w * h)));
    const width = Math.round(w * ratio), height = Math.round(h * ratio);
    if (width === this.width && height === this.height) return;
    this.domElement.style.width = '100%';
    this.domElement.style.height = '100%';
    this.domElement.width = this.width = width;
    this.domElement.height = this.height = height;
    this.frame = this.ctx.createImageData(width, height);
    this.visible = new Uint32Array(this.frame.data.buffer);
    this.depth = new Float32Array(width * height);
    this.background = new Uint32Array(width * height);
    this.ground = new Float32Array(width * height);
    this.shadowMask = new Uint8Array(width * height);
    this.sceneVersion = -1;
  }

  private sky(camera: THREE.PerspectiveCamera) {
    const { width, height } = this;
    const cool = new THREE.Color(0x9ceaf8), blue = new THREE.Color(0x38bcf1), deep = new THREE.Color(0x328ee5);
    const buf = this.visible;
    for (let i = 0; i < height; i++) {
      const y = Math.max(0, pos.set(0, 1 - 2 * i / height, .1).unproject(camera).sub(this.eye).normalize().y);
      tint.set(0xfff9dc).lerp(cool, Math.min(1, 12 * y)).lerp(blue, THREE.MathUtils.smoothstep(y, .017, .298)).lerp(deep, THREE.MathUtils.smoothstep(y, .24, .68));
      buf.fill(rgb(tint.r, tint.g, tint.b), width * i, width * (i + 1));
    }
    for (const s of this.clouds) {
      pos.setFromMatrixPosition(s.matrixWorld);
      const distance = -pos.applyMatrix4(camera.matrixWorldInverse).z;
      if (distance < .1) continue;
      pos.applyMatrix4(camera.projectionMatrix);
      const k = camera.projectionMatrix.elements[5] * height / (distance * 2);
      const w = s.scale.x * k, h = s.scale.y * k;
      const x0 = Math.floor((pos.x + 1) * width * .5 - w / 2), y0 = Math.floor((1 - pos.y) * height * .5 - h / 2);
      if (x0 > width || y0 > height || x0 + w <= 0 || y0 + h <= 0) continue;
      const { data, width: tw, height: th } = pixels(s.material.map!);
      const xmax = Math.min(width, x0 + w), ymax = Math.min(height, y0 + h);
      for (let y = Math.max(0, y0); y < ymax; y++) {
        const j = tw * Math.floor((y - y0) * th / h);
        const row = y * width;
        for (let x = Math.max(0, x0); x < xmax; x++) {
          const k = 4 * (j + Math.floor((x - x0) * tw / w));
          const f = data[k + 3] / 255 * s.material.opacity;
          if (f === 0) continue;
          const a = 1 - f, bg = buf[row + x];
          buf[row + x] = 0xff000000 | ((bg & 255) * a + data[k] * f) | ((bg >> 8 & 255) * a + data[k + 1] * f) << 8 | ((bg >> 16 & 255) * a + data[k + 2] * f) << 16;
        }
      }
    }
    this.depth.fill(0);
  }

  // Clip to the pixel bounds of each scanline. Interpolating reciprocal depth
  // keeps crossing blades, overlapping armor and embedded arrows in order.
  private face(i: number, j: number, k: number, color: number, shade: boolean, interpolate: boolean, image?: ImageData, uv?: ArrayLike<number>) {
    const a = this.projected;
    const ax = a[i], ay = a[i + 1], bx = a[j], by = a[j + 1], cx = a[k], cy = a[k + 1];
    const za = a[i + 2], zb = a[j + 2], zc = a[k + 2];
    const maxX = Math.min(this.width - 1, Math.floor(Math.max(ax, bx, cx)));
    const minX = Math.max(0, Math.ceil(Math.min(ax, bx, cx)));
    if (minX > maxX || za < 0 || zb < 0 || zc < 0) return;
    const maxY = Math.min(this.height - 1, Math.floor(Math.max(ay, by, cy)));
    const minY = Math.max(0, Math.ceil(Math.min(ay, by, cy)));
    if (minY > maxY) return;
    const x1 = bx - ax, y1 = by - ay, x2 = cx - ax, y2 = cy - ay;
    const area = x1 * y2 - x2 * y1;
    if (Math.abs(area) < .0001) return;
    const db = y2 / area, dc = -y1 / area;
    const zx = db * (zb - za) + dc * (zc - za);
    const edge1 = x1 / y1, edge2 = x2 / y2, edge3 = (cx - bx) / (cy - by);
    const depth = this.depth, pixels = this.visible;
    const r = a[i + 3], g = a[i + 4], b = a[i + 5];
    const dr1 = a[j + 3] - r, dr2 = a[k + 3] - r;
    const dg1 = a[j + 4] - g, dg2 = a[k + 4] - g;
    const db1 = a[j + 5] - b, db2 = a[k + 5] - b;
    const i0 = i / 3, i1 = j / 3, i2 = k / 3;
    for (let y = minY; y <= maxY; y++) {
      let left = maxX, end = minX;
      if ((y - ay) * (y - by) <= 0 && ay !== by) left = end = ax + (y - ay) * edge1;
      if ((y - ay) * (y - cy) <= 0 && ay !== cy) {
        const x = ax + (y - ay) * edge2;
        left = Math.min(left, x); end = Math.max(end, x);
      }
      if ((y - by) * (y - cy) <= 0 && by !== cy) {
        const x = bx + (y - by) * edge3;
        left = Math.min(left, x); end = Math.max(end, x);
      }
      const start = Math.max(Math.ceil(left), minX);
      end = Math.min(maxX, Math.floor(end));
      let wb = db * (start - ax) - x2 * (y - ay) / area;
      let wc = dc * (start - ax) + x1 * (y - ay) / area;
      let z = za + (zb - za) * wb + (zc - za) * wc;
      let at = y * this.width + start;
      for (let x = start; x <= end; x++, at++, wb += db, wc += dc, z += zx) {
        if (z <= depth[at]) continue;
        if (shade) {
          if (this.shadowMask[at]) continue;
          this.shadowMask[at] = 1;
          const value = pixels[at];
          pixels[at] = 0xff000000 | (value & 255) * .65 | (value >> 8 & 255) * .692 << 8 | ((value >> 16 & 255) * .74 + 12) << 16;
          continue;
        }
        if (image && uv) {
          const u = uv[i0] * (1 - wb - wc) + wb * uv[i1] + wc * uv[i2];
          const v = uv[i0 + 1] * (1 - wb - wc) + wb * uv[i1 + 1] + wc * uv[i2 + 1];
          const id = 4 * (Math.round(u * (image.width - 1)) + (image.height - Math.round(v * (image.height - 1)) - 1) * image.width);
          const data = image.data, alpha = data[id + 3] / 255;
          if (alpha < .004) continue;
          if (alpha < .98) {
            const val = pixels[at], f = 1 - alpha * .43;
            pixels[at] = 0xff000000 | (val & 255) * f | (val >> 8 & 255) * f << 8 | (val >> 16 & 255) * f << 16;
            continue;
          }
          pixels[at] = 0xff000000 | data[id] | data[id + 1] << 8 | data[id + 2] << 16;
        } else if (interpolate) {
          pixels[at] = 0xff000000 | (r + dr1 * wb + dr2 * wc) | (g + dg1 * wb + dg2 * wc) << 8 | (b + db1 * wb + db2 * wc) << 16;
        } else pixels[at] = color;
        depth[at] = z;
      }
    }
  }

  private mesh(mesh: THREE.Mesh, mat: THREE.Matrix4, shade = false, instanceColor = white) {
    const geo = mesh.geometry;
    const p = geo.attributes.position.array;
    const c = geo.attributes.color?.array;
    const indices = geo.index?.array;
    const n = geo.attributes.normal.array;
    const material = mesh.material as THREE.MeshPhongMaterial;
    const lit = !shade && !(material instanceof THREE.MeshBasicMaterial);
    const tex = !shade && material.map ? pixels(material.map) : undefined;
    const gradient = !!indices && !!c && !shade;
    transform.multiplyMatrices(this.vp, mat);
    const e = transform.elements;
    const hw = this.width * .5, hh = this.height * .5;
    if (this.projected.length < p.length * 2) this.projected = new Float32Array(p.length * 2);
    const a = this.projected;
    const fog = this.fog;
    for (let i = 0; i < p.length; i += 3) {
      const x = p[i], y = p[i + 1], z = p[i + 2];
      const w = e[3] * x + e[7] * y + e[11] * z + e[15];
      const iz = w <= .03 ? -1 : 1 / w;
      const k = i * 2;
      a[k] = hw + (e[0] * x + e[4] * y + e[8] * z + e[12]) * iz * hw;
      a[k + 1] = hh - (e[1] * x + e[5] * y + e[9] * z + e[13]) * iz * hh;
      a[k + 2] = iz;
      if (gradient) {
        const f = Math.exp(-fog * w * w);
        a[k + 3] = light(c[i] * f + .527 * (1 - f));
        a[k + 4] = light(c[i + 1] * f + .799 * (1 - f));
        a[k + 5] = light(c[i + 2] * f + .94 * (1 - f));
      }
    }
    if (lit) {
      normals.getNormalMatrix(mat);
      half.setFromMatrixPosition(mat).sub(this.eye).normalize().negate().add(sun).normalize();
    }
    const count = indices ? indices.length : p.length / 3;
    for (let ix = 0; ix < count; ix += 3) {
      const i = 6 * (indices ? indices[ix] : ix);
      const j = 6 * (indices ? indices[ix + 1] : ix + 1);
      const k = 6 * (indices ? indices[ix + 2] : ix + 2);
      if (Math.max(a[i], a[j], a[k]) < 0 || Math.min(a[i], a[j], a[k]) >= this.width || Math.min(a[i + 1], a[j + 1], a[k + 1]) >= this.height || Math.max(a[i + 1], a[j + 1], a[k + 1]) < 0) continue;
      const back = (a[j] - a[i]) * (a[k + 1] - a[i + 1]) > (a[k] - a[i]) * (a[j + 1] - a[i + 1]);
      if (back && (material.side === THREE.FrontSide || (lit && !tex && mesh.name !== 'torso') || (shade && mesh.name !== 'torso'))) continue;
      let packed = 0;
      if (!shade && !gradient && !tex) {
        const id = i / 2;
        let r = c ? c[id] : instanceColor.r * material.color.r;
        let g = c ? c[id + 1] : instanceColor.g * material.color.g;
        let b = c ? c[id + 2] : instanceColor.b * material.color.b;
        if (lit) {
          normal.fromArray(n, id).applyNormalMatrix(normals);
          if (back) normal.negate();
          const v = normal.y * .5 + .5;
          const d = Math.max(0, normal.dot(sun)), edge = Math.max(0, normal.dot(rim));
          const gloss = .12 * Math.max(0, normal.dot(half)) ** 24;
          r = r * (.294 + .146 * v + .895 * d + .408 * edge) + gloss;
          g = g * (.251 + .259 * v + .772 * d + .366 * edge) + gloss;
          b = b * (.469 + .117 * v + .602 * d + .228 * edge) + gloss;
        }
        const f = Math.exp(-fog / (a[i + 2] * a[i + 2]));
        packed = rgb(r * f + .527 * (1 - f), g * f + .799 * (1 - f), b * f + .94 * (1 - f));
      }
      this.face(i, j, k, packed, shade, gradient, tex, geo.attributes.uv?.array);
    }
  }

  render(scene: THREE.Scene, camera: THREE.PerspectiveCamera) {
    scene.updateMatrixWorld();
    camera.updateMatrixWorld();
    this.eye.copy(camera.position);
    this.vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    const fog = (scene.fog as THREE.FogExp2).density;
    this.fog = fog * fog;
    const dirty = this.sceneVersion !== fog || this.vp.elements.some((x, i) => Math.abs(this.last.elements[i] - x) > .0004);
    this.layers.length = this.dynamic.length = this.instances.length = this.clouds.length = this.motes.length = 0;
    this.frustum.setFromProjectionMatrix(this.vp);
    scene.traverseVisible(o => {
      if (o instanceof THREE.Sprite) this.clouds.push(o);
      else if (o instanceof THREE.InstancedMesh) this.instances.push(o);
      else if (o instanceof THREE.Points) this.motes.push(o);
      else if (o instanceof THREE.Mesh && !(o.material instanceof THREE.ShadowMaterial) && o.material.side !== THREE.BackSide) {
        if (o.layers.isEnabled(1)) {
          if (dirty) this.layers.push(o);
        } else if (this.frustum.intersectsObject(o)) this.dynamic.push(o);
      }
    });
    if (dirty) {
      this.sceneVersion = fog;
      this.last.copy(this.vp);
      this.sky(camera);
      for (const mesh of this.layers) this.mesh(mesh, mesh.matrixWorld);
      this.background.set(this.visible);
      this.ground.set(this.depth);
    } else {
      this.visible.set(this.background);
      this.depth.set(this.ground);
    }
    this.shadowMask.fill(0);
    for (const mesh of this.dynamic) {
      if (mesh.castShadow) this.mesh(mesh, model.multiplyMatrices(shadow, mesh.matrixWorld), true);
    }
    for (const mesh of this.instances) {
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, instance);
        if (mesh.instanceColor) mesh.getColorAt(i, tint);
        this.mesh(mesh, model.multiplyMatrices(mesh.matrixWorld, instance), false, mesh.instanceColor ? tint : white);
      }
    }
    for (const mesh of this.dynamic) this.mesh(mesh, mesh.matrixWorld);
    for (const motes of this.motes) {
      const attr = motes.geometry.getAttribute('position');
      for (let i = 0; i < attr.count; i++) {
        pos.fromBufferAttribute(attr, i).applyMatrix4(motes.matrixWorld).project(camera);
        if (Math.abs(pos.x) > .99 || Math.abs(pos.y) > .99 || pos.z > 1) continue;
        const start = Math.round((1 - pos.y) * .5 * this.height) * this.width + Math.round((pos.x + 1) * .5 * this.width);
        for (let x = 0; x < 3; x++) for (let y = 0; y < 3; y++) this.visible[start + y * this.width + x] = 0xffc9fffc;
      }
    }
    this.ctx.putImageData(this.frame, 0, 0);
  }

  dispose() { this.domElement.width = 1; }
}