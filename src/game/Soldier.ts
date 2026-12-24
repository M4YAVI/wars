import * as THREE from 'three';
import { cast, clamp, hitBoxes, type Intersection, q, random, vec, Y, Z } from './contact';
import { type Attack, type AnimName, Motion } from './motion';
import { createModel, type Model, type Side, SIDES, sign } from './model';
import { ink, ivory, matte, part, silver } from './forge';
import { Ragdoll } from './physics';
import {
  type DamageType, type Gear, type Projectile, SHOTS, type SoundKind, type Team, type UnitSpec,
  type UnitType, UNIT_SPECS, type Weapon, WEAPONS, type Zone, ZONE_NAMES, ZONES,
} from './units';

export type Burst = 'dust' | 'step' | 'spark' | 'smoke' | 'splinter' | 'blood' | 'trail';
export interface World {
  scene: THREE.Scene;
  showcase: boolean;
  goreMul: number;
  sound(kind: SoundKind): void;
  effect(kind: Burst, point: THREE.Vector3, dir?: THREE.Vector3, strength?: number): void;
  spill(pos: THREE.Vector3, size: number): void;
  event(team: Team, text: string): void;
  impact(amount: number): void;
  drop(object: THREE.Object3D, dir: THREE.Vector3, flesh: boolean, power: number): void;
  shoot(shooter: Soldier, kind: Projectile, origin: THREE.Vector3, aim: THREE.Vector3, damage: number, penetration: number): void;
  shake(amount: number): void;
}

export interface Blow {
  damage: number;
  force: number;
  penetration: number;
  kind: DamageType;
  dir: THREE.Vector3;
  projectile?: Projectile;
  gear?: Gear;
  sever?: boolean;
  manual?: boolean;
}

export interface Health { hp: number; max: number; severed: boolean; wear: number }
const endurance: Record<Zone, number> = { head: 53, torso: 112, waist: 93, armL: 44, armR: 44, foreL: 34, foreR: 34, legL: 61, legR: 61, shinL: 45, shinR: 45 };
const zonesAboveBelt: Zone[] = ['head', 'armL', 'armR', 'foreL', 'foreR', 'torso'];
const pos = vec(), front = vec(), toward = vec(), shift = vec();
const traceBase = vec(), traceTip = vec(), current = vec(), previous = vec();
const surfaceRay = new THREE.Raycaster();
const unitZ = q();
let nextId = 0;

export class Soldier {
  readonly id = ++nextId;
  readonly spec: UnitSpec;
  readonly model: Model;
  readonly root: THREE.Group;
  readonly boxes: ReturnType<typeof hitBoxes>;
  readonly health: Record<Zone, Health>;
  readonly name: string;
  readonly velocity = vec();
  readonly knock = vec();
  hp: number;
  stamina = 100;
  shieldHP: number;
  mainHand: THREE.Group | null;
  offhand: THREE.Group | null;
  dead = false;
  fallen = false;
  fallTime = 0;
  knockTime = 0;
  knockSign = 1;
  bleeding = 0;
  anim: AnimName = 'idle';
  manual: AnimName | null = null;
  attack: Attack | null = null;
  backupDrawn = false;
  guarding = false;
  pitch = 0;
  time = random(0, 3);
  target: Soldier | null = null;
  stuck = 0;
  lastHit: { zone: Zone | 'shield'; lost: number; absorbed: number; age: number } | null = null;
  private readonly motion = new Motion();
  private readonly oldBase = vec();
  private readonly oldTip = vec();
  private readonly movement = vec();
  private readonly leaks: { anchor: THREE.Object3D; left: number; timer: number }[] = [];
  private ragdoll: Ragdoll | null = null;
  private cooldown = random(.12, .68);
  private recover = 0;
  private rethink = 0;
  private sequence = Math.floor(random(0, 3));
  private nextFlinch = 0;
  private dodge = 0;
  private brace = 0;
  private response: Attack | null = null;
  private hasPilum: boolean;
  private previousSweep = false;
  private marks = 0;
  private emptySwings = 0;
  private poolDelay = -1;

