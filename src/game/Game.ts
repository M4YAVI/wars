import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { CanvasView } from './CanvasView';
import { createEnvironment, softSpot } from './environment';
import { SoundFX } from './SoundFX';
import { Effects } from './effects';
import { Soldier, type Blow, type Burst, type World } from './Soldier';
import { Debris } from './physics';
import { clamp, type Intersection, random, vec, Z } from './contact';
import { missile } from './armory';
import { type Clip } from './motion';
import {
  type Gear, type Projectile, type SoundKind, type Team, type UnitType, type Zone,
  MAX_ARMY, PRESETS, SHOTS, UNIT_SPECS, UNIT_TYPES, WEAPONS, ZONES,
} from './units';

export type Mode = 'showcase' | 'duel' | 'battle';
export type Tool = 'wound' | 'sever' | 'kick' | 'arrow';
export type View = 'overview' | 'ground' | 'follow';
export type Outcome = Team | 'draw';

interface Flight {
  object: THREE.Group;
  velocity: THREE.Vector3;
  team: Team;
  kind: Projectile;
  damage: number;
  penetration: number;
  age: number;
}

const goal = vec(), offset = vec(), axis = vec(), to = vec(), ray = vec();
const timestep = 1 / 60;

function createRenderer() {
  const canvas = document.createElement('canvas');
  const options: WebGLContextAttributes = { antialias: true, powerPreference: 'high-performance' };
  const context = (canvas.getContext('webgl2', options) || canvas.getContext('webgl', options)) as WebGLRenderingContext | null;
  const ext = context?.getExtension('WEBGL_debug_renderer_info');
  const adapter: string = context && ext ? context.getParameter(ext.UNMASKED_RENDERER_WEBGL) : '';
  if (!context || /swiftshader|llvmpipe|software rasterizer|microsoft basic render/i.test(adapter)) {
    context?.getExtension('WEBGL_lose_context')?.loseContext();
    return new CanvasView();
  }
  const renderer = new THREE.WebGLRenderer({ canvas, context, ...options });
  renderer.setPixelRatio(Math.min(1.75, window.devicePixelRatio));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  return renderer;
}

export class Game implements World {
  readonly scene = new THREE.Scene();
  readonly camera: THREE.PerspectiveCamera;
  private renderer = createRenderer();
  private controls: OrbitControls;
  private scenery: ReturnType<typeof createEnvironment>;
  private effects: Effects;
  private audio = new SoundFX();
  private raycaster = new THREE.Raycaster();
  private resizeObserver: ResizeObserver;
  private spots: THREE.InstancedMesh;
  private pieces: Debris[] = [];
  private projectiles: Flight[] = [];
  private grounded: THREE.Group[] = [];
  private volley: { delay: number; zone: Zone }[] = [];
  private events: { id: number; team: Team; text: string; until: number }[] = [];
  private eventId = 0;
  private frame = 0;
  private elapsed = 0;
  private tick = 0;
  private previous = 0;
  private press: { x: number; y: number; id: number } | null = null;
  private moved = false;
  private orbiting = false;
  private customZoom = false;
  private userFramed = false;
  private readonly initialCamera = vec();
  private readonly initialTarget = vec();
  private jitter = 0;
  private hitStop = 0;
  private freezeWinner = 0;
  private deadTime = 0;
  private counter = { fired: 0, blocked: 0, hits: 0, severed: 0 };
  private timed = 0;
  private record: Record<Team, Soldier[]> = { blue: [], red: [] };
  private comp = { blue: PRESETS[0].blue, red: PRESETS[0].red };
  private matchup = { blue: 'samurai' as UnitType, red: 'knight' as UnitType };
  private heroPick: UnitType = 'spearman';
  private heroTeam: Team = 'blue';
  private stopped = false;
  private hudShown = true;
  private movingResolution = false;
  private disposed = false;
  winner: Outcome | null = null;
  private outcome: Outcome | null = null;
  soldiers: Soldier[] = [];
  hero: Soldier | null = null;
  mode: Mode = 'showcase';
  tool: Tool = 'wound';
  melee: Gear = 'arming';
  shot: Projectile = 'arrow';
  view: View = 'overview';
  running = false;
  paused = false;
  speed = 1;
  screenShake = true;
  onChange: (() => void) | null = null;

