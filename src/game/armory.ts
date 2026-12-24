import * as THREE from 'three';
import { branch, bronze, brown, gold, iron, ivory, leather, mail, pale, palettes, part, silver, steel, tan, type Forge, type V3, type V2, type Palette, ink } from './forge';
import { WEAPONS, type Gear, type Projectile, type Team, type UnitType } from './units';

const PI = Math.PI;
const wood = 0x975035;
const sides = [-1, 1];

function diamond(f: Forge, y: number, w: number, z: number, c: number, h = w) {
  f.plate(c, [[0, -h], [w, 0], [0, h], [-w, 0]], [0, y, z], .016);
}

function point(f: Forge, y: number, length: number, width: number, rich = false) {
  f.rings([iron, rich ? gold : steel, silver], [[y - .122, .033, .033], [y, .026, .026], [y + length * .16, width, width * .56], [y + length, .001, .001]], 4);
  f.rod(rich ? pale : silver, [0, y - .088, 0], [0, y - .06, 0], .043);
}

function blade(f: Forge, gear: Gear) {
  const katana = gear === 'katana';
  const small = gear === 'knife';
  const rapier = gear === 'rapier';
  const end = WEAPONS[gear].tip;
  const low = katana ? -.254 : -.132;
  const w = small || rapier ? .033 : gear === 'gladius' ? .072 : .056;
  f.rod(brown, [0, low, 0], [0, .144, 0], .031);
  for (let i = low; i < .11; i += .047) f.rod(katana ? gold : leather, [0, i, 0], [0, i + .016, 0], .033);
  f.rod(gold, [0, low - .037, 0], [0, low, 0], .036, .04);
  if (katana) {
    f.rod(gold, [0, .09, 0], [0, .129, 0], .104, .109, 10);
    f.rod(ink, [0, .104, 0], [0, .12, 0], .111, .11, 10);
  } else {
    f.gem(gear === 'gladius' ? leather : gold, [0, low - .024, 0], [.065, .065, .065]);
    if (rapier) {
      f.oval(gold, [0, .123, 0], [.125, .069, .118]);
      f.path(bronze, [[0, -.118, 0], [.121, -.098, 0], [.158, .112, 0], [.063, .135, 0]], .015);
    }
    const g = small ? .089 : gear === 'gladius' ? .113 : .166;
    f.plate(gold, [[-g, -.064], [-g, -.011], [0, .026], [g, -.011], [g, -.064], [0, -.028]], [0, .128, 0], .054, undefined, .008);
    diamond(f, .114, .044, .04, ink);
  }
  const tip = katana ? .091 : small ? .127 : .181;
  const bend = (t: number) => katana ? t * t * .139 : 0;
  const count = katana ? 7 : 1;
  const edge = (i: number) => {
    const t = i / count;
    const x = bend(t);
    const y = .128 + t * (end - .128 - tip);
    const a = w * (1 - t * .22);
    return [[x - a, y, 0], [x, y, .027], [x + a, y, 0], [x, y, -.027]] as V3[];
  };
  for (let i = 0; i <= count; i++) {
    const a = edge(i), b = edge(i + 1);
    for (let k = 0; k < 4; k++) {
      const j = (k + 1) % 4;
      const c = k % 2 ? steel : 0xeef8ff;
      if (i === count) f.tri(c, a[k], a[j], [bend(1.2), end, 0]);
      else f.quad(c, a[k], a[j], b[j], b[k]);
    }
  }
  if (!small && !katana && !rapier) f.box(iron, [0, .504, 0], [.013, (end - .34) * .79, .058]);
}