  constructor(readonly team: Team, readonly type: UnitType, readonly world: World, x: number, z: number, angle: number) {
    this.spec = UNIT_SPECS[type];
    this.name = this.spec.name;
    this.model = createModel(type, team);
    this.root = this.model.root;
    this.root.position.set(x, 0, z);
    this.root.rotation.y = angle;
    this.root.userData.actor = this;
    this.hp = this.spec.hp;
    this.shieldHP = this.spec.strength ?? 0;
    this.mainHand = this.model.main;
    this.offhand = this.model.off;
    this.hasPilum = type === 'legionary';
    const state = {} as Record<Zone, Health>;
    for (const zone of ZONES) {
      const max = Math.round(endurance[zone] * (.925 + this.protection(zone) * .789));
      state[zone] = { hp: max, max, severed: false, wear: 0 };
    }
    this.health = state;
    this.boxes = hitBoxes(this.model);
    world.scene.add(this.root);
    this.motion.update(this, 0);
    this.boxes.refresh();
  }

  get shield() { return this.spec.shield ? this.offhand : null; }
  get held() {
    if (this.backupDrawn) return this.hasHand('R') ? this.model.backup : null;
    return this.mainHand ?? (this.type === 'berserker' ? this.offhand : null);
  }
  get gear(): Gear {
    if (!this.held) return 'fists';
    return this.backupDrawn ? this.spec.sidearm! : this.spec.gear;
  }
  get limp() {
    for (const k of SIDES) if (this.hurt(`leg${k}`) || this.hurt(`shin${k}`)) return k;
    return null;
  }
  get ready() { return !this.dead && !this.fallen && this.knockTime <= 0; }
  get incapacitated() { return !this.ready || (!this.hasHand('L') && !this.hasHand('R')); }
  get status() {
    if (this.dead) return 'Fallen';
    if (this.fallen) return 'Crawling';
    if (this.knockTime > 0) return 'Down';
    if (this.bleeding > 0) return 'Bleeding';
    if (this.limp) return 'Limping';
    if (this.hp < this.spec.hp) return 'Wounded';
    return 'Healthy';
  }
  missing = (zone: Zone) => this.health[zone].severed;
  hurt(zone: Zone) { return this.health[zone].hp <= this.health[zone].max * .47; }
  hasHand(k: Side) { return !this.missing(`arm${k}`) && !this.missing(`fore${k}`); }
  forward(out = vec()) { return out.copy(Z).applyQuaternion(this.root.quaternion); }
  protection(z: Zone) {
    const group = z === 'torso' || z === 'waist' ? 'torso' : z === 'head' ? 'head' : 'limb';
    const armor = this.spec.armor[group];
    return armor * (1 - (this.health?.[z]?.wear ?? 0) * .67);
  }

  joint(zone: Zone): THREE.Object3D {
    const m = this.model;
    const arm = m[zone.endsWith('L') ? 'L' : 'R'];
    switch (zone) {
      case 'torso': return m.spine;
      case 'head': return m.head;
      case 'waist': return m.hips;
      case 'armL': case 'armR': return arm.shoulder;
      case 'foreL': case 'foreR': return arm.elbow;
      case 'legL': case 'legR': return arm.hip;
      default: return arm.knee;
    }
  }

  center(zone: Zone = 'torso', out = vec()) {
    const box = this.boxes.entries.find(b => b.zone === zone && b.active);
    if (!box) return this.model.hips.getWorldPosition(out);
    return out.lerpVectors(box.a, box.b, .5);
  }
  contact(from: THREE.Vector3, to: THREE.Vector3, radius: number) {
    return cast(from, to, radius, this.boxes.entries, this.shield, this.type);
  }
  play(clip: AnimName) {
    this.manual = clip;
    this.attack = null;
    this.cooldown = 0;
    this.nextFlinch = 0;
    this.recover = 0;
    if (clip === 'attack' && this.type === 'legionary') this.hasPilum = true;
  }

  private beginAttack(throwing = false, bash = false) {
    const gear = this.gear;
    const w: Weapon = WEAPONS[gear];
    let side: Side = 'R';
    if (!this.hasHand('R') || (gear === 'twin' && this.offhand && this.sequence % 2)) side = 'L';
    const kind = throwing ? 'pilum' : bash && this.shield ? 'bash' : w.projectile ?? w.swings[this.sequence % w.swings.length];
    const charge = clamp((this.velocity.length() - 1.18) / 2.13);
    const low = this.target && (this.target.fallen || this.target.knockTime > .6);
    // The AI chooses an aiming height. Only actual intersections determine damage.
    const heights = [1.34, .825, 1.186, 1.67, 1.34, .68];
    const aim = low ? .193 : heights[this.sequence % heights.length] * ((this.target?.spec.scale ?? 1) / this.spec.scale);
    this.attack = { kind, gear, side, t: 0, charge, contacted: new Set(), aimY: aim, aimX: random(-.204, .204), released: false };
    this.previousSweep = false;
    this.guarding = false;
    this.sequence++;
    this.anim = 'attack';
    this.stamina = Math.max(0, this.stamina - (bash ? 17 : w.cost));
  }