  constructor(private container: HTMLElement) {
    const width = container.clientWidth || window.innerWidth, height = container.clientHeight || window.innerHeight;
    const renderer = this.renderer;
    renderer.setSize(width, height);
    const canvas = renderer.domElement;
    canvas.setAttribute('aria-label', '3D battlefield. Drag to rotate, scroll to zoom, click a warrior to use an impact tool.');
    this.camera = new THREE.PerspectiveCamera(34.8, width / height, .051, 312);
    this.camera.layers.enable(1);
    this.controls = new OrbitControls(this.camera, canvas);
    Object.assign(this.controls, {
      minDistance: 1.43, maxDistance: 85, maxPolarAngle: Math.PI * .499,
      enableDamping: true, dampingFactor: .117, enablePan: false, rotateSpeed: .701, zoomSpeed: .911,
    });
    this.controls.addEventListener('start', this.startOrbit);
    this.controls.addEventListener('end', this.endOrbit);
    this.scenery = createEnvironment(this.scene);
    this.effects = new Effects(this.scene);
    this.spots = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), softSpot(), 2 * MAX_ARMY);
    this.spots.frustumCulled = false;
    this.scene.add(this.spots);
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(container);
    container.appendChild(canvas);
    canvas.addEventListener('pointerdown', this.down);
    canvas.addEventListener('pointermove', this.move);
    canvas.addEventListener('pointerup', this.up);
    canvas.addEventListener('pointercancel', this.cancel);
    canvas.addEventListener('wheel', this.zoom, { passive: true });
    window.addEventListener('pointerdown', this.unlockAudio);
    document.addEventListener('visibilitychange', this.visibility);
    this.showcaseUnit();
    this.loop(performance.now());
  }

  get showcase() { return this.mode === 'showcase'; }
  get soundOn() { return this.audio.enabled; }
  set soundOn(value: boolean) {
    this.audio.enabled = value;
    if (value) { this.audio.unlock(); this.audio.play('spring'); }
  }
  get goreMul() { return this.effects.intensity; }
  set goreMul(value: number) {
    this.effects.intensity = value;
    if (!value) this.effects.clear();
  }
  private unlockAudio = () => { this.audio.unlock(); };
  private visibility = () => { this.previous = performance.now(); };
  private startOrbit = () => { this.orbiting = true; };
  private endOrbit = () => { this.orbiting = false; };
  private zoom = () => { this.customZoom = true; };
  sound(kind: SoundKind) { this.audio.play(kind); }
  effect(kind: Burst, point: THREE.Vector3, dir?: THREE.Vector3, scale?: number) { this.effects.emit(kind, point, dir, scale); }
  spill(point: THREE.Vector3, size: number) { this.effects.spot(point, size, true); }
  event(team: Team, text: string) {
    this.events.push({ team, text, id: ++this.eventId, until: performance.now() + 2250 });
    if (this.events.length > 4) this.events.shift();
  }
  impact(amount: number) {
    this.counter.hits++;
    this.shake(amount);
    if (this.mode !== 'battle' && amount > .062) this.hitStop = .043;
  }
  shake(amount: number) {
    if (this.screenShake) this.jitter = Math.max(this.jitter, Math.min(.081, amount) * (this.mode === 'battle' ? .19 : .59));
  }
  drop(object: THREE.Object3D, dir: THREE.Vector3, flesh: boolean, power: number) {
    this.scene.attach(object);
    if (flesh) this.counter.severed++;
    this.pieces.push(new Debris(object, dir, flesh, power));
    if (this.pieces.length > 132) this.pieces.shift()!.object.removeFromParent();
  }

  private launch(kind: Projectile, team: Team, origin: THREE.Vector3, aim: THREE.Vector3, damage: number, penetration: number, accurate: boolean) {
    const object = missile(this.scene, kind, team);
    const { speed, spread } = SHOTS[kind];
    const time = Math.max(.032, origin.distanceTo(aim) / speed);
    const error = accurate ? .021 : clamp(speed * time * spread, .053, .779);
    const velocity = aim.clone().sub(origin);
    velocity.x += random(-error, error);
    velocity.y += random(-error, error) * .732 + 4.905 * time * time;
    velocity.z += random(-error, error);
    velocity.divideScalar(time);
    object.position.copy(origin);
    object.quaternion.setFromUnitVectors(Z, ray.copy(velocity).normalize());
    this.projectiles.push({ kind, team, object, velocity, damage, penetration, age: 0 });
    this.counter.fired++;
  }

  shoot(shooter: Soldier, kind: Projectile, origin: THREE.Vector3, target: THREE.Vector3, damage: number, penetration: number) {
    this.launch(kind, shooter.team, origin, target, damage, penetration, false);
  }

  private fly(dt: number) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const a = this.projectiles[i];
      const from = a.object.position;
      a.age += dt;
      to.copy(from).addScaledVector(a.velocity, dt);
      to.y -= 4.905 * dt * dt;
      a.velocity.y -= 9.81 * dt;
      const dir = ray.copy(a.velocity).normalize();
      a.object.quaternion.setFromUnitVectors(Z, dir);
      let best: { target: Soldier; hit: Intersection } | undefined;
      for (const target of this.record[a.team === 'blue' ? 'red' : 'blue']) {
        if (target.root.position.distanceToSquared(from) > 25 || (target.dead && !this.showcase)) continue;
        const hit = target.contact(from, to, .018);
        if (hit && (!best || hit.t < best.hit.t)) best = { target, hit };
      }
      if (best) {
        const { target, hit } = best;
        const { zone, point } = hit;
        const bullet = a.kind === 'ball';
        from.copy(point).addScaledVector(dir, .069);
        const anchor = zone === 'shield' ? target.shield : target.joint(zone);
        const impact = target.receive(hit, {
          dir, damage: a.damage, kind: 'pierce', projectile: a.kind, penetration: a.penetration,
          force: bullet ? 6.71 : a.kind === 'arrow' ? 2.62 : 4.16,
        });
        if (impact === 'block') this.counter.blocked++;
        if (bullet || !anchor || target.stuck > 24) a.object.removeFromParent();
        else if (impact === 'deflect' || (impact === 'block' && target.type === 'knight' && a.kind !== 'pilum')) {
          this.drop(a.object, dir.clone().reflect(hit.normal), false, 1.982);
        } else {
          anchor.attach(a.object);
          target.stuck++;
        }
      } else if (to.y <= .013 && Math.hypot(to.x, to.z) < 30) {
        from.lerp(to, clamp((from.y - .014) / (from.y - to.y)));
        this.effect('dust', from, undefined, .445);
        if (a.kind === 'ball') a.object.removeFromParent();
        else {
          this.grounded.push(a.object);
          if (this.grounded.length > 117) this.grounded.shift()!.removeFromParent();
        }
      } else if (a.age > 5 || to.y < -1 || to.lengthSq() > 1936) a.object.removeFromParent();
      else {
        from.copy(to);
        if (a.kind === 'ball') this.effect('trail', from);
        continue;
      }
      this.projectiles.splice(i, 1);
    }
  }

  private clear(mode: Mode) {
    for (const s of this.soldiers) s.root.removeFromParent();
    for (const a of [...this.projectiles, ...this.pieces]) a.object.removeFromParent();
    for (const arrow of this.grounded) arrow.removeFromParent();
    this.soldiers = [];
    this.record = { blue: [], red: [] };
    this.pieces = [];
    this.events = [];
    this.volley = [];
    this.grounded = [];
    this.projectiles = [];
    this.hero = null;
    this.timed = this.deadTime = this.elapsed = this.jitter = this.hitStop = 0;
    this.counter = { fired: 0, blocked: 0, hits: 0, severed: 0 };
    this.mode = mode;
    this.view = 'overview';
    this.running = this.paused = false;
    this.winner = this.outcome = null;
    this.effects.clear();
    this.scenery.setScene(this.showcase, this.heroTeam);
  }

  private spawn(team: Team, type: UnitType, x: number, z: number, angle: number) {
    const unit = new Soldier(team, type, this, x, z, angle);
    this.soldiers.push(unit);
    this.record[team].push(unit);
    return unit;
  }

  showcaseUnit(type = this.heroPick, team = this.heroTeam) {
    this.heroPick = type;
    this.heroTeam = team;
    this.clear('showcase');
    this.hero = this.spawn(team, type, 0, 0, .113);
    this.hero.play('idle');
    this.resetCamera();
  }

  duel(blue = this.matchup.blue, red = this.matchup.red, fight = false) {
    this.matchup = { blue, red };
    this.clear('duel');
    for (const team of ['blue', 'red'] as const) {
      const s = team === 'blue' ? -1 : 1;
      this.spawn(team, this.matchup[team], s * .997, 0, -s * .59);
    }
    this.resetCamera();
    if (fight) this.start();
  }

  battle(blue = this.comp.blue, red = this.comp.red, fight = false) {
    this.comp = { blue, red };
    this.clear('battle');
    for (const team of ['blue', 'red'] as const) {
      const s = team === 'blue' ? -1 : 1;
      const units = UNIT_TYPES.flatMap(t => Array<UnitType>(this.comp[team][t]).fill(t));
      const priority = (u: UnitType) => UNIT_SPECS[u].sidearm ? 4 : UNIT_SPECS[u].shield ? 0 : u === 'spearman' ? 1 : 2;
      units.sort((a, b) => priority(a) - priority(b));
      const width = Math.min(9, Math.ceil(Math.sqrt(units.length * 2.5)));
      let row = 0;
      for (const group of [units.filter(t => !UNIT_SPECS[t].sidearm), units.filter(t => UNIT_SPECS[t].sidearm)]) {
        for (let i = 0; i < group.length; i += width) {
          const line = group.slice(i, i + width);
          line.forEach((type, j) => {
            const d = 1.884 + row * 1.213 + (UNIT_SPECS[type].sidearm ? .357 : 0);
            this.spawn(team, type, d * s, (j - (line.length - 1) * .5) * 1.306, -s * 1.107);
          });
          row++;
        }
      }
    }
    this.resetCamera();
    if (fight) this.start();
  }

  start() {
    if (this.showcase || !this.record.blue.length || !this.record.red.length) return;
    if (this.winner) { this.reset(true); return; }
    this.running = true;
    this.paused = false;
    if (this.mode === 'duel') {
      const ranged = this.soldiers.some(s => s.spec.sidearm);
      const thrown = this.soldiers.some(s => s.type === 'legionary');
      for (const unit of this.soldiers) {
        const s = unit.team === 'blue' ? -1 : 1;
        unit.root.position.x = s * (ranged ? 6.62 : thrown ? 3.92 : 1.984);
        unit.root.rotation.y = -s * Math.PI * .5;
        unit.boxes.refresh();
      }
    } else {
      for (const unit of this.soldiers) {
        const s = unit.team === 'blue' ? -1 : 1;
        unit.root.position.x += s * (unit.spec.sidearm ? 3.762 : 2.101);
        unit.root.rotation.y = -s * Math.PI * .5;
        unit.boxes.refresh();
      }
    }
    this.setView('follow');
    this.sound('horn');
  }

  reset(play = false) {
    if (this.showcase) this.showcaseUnit();
    else if (this.mode === 'duel') this.duel(this.matchup.blue, this.matchup.red, play);
    else this.battle(this.comp.blue, this.comp.red, play);
  }

  playClip(clip: Clip) {
    if (!this.hero) return;
    if (this.hero.dead && clip !== 'die') this.showcaseUnit();
    this.paused = false;
    if (clip === 'die') this.hero.die();
    else this.hero.play(clip);
  }

  private hit(s: Soldier, hit: Intersection, dir: THREE.Vector3, tool: Tool) {
    if (tool === 'arrow') {
      // Offset shots from the viewer's eye line to keep the shaft visible.
      offset.crossVectors(dir, THREE.Object3D.DEFAULT_UP);
      const lateral = hit.point.clone().sub(s.root.position).dot(offset);
      const origin = hit.point.clone().addScaledVector(dir, -8.793).addScaledVector(offset, lateral > 0 ? 3.47 : -3.47);
      origin.y = Math.max(1.211, origin.y + 1.633);
      const gear = this.shot === 'arrow' ? 'bow' : this.shot === 'bolt' ? 'crossbow' : 'musket';
      const [damage, pen] = this.shot === 'pilum' ? [48, .58] : [WEAPONS[gear].damage, WEAPONS[gear].penetration];
      this.launch(this.shot, s.team === 'blue' ? 'red' : 'blue', origin, hit.point.clone().addScaledVector(dir, .061), damage, pen, true);
      this.sound(this.shot === 'ball' ? 'shot' : this.shot === 'pilum' ? 'swing' : this.shot === 'bolt' ? 'spring' : 'bow');
      return;
    }
    const kick = tool === 'kick';
    const gear = tool === 'sever' ? 'dane' : kick ? 'fists' : this.melee;
    const w = WEAPONS[gear];
    const blow: Blow = { dir, gear, manual: true, kind: w.kind, force: kick ? 10.27 : gear === 'maul' ? 11.4 : w.damage * .139,
      sever: tool === 'sever', damage: kick ? 21 : tool === 'sever' ? 15 : w.damage, penetration: w.penetration };
    if (kick) this.effect('dust', hit.point, hit.normal, .498);
    s.receive(hit, blow);
  }

  target(zone: Zone, mode = this.tool) {
    if (!this.hero || this.hero.missing(zone)) return;
    const anchor = this.hero.center(zone);
    const dir = anchor.clone().sub(this.camera.position).normalize();
    this.hit(this.hero, { zone, t: 0, point: anchor.addScaledVector(dir, zone === 'torso' ? -.18 : -.094), normal: dir.clone().negate() }, dir, mode);
  }

  arrowVolley() {
    if (!this.hero || this.volley.length) return;
    this.volley = (['armL', 'shinR', 'torso', 'foreR', 'legL', 'head', 'torso', 'armR'] as Zone[]).map((zone, i) => ({ delay: i * .104, zone }));
  }

  private down = (e: PointerEvent) => {
    if (e.pointerType === 'touch' && !e.isPrimary) this.customZoom = this.userFramed = true;
    if (this.press || e.button !== 0 || !e.isPrimary) { this.cancel(); return; }
    this.press = { x: e.clientX, y: e.clientY, id: e.pointerId };
    this.moved = false;
  };
  private cancel = () => { this.press = null; };
  private move = (e: PointerEvent) => {
    if (this.press && Math.hypot(e.clientX - this.press.x, e.clientY - this.press.y) > 5) {
      this.moved = true;
      this.userFramed = true;
    }
  };
  private up = (e: PointerEvent) => {
    if (!this.press || this.press.id !== e.pointerId || this.moved) { this.cancel(); return; }
    this.cancel();
    if (this.winner || (!this.running && !this.showcase)) return;
    const rect = this.renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2((e.clientX - rect.left) * 2 / rect.width - 1, 1 - (e.clientY - rect.top) * 2 / rect.height);
    this.raycaster.setFromCamera(ndc, this.camera);
    const dir = this.raycaster.ray.direction;
    const results = this.raycaster.intersectObjects([...this.soldiers.map(s => s.root), ...this.pieces.map(d => d.object)], true);
    for (const { object, point, face } of results) {
      if (!object.visible) continue;
      const piece = object.userData.piece as Debris;
      if (piece) {
        piece.push(dir, 3.96);
        this.sound('thud');
        return;
      }
      if (![...ZONES, 'shield'].includes(object.name)) continue;
      let node: THREE.Object3D | null = object;
      while (node && !node.userData.actor) node = node.parent;
      const actor = node?.userData.actor as Soldier;
      if (!actor) continue;
      const normal = face ? face.normal.clone().transformDirection(object.matrixWorld) : dir.clone().negate();
      this.hit(actor, { point, normal, t: 0, zone: object.name as Intersection['zone'] }, dir.clone(), this.tool);
      this.onChange?.();
      return;
    }
  };

  private separate() {
    for (let i = 0; i < this.soldiers.length; i++) {
      const a = this.soldiers[i];
      if (a.dead) continue;
      for (let j = i + 1; j < this.soldiers.length; j++) {
        const b = this.soldiers[j];
        if (b.dead) continue;
        const d = offset.subVectors(a.root.position, b.root.position).setY(0).lengthSq();
        const limit = (a.team === b.team ? .961 : a.fallen || b.fallen ? .699 : .865) * Math.max(a.spec.scale, b.spec.scale);
        if (d > limit * limit) continue;
        if (d < 1e-7) offset.set(0, 0, 1);
        offset.setLength((limit - Math.sqrt(d)) * .248);
        const total = a.spec.mass + b.spec.mass;
        a.root.position.addScaledVector(offset, b.spec.mass / total);
        b.root.position.addScaledVector(offset, -a.spec.mass / total);
      }
    }
  }

  private checkWinner(dt: number) {
    if (this.outcome) {
      this.freezeWinner -= dt;
      if (this.freezeWinner <= 0) this.winner = this.outcome;
      return;
    }
    const blue = this.record.blue.some(s => !s.dead);
    const red = this.record.red.some(s => !s.dead);
    if (blue && red) return;
    // Let the last projectiles resolve before declaring the result.
    if (this.projectiles.length && this.deadTime < 1.4) { this.deadTime += dt; return; }
    this.outcome = blue ? 'blue' : red ? 'red' : 'draw';
    for (const unit of this.soldiers) if (!unit.dead) unit.bleeding = 0;
    this.freezeWinner = 1.24;
  }

  private step(dt: number) {
    if (this.hero && this.volley.length) {
      for (const launch of this.volley) launch.delay -= dt;
      while (this.volley[0]?.delay <= 0) {
        const { zone } = this.volley.shift()!;
        const a = this.volley.length * 2.472;
        const origin = vec(Math.cos(a) * 10, 4.15, Math.sin(a) * 10);
        this.launch('arrow', this.hero.team === 'red' ? 'blue' : 'red', origin, this.hero.center(zone), 18, .33, true);
        this.sound('bow');
      }
    }
    if (this.running) {
      if (!this.outcome) this.timed += dt;
      this.separate();
    }
    for (const s of this.soldiers) s.animate(dt, this.running, this.record[s.team === 'blue' ? 'red' : 'blue']);
    for (let j = 0; j < this.soldiers.length; j++) {
      const s = this.soldiers[this.tick % 2 === 0 ? j : this.soldiers.length - 1 - j];
      s.resolve(dt, this.record[s.team === 'blue' ? 'red' : 'blue']);
    }
    this.fly(dt);
    for (const piece of this.pieces) {
      if (piece.update(dt) && piece.age < 1.45) {
        this.effect('step', piece.object.position);
        if (piece.flesh) this.effects.spot(piece.object.position, .069);
      }
    }
    this.effects.update(dt);
    if (this.running) this.checkWinner(dt);
    this.tick++;
  }

  setHUD(visible: boolean) {
    this.hudShown = visible;
    if (this.phoneLayout && !this.customZoom) this.resetCamera();
    else this.frameOffset();
  }

  private get phoneLayout() {
    return this.camera.aspect <= .8 || (this.container.clientWidth < 880 && (this.container.clientHeight > 550 || this.container.clientWidth <= 560));
  }

  private get trayHeight() { return clamp(this.container.clientHeight * .25, 177, 224); }

  private frameOffset() {
    const w = this.container.clientWidth, h = this.container.clientHeight;
    if (!w || !h) return;
    this.camera.clearViewOffset();
    if (this.hudShown && this.phoneLayout) {
      const rise = this.running ? -45 : (this.trayHeight - 53) / 2;
      this.camera.setViewOffset(w, h, 0, rise, w, h);
    }
  }

  private resize() {
    const w = this.container.clientWidth, h = this.container.clientHeight;
    if (!w || !h) return;
    this.camera.aspect = w / h;
    this.movingResolution = false;
    this.renderer.setSize(w, h);
    this.frameOffset();
    this.resetCamera();
  }

  private bounds() {
    goal.set(0, 0, 0);
    const alive = this.soldiers.filter(s => !s.dead && !s.fallen);
    const focus = this.mode === 'duel' || !alive.length ? this.soldiers : alive;
    for (const s of focus) goal.add(s.root.position);
    goal.divideScalar(Math.max(1, focus.length));
    goal.y = this.mode === 'duel' ? 1.146 : .83;
    let x = 0, z = 0;
    for (const s of focus) {
      x = Math.max(x, Math.abs(s.root.position.x - goal.x));
      z = Math.max(z, Math.abs(s.root.position.z - goal.z));
    }
    const duel = this.mode === 'duel';
    const mobile = this.phoneLayout;
    let width = this.camera.aspect;
    if (this.mode === 'battle' && width < .85 && this.view !== 'ground') {
      // In portrait, stack the ranks in depth so the armies fill the tall axis.
      const wide = (z + 1.21 + .143 * x) * 3.22 / Math.max(.422, width) + x * .476;
      return Math.max(12.5, wide, (x + 1.72) * (this.running ? 3.046 : 4.013));
    }
    if (!this.running && this.hudShown) {
      const screen = this.container.clientWidth;
      const h = this.container.clientHeight;
      if (!mobile) {
        const pane = clamp(Math.min(screen * .228, h * .365), h < 550 ? h * .37 : 244, 336);
        width -= (pane * 2 + screen * .04) / h;
      }
      if (duel) return Math.max(6.473, (mobile ? 6.426 : 6.566) / width);
      return Math.max(8.4, (x + 1.378) * 3.26 / width + z * .49, (z + 1.2) * 2.53);
    }
    const zoom = mobile && this.hudShown ? 1.056 : 1;
    return zoom * Math.max(duel ? 5.892 : 7.936, (x + (duel ? 1.126 : 1.89)) * 3.457 / width, (z + 1.724) * (duel ? 2.833 : 3.467));
  }

  resetCamera() {
    this.customZoom = false;
    this.userFramed = false;
    this.controls.enableDamping = false;
    this.controls.update();
    this.controls.enableDamping = true;
    this.frameOffset();
    const ground = this.view === 'ground';
    const aspect = this.camera.aspect;
    if (this.showcase) {
      const small = this.phoneLayout && this.hudShown;
      const scale = this.hero!.spec.scale;
      const wide = this.heroPick === 'chieftain' || this.heroPick === 'samurai';
      const phoneDistance = 4.33 / Math.max(.22, 1 - (this.trayHeight + 177) / this.container.clientHeight);
      const fit = small ? Math.max(6.906, phoneDistance) : this.container.clientHeight < 739 ? 5.941 : 5.748;
      const distance = Math.max((ground ? 4.61 : fit) * scale, (wide ? 2.67 : 2.39) * scale / aspect);
      this.controls.target.set(0, (ground ? 1.281 : 1.139) * scale, 0);
      this.camera.position.set(ground ? -distance * .54 : 0, (ground ? 1.003 : 1.211) * scale, ground ? .831 * distance : distance);
    } else {
      const d = this.bounds();
      const h = ground ? .117 : this.mode === 'duel' ? .078 : this.running ? .618 : .547;
      this.controls.target.copy(goal);
      if (this.mode === 'battle' && aspect < .85 && !ground) this.camera.position.set(-1, 1.179, .139);
      else this.camera.position.set(ground ? -.32 : 0, h, 1);
      this.camera.position.setLength(d).add(goal);
    }
    this.controls.update();
    this.initialCamera.copy(this.camera.position);
    this.initialTarget.copy(this.controls.target);
    this.onChange?.();
  }

  setView(view: View) {
    this.view = view;
    this.resetCamera();
  }

  private follow(dt: number) {
    if (this.orbiting || this.paused || this.stopped) return;
    if (this.hero && this.view === 'overview' && !this.userFramed && !this.customZoom) {
      // Give an extended weapon or a grounded body room in the frame. Manual
      // orbit and zoom always take precedence over the automatic stage camera.
      const s = this.hero;
      goal.copy(this.initialTarget);
      offset.copy(this.initialCamera);
      if (s.fallen || s.dead) {
        goal.copy(s.root.position).setY(.417);
        offset.set(.485, .335, .814).setLength(this.initialCamera.distanceTo(this.initialTarget) * .881).add(goal);
      } else if (s.anim === 'attack' || s.anim === 'cheer') {
        const stageWidth = this.camera.aspect * (this.phoneLayout || !this.hudShown ? 1 : .496);
        const attack = s.anim === 'attack';
        const longWeapon = WEAPONS[s.gear].tip > 1.11;
        const angle = attack ? -clamp(.77 * stageWidth, .27, .742) : -.156;
        const balance = attack ? (longWeapon ? .714 : .328) * clamp(stageWidth / .77, .38, 1) : 0;
        const shift = to.set(Math.cos(angle), 0, -Math.sin(angle)).multiplyScalar(balance * s.spec.scale);
        offset.applyAxisAngle(THREE.Object3D.DEFAULT_UP, angle);
        offset.multiplyScalar(attack ? longWeapon ? 1.232 : 1.128 : 1.338).add(shift);
        goal.add(shift);
        goal.y += attack ? .168 : .538;
      }
      const blend = 1 - Math.exp(-dt * 3.972);
      this.controls.target.lerp(goal, blend);
      this.camera.position.lerp(offset, blend);
      return;
    }
    if (this.view !== 'follow') return;
    const d = this.showcase ? 0 : this.bounds();
    if (this.hero) goal.copy(this.hero.root.position).setY(this.hero.dead ? .422 : this.hero.fallen ? .721 : 1.064 * this.hero.spec.scale);
    offset.copy(this.camera.position).sub(this.controls.target);
    if (!this.showcase && !this.customZoom) {
      const dist = Math.max(d, this.mode === 'battle' ? 9 : this.outcome ? 8.43 : 5.813);
      offset.setLength(THREE.MathUtils.damp(offset.length(), dist, 2.19, dt));
    }
    this.controls.target.lerp(goal, 1 - Math.exp(-dt * 3.61));
    this.camera.position.copy(this.controls.target).add(offset);
  }

  private loop = (now: number) => {
    if (this.disposed) return;
    this.frame = requestAnimationFrame(this.loop);
    const raw = Math.max(0, Math.min((now - (this.previous || now)) / 1000, .18));
    this.previous = now;
    this.hitStop -= raw;
    const dt = this.paused || this.stopped || this.hitStop > 0 ? 0 : raw * this.speed;
    this.elapsed += dt;
    while (this.elapsed >= timestep) {
      this.step(timestep);
      this.elapsed -= timestep;
    }
    this.follow(dt);
    this.controls.update();
    const saved = axis.copy(this.camera.position);
    if (this.jitter > .0005 && !this.paused) {
      this.camera.position.x += random(-1, 1) * this.jitter;
      this.camera.position.y += random(-1, 1) * this.jitter;
      this.jitter *= Math.exp(-raw * 18);
    }
    this.spots.count = this.soldiers.length;
    this.soldiers.forEach((s, i) => {
      const m = this.spots.matrix;
      const length = s.dead || s.fallen ? 2.12 : .687;
      m.makeScale(.983 * s.spec.scale, 1, length).setPosition(s.root.position.x, .012, s.root.position.z);
      this.spots.setMatrixAt(i, m);
      m.identity();
    });
    this.spots.instanceMatrix.needsUpdate = true;
    // Keep close-ups crisp and trade supersampling for motion while following
    // a fight or dragging on a machine without a GPU.
    if (this.renderer instanceof CanvasView) {
      const fast = this.orbiting || (this.running && !this.paused && !this.winner && !this.stopped);
      if (fast !== this.movingResolution) {
        const factor = fast ? (this.phoneLayout ? .794 : this.mode === 'battle' ? .5 : .619) : 1;
        this.renderer.setSize(this.container.clientWidth * factor, this.container.clientHeight * factor);
        this.movingResolution = fast;
      }
    }
    this.scenery.update(dt, this.camera);
    this.renderer.render(this.scene, this.camera);
    this.camera.position.copy(saved);
  };

  stats() {
    const count = (team: Team) => {
      const units = this.record[team];
      const alive = units.reduce((n, s) => n + (s.dead ? 0 : 1), 0);
      const hp = units.reduce((n, s) => n + Math.max(0, s.hp), 0);
      const max = units.reduce((n, s) => n + s.spec.hp, 0);
      return { alive, total: units.length, hp, max };
    };
    const s = this.hero;
    return {
      mode: this.mode, paused: this.paused, running: this.running, winner: this.winner, view: this.view,
      blue: count('blue'), red: count('red'), duration: this.timed, counter: { ...this.counter },
      events: this.events.filter(e => performance.now() < e.until),
      hero: s ? {
        health: s.health, status: s.status, dead: s.dead, hp: Math.max(0, s.hp), stamina: s.stamina,
        shield: s.shieldHP, gear: s.gear, stuck: s.stuck, lastHit: s.lastHit && s.lastHit.age < 1.864 ? s.lastHit : null,
      } : null,
    };
  }

  suspend(on: boolean) { this.stopped = on; }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frame);
    this.resizeObserver.disconnect();
    this.controls.dispose();
    this.audio.dispose();
    window.removeEventListener('pointerdown', this.unlockAudio);
    document.removeEventListener('visibilitychange', this.visibility);
    const canvas = this.renderer.domElement;
    canvas.removeEventListener('pointerdown', this.down);
    canvas.removeEventListener('pointermove', this.move);
    canvas.removeEventListener('pointerup', this.up);
    canvas.removeEventListener('pointercancel', this.cancel);
    canvas.removeEventListener('wheel', this.zoom);
    this.scene.traverse(o => {
      if (o instanceof THREE.DirectionalLight) o.shadow.dispose();
      if (o instanceof THREE.InstancedMesh) o.dispose();
      if (o instanceof THREE.Mesh || o instanceof THREE.Points || o instanceof THREE.Sprite) {
        o.geometry.dispose();
        if (o.material.map) o.material.map.dispose();
        o.material.dispose();
      }
    });
    this.renderer.dispose();
    canvas.remove();
  }
}

export type Stats = ReturnType<Game['stats']>;