function axe(f: Forge, gear: Gear) {
  const long = gear === 'dane' || gear === 'halberd';
  const hammer = gear === 'maul';
  const y = gear === 'halberd' ? 1.104 : WEAPONS[gear].tip - .13;
  const r = long || hammer ? .041 : .031;
  const low = long || hammer ? -.28 : -.19;
  f.rod(wood, [0, low, 0], [0, y + .065, 0], r);
  f.rod(brown, [0, low + .02, 0], [0, .139, 0], r + .007);
  for (const h of [low, .123, y - .23, y - .19, y + .06]) f.rod(h > .23 ? gold : bronze, [0, h, 0], [0, h + .024, 0], r + .011);
  if (hammer) {
    f.box(iron, [0, y, 0], [.469, .242, .211]);
    f.box(bronze, [0, y, 0], [.597, .08, .226]);
    for (const s of sides) {
      f.rod(steel, [s * .22, y, 0], [s * .298, y, 0], .133, .183, 8);
      f.rod(iron, [s * .298, y, 0], [s * .324, y, 0], .183, .17, 8);
      f.box(gold, [s * .171, y, 0], [.038, .258, .233]);
    }
    f.rod(silver, [0, y + .092, 0], [0, y + .251, 0], .075, .002, 4);
    diamond(f, y, .113, .121, gold);
    diamond(f, y, .062, .14, ink);
    return;
  }
  const size = long ? 1 : gear === 'twin' ? .63 : .8;
  const plate = (color: number, pts: V2[], depth: number) => f.plate(color, pts.map(([x, dy]) => [x * size, dy * size]), [0, y, 0], depth, undefined, .007);
  plate(silver, [[0, .071], [.308, .207], [.369, .048], [.361, -.117], [.278, -.286], [.103, -.067], [0, -.047]], .042);
  plate(steel, [[0, .078], [.287, .178], [.321, .046], [.314, -.099], [.265, -.225], [.115, -.049], [0, -.044]], .060);
  plate(iron, [[0, .044], [.218, .116], [.248, .011], [.212, -.111], [.091, -.031], [0, -.031]], .073);
  f.box(iron, [-.025, y, 0], [.159, .157, .115]);
  f.box(gold, [0, y, 0], [.045, .17, .127]);
  if (gear === 'halberd') {
    point(f, y + .057, .295, .06);
    f.rod(steel, [-.032, y, 0], [-.226, y - .105, 0], .077, 0, 5);
    f.rod(iron, [0, y - .47, 0], [0, y - .248, 0], .046);
  }
}

function bow(f: Forge, crossbow: boolean) {
  const span = crossbow ? .52 : .738;
  for (const s of sides) {
    const pts: V3[] = [[0, 0, 0], [0, .27 * span * s, .041], [0, .62 * span * s, .008], [0, .94 * span * s, -.175], [0, span * s, -.154]];
    const place = (a: V3): V3 => crossbow ? [a[1], 0, a[2] + .59] : a;
    for (let k = 0; k < pts.length - 1; k++) f.rod(k === 3 ? gold : crossbow ? iron : wood, place(pts[k]), place(pts[k + 1]), .032 - k * .003, .029 - k * .003);
    if (!crossbow) f.rod(gold, [0, s * .122, .011], [0, s * .157, .015], .037);
  }
  if (crossbow) {
    f.box(leather, [0, -.048, .221], [.092, .103, .991]);
    f.box(mail, [0, .013, .22], [.064, .024, .994]);
    f.box(iron, [0, -.114, .106], [.032, .107, .047], [-.33, 0, 0]);
    for (const z of [-.219, .121, .57]) f.box(gold, [0, -.04, z], [.109, .121, .053]);
    f.hoop(steel, [0, -.054, .752], .075, .014, [1, 1.48, 1], [PI / 2, 0, 0], 7);
  } else f.rod(brown, [0, -.136, .013], [0, .136, .013], .034);
}

function rifle(f: Forge) {
  f.plate(wood, [[-.35, -.111], [-.35, .068], [-.106, .054], [.136, .047], [.813, .038], [.813, -.012], [.17, -.029], [.04, -.004], [-.141, -.025]], [0, .036, 0], .076, [0, -PI / 2, 0], .009);
  f.rod(iron, [0, .112, -.076], [0, .112, 1.011], .042, .034, 10);
  for (const z of [.12, .51, .787, .953]) f.rod(z === .953 ? steel : bronze, [0, .101, z], [0, .101, z + .037], .05);
  f.hoop(gold, [0, .002, .116], .063, .012, [1.2, .71, 1], [0, -PI / 2, 0]);
  f.box(gold, [0, .004, .116], [.018, .056, .014]);
  f.rod(bronze, [-.046, .075, 0], [-.046, .208, -.034], .017);
  f.box(iron, [-.046, .189, -.021], [.025, .047, .083]);
  f.box(gold, [0, .017, -.348], [.104, .203, .035]);
}