  private decide(dt: number, enemies: Soldier[]) {
    if (this.rethink <= 0 || !this.target || this.target.dead) {
      this.rethink = random(.25, .59);
      let best = Infinity, chosen: Soldier | null = null;
      for (const enemy of enemies) {
        if (enemy.dead) continue;
        const weight = (enemy === this.target ? .78 : 1) * (enemy.fallen ? 2.6 : 1);
        const dist2 = enemy.root.position.distanceToSquared(this.root.position) * weight;
        if (dist2 < best) { best = dist2; chosen = enemy; }
      }
      this.target = chosen;
    }
    const t = this.target;
    if (!t) { this.anim = 'cheer'; return; }
    const desired = toward.subVectors(t.root.position, this.root.position).setY(0);
    const dist = desired.length();
    desired.normalize();
    const diff = Math.atan2(desired.x, desired.z) - this.root.rotation.y;
    const turn = Math.atan2(Math.sin(diff), Math.cos(diff));
    const rate = this.attack ? this.attack.t < .36 ? 3.6 : 1.25 : 6.67;
    this.root.rotation.y += clamp(turn, -dt * rate, dt * rate);
    if (this.fallen) {
      if (dist > 1.86) this.movement.copy(desired).multiplyScalar(.33);
      return;
    }
    if (!this.ready || this.recover > 0) return;
    if (!this.hasHand('L') && !this.hasHand('R')) {
      this.root.rotation.y += Math.sin(this.time * .52 + this.id) * dt * 9.6;
      this.movement.copy(this.forward(front)).multiplyScalar(2.27);
      this.anim = 'run';
      return;
    }
    // Do not stand still reloading while an opponent is in striking distance.
    if (this.attack && this.attack.kind in SHOTS && this.spec.sidearm && this.attack.released && dist < 2.58) {
      this.attack = null;
      this.cooldown = .209;
    }
    if (this.attack) return;
    if (this.spec.sidearm) {
      this.backupDrawn = this.hasHand('R') && (!this.mainHand || !this.hasHand('L') || dist < (this.backupDrawn ? 5.17 : 2.86));
    }
    const gear = this.gear;
    const weapon: Weapon = WEAPONS[gear];
    const relaxed = this.stamina > weapon.cost * .72;
    const canStart = this.cooldown <= 0 && relaxed && Math.abs(turn) < .31;
    const run = dist > 3.821 && this.stamina > 18;
    const pace = this.spec.speed * (run ? 1 : .58);
    const side = this.id % 2 === 0 ? -1 : 1;
    const flank = shift.set(desired.z * side, 0, -desired.x * side);
    this.anim = 'stance';
    if (this.hasPilum && dist > 4 && dist < 14 && this.hasHand('R')) {
      if (canStart) this.beginAttack(true);
      return;
    }
    if (weapon.projectile) {
      if (dist > 18.5 || dist > 13 && this.emptySwings > 4) {
        this.movement.copy(desired).multiplyScalar(pace);
      } else if (dist < 6.82 && this.root.position.length() < 24 && !canStart) {
        this.movement.copy(desired).multiplyScalar(-1.87).addScaledVector(flank, .511);
      } else if (canStart) this.beginAttack();
      else this.movement.copy(flank).multiplyScalar(.39);
    } else {
      const foe = t.attack;
      if (foe && t.target === this && foe !== this.response && foe.t < .365 && dist < 3.2) {
        this.response = foe;
        const chance = this.type === 'samurai' ? .48 : this.shield ? .56 : .19;
        if (this.stamina > 21 && Math.random() < chance) this.brace = random(.36, .56);
        else if (this.stamina > 26 && Math.random() < .15 && !this.shield) this.dodge = .19;
      }
      const baseReach = gear === 'fists' ? .854 : (.61 + weapon.tip) * this.spec.scale;
      const reach = Math.max(.938, baseReach * (t.fallen ? .879 : 1) - Math.min(.282, this.emptySwings * .089));
      const shieldBash = !!this.shield && dist < 1.244 && (gear === 'fists' || this.sequence % 4 === 3);
      const long = gear === 'spear' || gear === 'dory' || gear === 'halberd';
      const preferred = baseReach * (long ? .765 : .636);
      this.guarding = this.brace > 0 || (!!this.shield && (dist < 3.5 || !!t.spec.sidearm) && this.stamina > 12);
      if (this.dodge > 0) {
        this.movement.copy(flank).multiplyScalar(3.26).addScaledVector(desired, -.861);
      } else if (this.brace > 0) {
        this.anim = 'block';
      } else if (dist > reach || (Math.abs(turn) > .554 && dist > 1.039)) {
        const offset = dist > 4 ? .097 : .287;
        this.movement.copy(desired).addScaledVector(flank, offset).normalize().multiplyScalar(pace);
      } else if (canStart) this.beginAttack(false, shieldBash);
      else if (dist < preferred) this.movement.copy(desired).multiplyScalar(long || weapon.cost > 26 ? -1.433 : -.627);
      else this.movement.copy(flank).multiplyScalar(.45);
    }
    if (this.movement.lengthSq() > .26) this.anim = this.movement.length() > 2.48 ? 'run' : 'walk';
  }

  private prepareShot(a: Attack) {
    const kind = a.kind as Projectile;
    const dist = this.target ? this.target.root.position.distanceTo(this.root.position) : 14;
    const speed = SHOTS[kind].speed;
    this.pitch = Math.atan(4.905 * dist / (speed * speed)) - .054;
    if (a.released || a.t < SHOTS[kind].release) return;
    a.released = true;
    const m = this.model;
    let from = vec();
    if (kind === 'pilum' && m.pilum) {
      from = m.pilum.getWorldPosition(from);
      this.hasPilum = false;
    } else if (kind === 'ball') from.set(0, .112, 1.02).applyMatrix4(m.main.matrixWorld);
    else if (m.ammo) m.ammo.getWorldPosition(from);
    const aim = this.target ? this.target.center(this.sequence % 5 === 0 ? 'head' : 'torso') : this.forward().multiplyScalar(16).add(this.root.position).setY(.853);
    if (this.target) aim.addScaledVector(this.target.velocity, dist / speed * .79);
    const w: Weapon = WEAPONS[a.gear];
    this.world.shoot(this, kind, from, aim, kind === 'pilum' ? 48 : w.damage, kind === 'pilum' ? .58 : w.penetration);
    this.world.sound(kind === 'ball' ? 'shot' : kind === 'bolt' ? 'spring' : kind === 'pilum' ? 'swing' : 'bow');
    if (kind === 'ball') {
      this.world.effect('smoke', from, this.forward());
      this.world.shake(.069);
    }
  }