export function drawWeapon(f: Forge, gear: Gear) {
  switch (gear) {
    case 'spear':
    case 'dory': {
      const ornate = gear === 'dory';
      f.rod(ornate ? tan : wood, [0, -1.022, 0], [0, 1.131, 0], .031, .028, 8);
      f.rod(iron, [0, -1.024, 0], [0, -.937, 0], .027, .036);
      f.rod(gold, [0, -.95, 0], [0, -.927, 0], .037);
      f.rod(brown, [0, .741, 0], [0, 1.089, 0], .036);
      for (const y of [.739, 1.002, 1.059]) f.rod(ornate ? gold : leather, [0, y, 0], [0, y + .041, 0], .047);
      if (ornate) {
        f.path(0xb9282a, [[0, .979, 0], [-.116, .897, .042], [-.245, .908, .082], [-.281, .85, .08]], .033);
      } else {
        f.path(0x773329, [[-.025, 1.061, 0], [-.068, .823, 0], [-.061, .76, 0], [-.036, .731, 0], [.013, .752, 0], [.058, .872, 0], [.019, 1.01, 0]], .018);
      }
      point(f, 1.112, ornate ? .299 : .321, .068, ornate);
      return;
    }
    case 'obsidian':
      f.rod(leather, [0, -.17, 0], [0, .389, 0], .032);
      f.plate(tan, [[-.047, .153], [-.09, .313], [-.09, 1.001], [.09, 1.001], [.09, .313], [.047, .153]], [0, 0, 0], .061, undefined, .011);
      for (const s of sides) for (let i = 0; i < 6; i++) {
        f.plate(ink, [[0, 0], [.068 * s, .015], [.049 * s, .112], [0, .103]], [s * .091, .316 + i * .114, 0], .019, undefined, .005);
      }
      for (let i = 0; i < 4; i++) diamond(f, .36 + i * .17, .059, .045, i % 2 ? gold : 0x036967);
      f.rod(0x058f89, [0, .1, 0], [0, .211, 0], .049);
      return;
    case 'twin': case 'viking': case 'dane': case 'halberd': case 'maul': axe(f, gear); return;
    case 'bow': case 'crossbow': bow(f, gear === 'crossbow'); return;
    case 'musket': rifle(f); return;
    case 'fists': return;
    default: blade(f, gear);
  }
}

export function shieldDims(type: UnitType): V3 {
  switch (type) {
    case 'legionary': return [.389, .605, .105];
    case 'knight': return [.354, .488, .099];
    case 'spartan': return [.479, .479, .155];
    case 'viking': return [.42, .42, .108];
    case 'jaguar': return [.36, .36, .09];
    default: return [.354, .354, .125];
  }
}