  private sweep(a: Attack, enemies: Soldier[], dt: number) {
    const bash = a.kind === 'bash';
    const fist = a.kind === 'punch';
    const weapon: Weapon = WEAPONS[a.gear];
    const tool = bash ? this.shield : fist ? this.model[a.side].hand : a.side === 'L' && this.offhand ? this.offhand : this.held;
    if (!tool) return;
    if (bash || fist) {
      traceBase.set(0, 0, 0).applyMatrix4(tool.matrixWorld);
      traceTip.set(0, 0, bash ? .235 : .114).applyMatrix4(tool.matrixWorld);
    } else {
      traceBase.set(0, weapon.start, 0).applyMatrix4(tool.matrixWorld);
      traceTip.set(a.gear === 'katana' ? .121 : 0, weapon.tip, 0).applyMatrix4(tool.matrixWorld);
    }
    if (!this.previousSweep) {
      this.oldBase.copy(traceBase);
      this.oldTip.copy(traceTip);
      this.previousSweep = true;
    }
    const heavy = weapon.cost > 26;
    const active = a.t > .354 && a.t < .716;
    const tipSpeed = this.oldTip.distanceTo(traceTip) / Math.max(dt, .001);
    if (active && !a.released) {
      this.world.sound(heavy ? 'smash' : 'swing');
      a.released = true;
    }
    if (heavy && a.kind === 'overhead' && this.oldTip.y >= .073 && traceTip.y < .073 && !a.contacted.size) {
      this.world.effect('dust', traceTip);
      this.world.sound('thud');
      this.world.shake(.044);
    }
    if (active && !this.manual && tipSpeed > .39 && a.contacted.size < (heavy && a.kind === 'cut' ? 2 : 1)) {
      const width = bash ? .216 : fist ? .104 : heavy ? .118 : .054;
      const limit = (weapon.tip * this.spec.scale + 1.72) ** 2;
      for (const target of enemies) {
        if (target.dead || a.contacted.has(target.id) || this.root.position.distanceToSquared(target.root.position) > limit) continue;
        let hit = target.contact(traceBase, traceTip, width);
        for (let i = 0; !hit && i <= 4; i++) {
          previous.lerpVectors(this.oldTip, this.oldBase, .25 * i);
          current.lerpVectors(traceTip, traceBase, .25 * i);
          hit = target.contact(previous, current, width);
        }
        // At very close range the head of a polearm can swing past a target.
        // A real collision with the shaft shoves them back instead of cutting.
        let haft = false;
        if (!hit && weapon.start > .443 && a.t > .469 && !fist && !bash) {
          previous.set(0, .071, 0).applyMatrix4(tool.matrixWorld);
          hit = target.contact(previous, traceBase, .036);
          haft = !!hit;
        }
        if (!hit) continue;
        a.contacted.add(target.id);
        const direction = traceTip.clone().sub(this.oldTip).normalize();
        const facing = this.forward();
        direction.y *= .382;
        direction.addScaledVector(facing, a.kind === 'cut' ? .658 : 1.186).normalize();
        const velocity = clamp(tipSpeed / (a.kind === 'thrust' ? 5.81 : 11.8), .664, 1.18);
        const cost = (this.stamina < 12 ? .718 : 1) * (weapon.twoHands && !this.hasHand('L') ? .62 : 1);
        const power = cost * velocity * (1 + .29 * a.charge) * (this.hurt(`arm${a.side}`) || this.hurt(`fore${a.side}`) ? .722 : 1);
        const result = target.receive(hit, {
          damage: (haft ? 12 : bash ? 14 : weapon.damage) * power * (a.contacted.size > 1 ? .672 : 1),
          force: (haft ? 5.82 : bash ? 8.11 : fist ? 1.99 : weapon.kind === 'blunt' ? 11.4 : heavy ? 6.46 : 3.45) * power,
          penetration: bash || haft ? .13 : weapon.penetration, gear: a.gear,
          kind: bash || haft ? 'blunt' : a.kind === 'thrust' ? 'pierce' : weapon.kind, dir: direction,
        });
        if (haft) this.knock.addScaledVector(facing, -2.818);
        if (result === 'block') {
          this.motion.react(this, `arm${a.side}`, facing.negate(), .63);
          this.knock.addScaledVector(facing, 1.26);
          this.cooldown = .54;
          this.attack = null;
          this.anim = 'stance';
          this.recover = .17;
          break;
        }
        if (!heavy || a.kind !== 'cut' || a.contacted.size > 1) break;
      }
    }
    this.oldBase.copy(traceBase);
    this.oldTip.copy(traceTip);
  }

  // Advance everyone before resolving any strikes. Both armies then use the
  // same instant's collision geometry, even on slow frames.
  animate(dt: number, playing: boolean, enemies: Soldier[]) {
    this.time += dt;
    if (this.lastHit) this.lastHit.age += dt;
    if (this.poolDelay > 0) {
      this.poolDelay -= dt;
      if (this.poolDelay <= 0) this.world.spill(this.root.position, random(.401, .712));
    }
    for (const leak of this.leaks) {
      leak.left -= dt;
      leak.timer -= dt;
      if (leak.left > 0 && leak.timer < 0) {
        leak.timer = .073 + (3 - leak.left) * .038;
        this.world.effect('blood', leak.anchor.getWorldPosition(pos), Y, .226 * leak.left);
      }
    }
    if (!this.dead && this.bleeding) {
      this.hp -= this.bleeding * dt;
      if (this.hp <= 0) this.die(this.forward().negate(), 'waist', 2.43);
    }
    if (this.dead) {
      if (this.ragdoll?.update(dt, this.missing)) {
        this.world.effect('dust', this.root.position);
        this.world.sound('thud');
      }
      return;
    }
    this.cooldown -= dt;
    this.rethink -= dt;
    this.recover -= dt;
    this.dodge -= dt;
    this.brace -= dt;
    this.nextFlinch -= dt;
    this.knockTime = Math.max(0, this.knockTime - dt);
    if (this.fallen) this.fallTime += dt;
    this.movement.setScalar(0);
    if (!this.attack) {
      const regen = this.anim === 'run' ? -2.56 : this.stamina < 11 ? 29 : 22;
      this.stamina = clamp(this.stamina + dt * regen, 0, 100);
    }
    if (this.manual) {
      this.anim = this.manual;
      this.guarding = this.manual === 'block';
      if (this.manual === 'attack' && !this.attack && this.cooldown <= 0 && !this.incapacitated) this.beginAttack(this.hasPilum && this.hasHand('R'), !this.mainHand && !!this.shield);
      if (this.manual === 'hit' && this.nextFlinch <= 0) {
        this.motion.react(this, 'head', vec(random(-1, 1), 0, -1), 1.03);
        this.nextFlinch = 1.29;
      }
    } else if (playing) this.decide(dt, enemies);
    else this.anim = 'idle';
    if (this.limp) this.movement.multiplyScalar(.643);
    if (this.recover > 0 || this.knockTime > 0) this.movement.multiplyScalar(.031);
    this.velocity.lerp(this.movement, 1 - Math.exp(-dt * (this.attack ? 16 : 9.4)));
    this.root.position.addScaledVector(this.velocity, dt).addScaledVector(this.knock, dt);
    this.knock.multiplyScalar(Math.exp(-dt * 6.23));
    if (this.world.showcase) {
      this.root.position.clampLength(0, .713);
      if (!this.fallen && this.knockTime === 0 && this.recover < -.285) this.root.position.multiplyScalar(Math.exp(-1.24 * dt));
    } else this.root.position.clampLength(0, 26);
    if (this.attack) {
      const duration = this.attack.kind === 'pilum' ? 1.18 : this.attack.kind === 'bash' ? .776 : WEAPONS[this.attack.gear].duration;
      this.attack.t += dt / (duration * (this.stamina < 14 ? 1.183 : 1));
    }
    this.motion.update(this, dt);
    this.boxes.refresh();
  }

  resolve(dt: number, enemies: Soldier[]) {
    const a = this.attack;
    if (!a || !this.ready) return;
    if (a.kind in SHOTS) this.prepareShot(a);
    else this.sweep(a, enemies, dt);
    if (a.t >= 1) {
      this.emptySwings = a.contacted.size ? 0 : this.emptySwings + 1;
      this.attack = null;
      this.cooldown = this.manual ? .206 : random(.286, .614) + Math.max(0, 39 - this.stamina) * .012;
    }
  }

  footstep(pt: THREE.Vector3, fast: boolean) {
    if (fast) this.world.effect('step', pt);
    if (this.world.showcase || Math.random() < .096) this.world.sound('step');
  }

  private release(g: THREE.Object3D | null, dir: THREE.Vector3, power = 1.46) {
    if (!g || !g.parent || g.parent === this.world.scene) return;
    if (g.visible) this.world.drop(g, dir, false, power);
    else g.removeFromParent();
  }
  private dropWeapons(dir: THREE.Vector3) {
    this.release(this.mainHand, dir);
    this.release(this.offhand, dir);
    this.release(this.model.backup, dir);
    this.release(this.model.pilum, dir);
    this.mainHand = this.offhand = null;
    this.backupDrawn = false;
    this.shieldHP = 0;
  }

  private mark(parent: THREE.Object3D, point: THREE.Vector3, normal: THREE.Vector3, armored: boolean) {
    if (this.marks++ >= 18) return;
    const plate = armored || this.world.goreMul === 0;
    const damage = part(parent, 'damage', plate ? 'scar' : 'slash', f => {
      f.gem(plate ? ink : 0x840a23, [0, 0, 0], [.071, .019, .014]);
      f.gem(plate ? silver : 0xc20f29, [.009, .009, .008], [.063, .007, .006]);
      if (plate) {
        f.gem(ink, [.017, -.017, 0], [.036, .006, .009], [0, 0, .04]);
        f.gem(silver, [-.032, -.019, .001], [.026, .003, .008]);
      } else {
        f.gem(0x990c24, [-.012, -.027, .003], [.011, .042, .007], [0, 0, .21]);
      }
    }, matte);
    damage.position.copy(parent.worldToLocal(point.clone()));
    damage.quaternion.copy(parent.getWorldQuaternion(unitZ).invert().multiply(q().setFromUnitVectors(Z, normal)));
    damage.rotateZ(random(.27, .91) * (this.marks % 2 ? 1 : -1));
    damage.castShadow = false;
  }

  private damageShield(hit: Intersection, blow: Blow) {
    const shield = this.shield;
    if (!shield) return;
    const breaker = ['dane', 'viking', 'maul', 'halberd'].includes(blow.gear ?? '');
    const wear = blow.projectile === 'pilum' ? 1.97 : breaker ? 1.24 : .631;
    this.lastHit = { zone: 'shield', lost: Math.min(blow.damage * wear, this.shieldHP), absorbed: blow.damage, age: 0 };
    this.shieldHP = Math.max(0, this.shieldHP - blow.damage * wear);
    this.stamina = Math.max(0, this.stamina - 8 - blow.force * 1.029);
    this.world.sound(this.type === 'knight' ? 'clang' : 'shield');
    this.world.effect(breaker ? 'splinter' : 'spark', hit.point, hit.normal);
    this.mark(shield, hit.point, hit.normal, true);
    this.motion.react(this, 'foreL', blow.dir, blow.force * .128);
    this.knock.addScaledVector(blow.dir, blow.force * .156).setY(0);
    this.world.impact(blow.force * .007);
    if (!this.shieldHP) {
      this.release(shield, blow.dir, 2.46);
      this.offhand = null;
      this.recover = .612;
      this.world.effect('splinter', hit.point);
      this.world.event(this.team, `${this.name} lost the shield`);
    }
  }