function shield(f: Forge, type: UnitType, p: Palette) {
  const [w, h] = shieldDims(type);
  if (type === 'knight') {
    const layer = (s: number, c: number, z: number) => {
      const pts: V2[] = [[-1, .78], [-.64, .807], [0, .983], [.64, .807], [1, .78], [.919, -.184], [.657, -.599], [0, -1], [-.657, -.599], [-.919, -.184]];
      f.plate(c, pts.map(([x, y]) => [x * s * w, y * s * h]), [0, 0, z], .039, undefined, .009);
    };
    layer(1, mail, .003); layer(.951, gold, .03); layer(.857, p.cloth, .055);
    f.plate(gold, [[0, -.35], [.056, -.13], [.046, .034], [.23, .002], [.23, .16], [.046, .135], [.089, .304], [-.089, .304], [-.046, .135], [-.23, .16], [-.23, .002], [-.046, .034], [-.056, -.13]], [0, 0, .094], .016);
    diamond(f, .084, .068, .108, pale);
  } else if (type === 'legionary') {
    const arc = (c: number, x: number, y: number, z: number) => {
      for (let i = -3; i <= 3; i++) {
        const a = i * .185;
        f.box(c, [Math.sin(a) * x * 1.66, 0, z + (Math.cos(a) - 1) * .566], [x * .323, y * 2, .037], [0, a, 0]);
      }
    };
    arc(bronze, w, h, .021); arc(p.cloth, w * .913, h * .93, .052);
    for (const s of sides) for (const k of sides) {
      f.plate(gold, [[0, 0], [.275 * s, k * .228], [.26 * s, k * .12], [.202 * s, k * .13], [.238 * s, k * .094], [.169 * s, k * .084], [.204 * s, k * .057]], [0, k * .06, .101], .019, [0, s * .176, 0]);
      f.box(gold, [s * .072, k * .286, .09], [.036, .368, .012], [0, 0, -.434 * s * k]);
    }
    f.box(bronze, [0, 0, .074], [.255, .238, .068]);
    f.oval(gold, [0, 0, .107], [.101, .101, .103]);
  } else {
    const bronzeRim = type === 'jaguar' || type === 'spartan';
    const disc = (r: number, c: number, z: number) => f.rod(c, [0, 0, z - .025], [0, 0, z + .025], r, r, 18);
    disc(w, bronzeRim ? bronze : iron, 0);
    disc(w - .019, bronzeRim ? gold : steel, .026);
    disc(w - .06, type === 'spartan' ? 0xcd8333 : p.cloth, .057);
    for (let i = 0; i < 12; i++) {
      const a = i * PI / 6;
      f.gem(bronzeRim ? pale : silver, [Math.cos(a) * (w - .038), Math.sin(a) * (w - .038), .06], [.014, .014, .014]);
      if (type === 'jaguar') {
        f.tri(i % 2 ? 0xffdc4a : 0xfa7030, [.038 * Math.cos(a), .038 * Math.sin(a), .093], [.29 * Math.cos(a + .18), .29 * Math.sin(a + .18), .093], [.184 * Math.cos(a - .24), .184 * Math.sin(a - .24), .093]);
        f.oval([0x21ac94, gold, p.paint][i % 3], [(i - 5.5) * .048, -.348 + .0027 * (i - 5.5) ** 2, .004], [.027, .133, .022], [0, 0, (i - 5.5) * .069]);
      }
    }
    if (type === 'spartan') {
      f.hoop(p.dark, [0, 0, .082], .385, .023, undefined, undefined, 18);
      f.plate(p.dark, [[-.28, -.189], [0, .338], [.28, -.189], [.159, -.189], [0, .134], [-.159, -.189]], [0, 0, .098], .025);
    } else {
      if (type === 'viking') {
        for (let i = 0; i < 4; i++) f.box(ivory, [Math.sin(i * PI / 2) * .114, Math.cos(i * PI / 2) * .114, .088], [.086, .405, .01], [0, 0, -i * PI / 2 + .42]);
      } else if (type !== 'jaguar') {
        for (const s of sides) f.box(gold, [0, 0, .092], [.088, w * 1.67, .018], [0, 0, s * .788]);
      }
      disc(.137, bronzeRim ? pale : mail, .108);
      f.oval(bronzeRim ? 0x21ac94 : silver, [0, 0, .12], [.096, .096, .066]);
    }
  }
}

export function makeShield(parent: THREE.Object3D, team: Team, type: UnitType) {
  const g = branch(parent);
  part(g, 'shield', `shield:${type}:${team}`, f => shield(f, type, palettes[team]));
  return g;
}

export function makeWeapon(parent: THREE.Object3D, gear: Gear) {
  const g = branch(parent);
  part(g, 'weapon', `weapon:${gear}`, f => drawWeapon(f, gear));
  return g;
}

export const projectileLengths: Record<Projectile, number> = { arrow: .879, bolt: .64, pilum: 1.756, ball: .059 };

// Projectile origin is its tip, with the shaft trailing along local -Z.
export function missile(parent: THREE.Object3D, kind: Projectile, team: Team) {
  const g = branch(parent);
  const l = projectileLengths[kind];
  part(g, 'projectile', `${team}:${kind}`, f => {
    if (kind === 'ball') {
      f.gem(iron, [0, 0, 0], [.031, .031, .031]);
      return;
    }
    const pilum = kind === 'pilum';
    f.rod(wood, [0, 0, -l], [0, 0, -.071], pilum ? .027 : .0135);
    f.rod(steel, [0, 0, -.126], [0, 0, 0], pilum ? .043 : .031, 0, 5);
    if (pilum) {
      f.rod(iron, [0, 0, -.61], [0, 0, -.093], .031, .019);
      f.rod(gold, [0, 0, -.718], [0, 0, -.592], .044);
    } else {
      f.box(ivory, [0, 0, -l + .106], [.08, .008, .168]);
      f.box(palettes[team].bright, [0, 0, -l + .103], [.009, .08, .164]);
    }
  });
  return g;
}