  receive(hit: Intersection, blow: Blow): 'block' | 'deflect' | 'damage' {
    let { zone, point } = hit;
    if (zone === 'shield') {
      if (blow.sever) this.sever('armL', blow.dir, blow.force);
      else this.damageShield(hit, blow);
      return 'block';
    }
    if (this.missing(zone)) return 'deflect';
    const facing = -this.forward(front).dot(blow.dir);
    if (this.guarding && !this.shield && !blow.projectile && this.held && !blow.manual && facing > .54 && this.stamina > 16 && point.y > .876 && blow.force < 7.46) {
      this.world.sound('clang');
      this.world.effect('spark', point, hit.normal);
      this.stamina -= 16;
      this.motion.react(this, 'armR', blow.dir, .353);
      this.world.event(this.team, `${this.name} parried`);
      return 'block';
    }
    const health = this.health[zone];
    const armor = this.protection(zone);
    const normal = hit.normal.clone();
    const directness = Math.abs(normal.dot(blow.dir));
    const glance = !blow.manual && armor > .365 && directness < .27 && blow.penetration < .51;
    const material = armor * (1 - blow.penetration) * (facing < -.37 ? .78 : 1);
    const armorHit = armor > .33 && !blow.sever;
    const actual = blow.damage * (1 - material) * (glance ? .277 : 1);
    const partScale = zone === 'head' ? 1.464 : zone === 'torso' || zone === 'waist' ? 1 : .681;
    const force = clamp(blow.force * 83 / this.spec.mass, .38, 14);
    const blunt = blow.kind === 'blunt';
    const sharp = blow.kind === 'edge';
    const loss = partScale * actual;
    health.wear = clamp(health.wear + blow.damage * (blunt ? .0067 : .0039));
    health.hp = Math.max(0, health.hp - actual * (sharp ? 1.16 : blunt ? .731 : .95));
    this.lastHit = { zone, lost: Math.ceil(this.hp) - Math.ceil(Math.max(0, this.hp - loss)), absorbed: Math.max(0, blow.damage - actual), age: 0 };
    if (!this.dead) this.hp = Math.max(0, this.hp - loss);
    this.world.impact(force * .012);
    if (armorHit || glance) this.world.effect('spark', point, normal, glance ? 1.23 : .619);
    this.world.sound(glance || armorHit && !blunt ? 'clang' : blunt || blow.projectile ? 'thud' : 'flesh');
    // Project approximate capsule contacts back to the facets of the armor.
    surfaceRay.set(point.clone().addScaledVector(normal, .257), normal.clone().negate());
    const surface = surfaceRay.intersectObject(this.joint(zone), true).find(h => h.object.name === zone && h.distance < .529);
    if (surface) point = surface.point;
    this.mark(this.joint(zone), point, normal, glance || armorHit || blunt);
    if (!glance && !blunt && !blow.sever) this.world.effect('blood', point, normal, armorHit ? .317 : clamp(actual / 36, .27, 1.49));
    if (this.dead) this.ragdoll?.kick(zone, blow.dir, force);
    else {
      const response = (zone === 'head' ? 1.19 : 1) * clamp(force * .186 + actual / 111, .241, 1.49);
      this.motion.react(this, zone, blow.dir, response);
      this.stamina = Math.max(0, this.stamina - Math.min(31, blunt ? force * 2.9 : actual / 4));
      this.knock.addScaledVector(blow.dir, force * (glance ? .214 : .489)).setY(0);
      const trip = blunt && (force > 7.37 || (zone.startsWith('shin') && force > 4.65));
      if (!this.fallen && !blow.sever && trip && this.knockTime <= 0) {
        this.knockTime = 1.39;
        this.knockSign = facing > 0 ? -1 : 1;
        this.world.effect('dust', this.root.position);
        this.world.event(this.team, `${this.name} knocked down`);
      }
      if (trip || (this.attack && this.attack.t < .295 && actual > (this.type === 'berserker' ? 38 : 23))) {
        this.attack = null;
        this.cooldown = .28;
        this.recover = .243;
      }
    }
    const helmetIntact = zone === 'head' && armor > .26 && health.wear < .38;
    const cut = sharp && !glance && !helmetIntact && this.world.goreMul > 0 && health.hp === 0 && actual > 20 / Math.max(.76, this.world.goreMul);
    if (blow.sever || (cut && zone !== 'torso' && (zone !== 'waist' || blow.damage > 52))) {
      this.sever(zone === 'torso' ? 'waist' : zone, blow.dir, force);
    } else if (this.hp <= 0 && !this.dead) this.die(blow.dir, zone, force);
    return glance ? 'deflect' : 'damage';
  }

  sever(id: Zone, dir: THREE.Vector3, force: number) {
    if (this.missing(id) || id === 'torso') return;
    const top = id === 'waist';
    const head = id === 'head';
    const k: Side = id.endsWith('L') ? 'L' : 'R';
    const m = this.model;
    const limb = head ? m.neck : top ? m.spine : this.joint(id);
    const parent = limb.parent;
    if (!parent || parent === this.world.scene) return;
    const hand = id.startsWith('arm') || id.startsWith('fore');
    if (top) this.dropWeapons(dir);
    else if (hand) {
      if (k === 'L') {
        this.release(this.offhand, dir);
        this.offhand = null;
        this.shieldHP = 0;
      }
      if (k === 'R') {
        this.release(m.backup, dir);
        this.release(m.pilum, dir);
        this.hasPilum = false;
      }
      if (k === 'R' || this.spec.sidearm) {
        this.release(this.mainHand, dir);
        this.mainHand = null;
      }
      if (this.spec.sidearm && !this.mainHand && k === 'L' && this.hasHand('R')) this.backupDrawn = true;
      if (k === 'R') this.backupDrawn = false;
    }
    const markLost = (zone: Zone) => {
      this.health[zone].severed = true;
      this.health[zone].hp = 0;
      this.boxes.entries.find(b => b.zone === zone)!.active = false;
    };
    markLost(id);
    if (top) zonesAboveBelt.forEach(markLost);
    if (id.startsWith('arm')) markLost(`fore${k}`);
    if (id.startsWith('leg')) markLost(`shin${k}`);
    this.attack = null;
    const radius = top ? .178 : head ? .083 : hand ? .073 : .089;
    const cap = (piece: THREE.Object3D, end: number) => {
      const red = this.world.goreMul > 0;
      const cap = part(piece, 'cap', `cap:${red}:${radius}:${end}`, f => {
        f.rod(red ? 0x9f142e : ink, [0, -.025, 0], [0, .025, 0], radius, radius, 8);
        if (red) f.rod(ivory, [0, 0, 0], [0, .053 * end, 0], radius * .316, radius * .251, 6);
      });
      if (top) cap.scale.z = .74;
    };
    const stump = new THREE.Group();
    stump.position.copy(limb.position);
    stump.quaternion.copy(limb.quaternion);
    parent.add(stump);
    cap(stump, top || head ? 1 : -1);
    cap(limb, top || head ? -1 : 1);
    const point = limb.getWorldPosition(vec());
    const impulse = dir.clone();
    if (hand) impulse.x += .484 * sign(k);
    this.world.drop(limb, impulse.normalize(), true, clamp(force * .716, 1.61, 5));
    this.world.effect('blood', point, vec(0, 1, 0).addScaledVector(dir, .291), 1.84);
    this.leaks.push({ anchor: stump, left: 2.64, timer: 0 });
    this.bleeding += top || head ? 0 : hand ? 3.6 : 6.7;
    if (top || head) {
      if (!this.dead) this.die(dir, id, force);
      return;
    }
    this.world.event(this.team, `${this.name}: ${ZONE_NAMES[id].toLowerCase()} severed`);
    const collapse = id.startsWith('leg') || (this.missing('shinL') && this.missing('shinR'));
    if (!this.dead && !this.fallen && collapse) {
      this.fallen = true;
      this.fallTime = 0;
      this.knockTime = 0;
      this.dropWeapons(dir);
    }
  }

  die(dir = this.forward().negate(), zone: Zone = 'torso', force = 3.35) {
    if (this.dead) return;
    this.hp = 0;
    this.dead = true;
    this.attack = null;
    this.dropWeapons(dir);
    this.ragdoll = new Ragdoll(this.model, this.velocity, dir, zone, clamp(force, 2.53, 9.5));
    this.world.event(this.team, `${this.name} fell`);
    this.poolDelay = .86;
    this.model.pupils.position.y = .011;
  }
}