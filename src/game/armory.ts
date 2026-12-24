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
  const katana = gear === 'katana' || gear === 'ninjato';
  const small = gear === 'knife';
  const rapier = gear === 'rapier';
  const hell = gear === 'hellBlade';
  const royal = gear === 'royalSword';
  const curved = gear === 'bloodBlade' || gear === 'scimitar' || gear === 'mongolSabre' || gear === 'cutlass' || gear === 'khopesh';
  const end = WEAPONS[gear].tip;
  const low = katana || royal || hell ? -.26 : -.132;
  const w = small || rapier ? .033 : hell ? .096 : royal ? .078 : gear === 'gladius' ? .072 : curved ? .064 : .056;
  f.rod(gear === 'ninjato' || hell ? ink : brown, [0, low, 0], [0, .144, 0], hell || royal ? .038 : .031);
  for (let i = low; i < .11; i += .047) f.rod(katana || royal ? gold : hell ? 0xff4c1a : leather, [0, i, 0], [0, i + .016, 0], hell || royal ? .04 : .033);
  f.rod(hell ? 0xff5a1f : gold, [0, low - .037, 0], [0, low, 0], .038, .042);
  if (katana) {
    f.rod(gear === 'ninjato' ? iron : gold, [0, .09, 0], [0, .129, 0], .104, .109, 10);
    f.rod(ink, [0, .104, 0], [0, .12, 0], .111, .11, 10);
  } else {
    f.gem(gear === 'gladius' ? leather : gear === 'bloodBlade' || hell ? 0xff2b1f : gold, [0, low - .024, 0], [.068, .068, .068]);
    if (rapier || gear === 'bloodBlade' || gear === 'cutlass') {
      f.oval(gold, [0, .123, 0], [.125, .069, .118]);
      f.path(gear === 'bloodBlade' ? 0x8f1227 : bronze, [[0, -.118, 0], [.121, -.098, 0], [.158, .112, 0], [.063, .135, 0]], .015);
    }
    const g = small ? .089 : hell ? .24 : royal ? .22 : gear === 'gladius' ? .113 : .166;
    f.plate(gear === 'scimitar' ? ivory : hell ? 0x2a1418 : gold, [[-g, -.064], [-g, -.011], [0, .026], [g, -.011], [g, -.064], [0, -.028]], [0, .128, 0], .054, undefined, .008);
    diamond(f, .114, .048, .044, gear === 'bloodBlade' || hell ? 0xff3b1f : royal ? 0x2bc4ff : ink);
  }
  const tip = katana ? .091 : small ? .127 : .181;
  const bend = (t: number) => gear === 'khopesh' ? (t < .45 ? 0 : Math.sin((t - .45) * 3.1) * .28) : gear === 'katana' ? t * t * .139 : curved ? t * t * .21 : 0;
  const count = gear === 'katana' || curved ? 7 : 1;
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
      const c = hell ? (k % 2 ? 0x261014 : 0xff5a14) : gear === 'khopesh' ? (k % 2 ? bronze : gold) : gear === 'bloodBlade' ? (k % 2 ? 0xb51b34 : 0xff6270) : gear === 'scimitar' ? (k % 2 ? 0x8a7d72 : 0xbdb1a0) : gear === 'ninjato' ? (k % 2 ? iron : silver) : (k % 2 ? steel : 0xeef8ff);
      if (i === count) f.tri(c, a[k], a[j], [bend(1.2), end, 0]);
      else f.quad(c, a[k], a[j], b[j], b[k]);
    }
  }
  if (!small && !katana && !rapier && !curved && !hell) f.box(royal ? gold : iron, [0, .504, 0], [.016, (end - .34) * .79, .058]);
}

function axe(f: Forge, gear: Gear) {
  const long = gear === 'dane' || gear === 'halberd' || gear === 'labrys' || gear === 'holyHammer';
  const hammer = gear === 'maul' || gear === 'holyHammer';
  const double = gear === 'labrys' || gear === 'dwarfAxe';
  const y = gear === 'halberd' ? 1.104 : WEAPONS[gear].tip - .13;
  const r = long || hammer ? .041 : .031;
  const low = long || hammer ? -.28 : -.19;
  f.rod(gear === 'holyHammer' ? ivory : wood, [0, low, 0], [0, y + .065, 0], r);
  f.rod(brown, [0, low + .02, 0], [0, .139, 0], r + .007);
  for (const h of [low, .123, y - .23, y - .19, y + .06]) f.rod(h > .23 || gear === 'holyHammer' ? gold : bronze, [0, h, 0], [0, h + .024, 0], r + .011);
  if (hammer) {
    const holy = gear === 'holyHammer';
    f.box(holy ? gold : iron, [0, y, 0], [.469, .242, .211]);
    f.box(holy ? 0xffdf4a : bronze, [0, y, 0], [.597, .08, .226]);
    for (const s of sides) {
      f.rod(holy ? silver : steel, [s * .22, y, 0], [s * .298, y, 0], .133, .183, 8);
      f.rod(holy ? gold : iron, [s * .298, y, 0], [s * .324, y, 0], .183, .17, 8);
      f.box(gold, [s * .171, y, 0], [.038, .258, .233]);
    }
    f.rod(holy ? 0xffdf4a : silver, [0, y + .092, 0], [0, y + .251, 0], .075, .002, 4);
    diamond(f, y, .113, .121, holy ? 0xfff5b0 : gold);
    diamond(f, y, .062, .14, holy ? 0x35c8ff : ink);
    return;
  }
  const size = gear === 'labrys' ? 1.18 : long ? 1 : gear === 'twin' ? .63 : .85;
  const drawHead = (dir: number) => {
    const plate = (color: number, pts: V2[], depth: number) =>
      f.plate(color, pts.map(([x, dy]) => [x * size * dir, dy * size]), [0, y, 0], depth, undefined, .007);
    plate(silver, [[0, .071], [.308, .207], [.369, .048], [.361, -.117], [.278, -.286], [.103, -.067], [0, -.047]], .042);
    plate(steel, [[0, .078], [.287, .178], [.321, .046], [.314, -.099], [.265, -.225], [.115, -.049], [0, -.044]], .060);
    plate(gear === 'dwarfAxe' ? gold : iron, [[0, .044], [.218, .116], [.248, .011], [.212, -.111], [.091, -.031], [0, -.031]], .073);
  };
  drawHead(1);
  if (double) drawHead(-1);
  f.box(iron, [double ? 0 : -.025, y, 0], [.159, .157, .115]);
  f.box(gold, [0, y, 0], [.045, .17, .127]);
  if (gear === 'halberd') {
    point(f, y + .057, .295, .06);
    f.rod(steel, [-.032, y, 0], [-.226, y - .105, 0], .077, 0, 5);
    f.rod(iron, [0, y - .47, 0], [0, y - .248, 0], .046);
  }
}

function bow(f: Forge, crossbow: boolean, elven = false) {
  const span = crossbow ? .52 : elven ? .82 : .738;
  for (const s of sides) {
    const pts: V3[] = [[0, 0, 0], [0, .27 * span * s, .041], [0, .62 * span * s, .008], [0, .94 * span * s, -.175], [0, span * s, -.154]];
    const place = (a: V3): V3 => crossbow ? [a[1], 0, a[2] + .59] : a;
    for (let k = 0; k < pts.length - 1; k++) f.rod(k === 3 || elven ? gold : crossbow ? iron : wood, place(pts[k]), place(pts[k + 1]), .032 - k * .003, .029 - k * .003);
    if (!crossbow) f.rod(elven ? 0x36e6a8 : gold, [0, s * .122, .011], [0, s * .157, .015], .037);
  }
  if (crossbow) {
    f.box(leather, [0, -.048, .221], [.092, .103, .991]);
    f.box(mail, [0, .013, .22], [.064, .024, .994]);
    f.box(iron, [0, -.114, .106], [.032, .107, .047], [-.33, 0, 0]);
    for (const z of [-.219, .121, .57]) f.box(gold, [0, -.04, z], [.109, .121, .053]);
    f.hoop(steel, [0, -.054, .752], .075, .014, [1, 1.48, 1], [PI / 2, 0, 0], 7);
  } else f.rod(elven ? ivory : brown, [0, -.136, .013], [0, .136, .013], .034);
}

function rifle(f: Forge, style: 'musket' | 'enfield' | 'mp40' | 'plasmaRifle' | 'revolver' | 'officerPistol' | 'laserCannon') {
  if (style === 'revolver' || style === 'officerPistol') {
    f.box(style === 'officerPistol' ? ink : brown, [0, -.06, -.08], [.046, .15, .07], [.3, 0, 0]);
    f.box(style === 'officerPistol' ? steel : iron, [0, .05, .04], [.052, .085, .18]);
    if (style === 'revolver') f.rod(steel, [0, .055, -.01], [0, .055, .1], .042, .042, 8);
    f.rod(iron, [0, .08, .08], [0, .08, .38], .022, .02, 8);
    f.hoop(gold, [0, -.005, .05], .038, .009, [1, 1, 1], [0, PI / 2, 0], 7);
    return;
  }
  if (style === 'plasmaRifle' || style === 'laserCannon') {
    const redCore = style === 'laserCannon';
    f.box(redCore ? 0x3b4859 : 0x283546, [0, .04, .18], [.115, .15, .86]);
    f.box(0x162230, [0, -.02, -.24], [.075, .13, .24]);
    f.rod(redCore ? 0xff263b : 0x52ff4a, [0, .07, .2], [0, .07, .88], .042, .03, 8);
    for (const z of [.24, .4, .56, .72]) f.hoop(redCore ? 0xff808c : 0x98ff6e, [0, .07, z], .058, .012, [1, 1, 1], undefined, 8);
    f.gem(redCore ? 0xff3b4e : 0x7bff66, [0, .14, .15], [.038, .045, .095]);
    return;
  }
  if (style === 'mp40') {
    f.box(ink, [0, .05, .05], [.075, .095, .52]);
    f.rod(iron, [0, .07, .28], [0, .07, .74], .024, .021, 8);
    f.box(ink, [0, -.12, .22], [.042, .26, .052], [.08, 0, 0]);
    f.box(brown, [0, -.06, -.12], [.05, .14, .07], [.25, 0, 0]);
    f.rod(steel, [0, .05, -.15], [0, .04, -.36], .014);
    return;
  }
  if (style === 'enfield') {
    f.plate(0x7a4326, [[-.36, -.1], [-.36, .06], [-.1, .05], [.72, .045], [.72, -.005], [.06, -.02], [-.14, -.025]], [0, .035, 0], .072, [0, -PI / 2, 0], .008);
    f.rod(iron, [0, .095, -.05], [0, .095, .94], .032, .026, 8);
    f.box(iron, [0, -.01, .16], [.048, .08, .12]);
    for (const z of [.22, .56, .74]) f.rod(bronze, [0, .08, z], [0, .08, z + .035], .042);
    f.box(bronze, [0, .01, -.35], [.08, .17, .03]);
    return;
  }
  // Classic matchlock musket
  f.plate(wood, [[-.35, -.111], [-.35, .068], [-.106, .054], [.136, .047], [.813, .038], [.813, -.012], [.17, -.029], [.04, -.004], [-.141, -.025]], [0, .036, 0], .076, [0, -PI / 2, 0], .009);
  f.rod(iron, [0, .112, -.076], [0, .112, 1.011], .042, .034, 10);
  for (const z of [.12, .51, .787, .953]) f.rod(z === .953 ? steel : bronze, [0, .101, z], [0, .101, z + .037], .05);
  f.hoop(gold, [0, .002, .116], .063, .012, [1.2, .71, 1], [0, -PI / 2, 0]);
  f.box(gold, [0, .004, .116], [.018, .056, .014]);
  f.rod(bronze, [-.046, .075, 0], [-.046, .208, -.034], .017);
  f.box(iron, [-.046, .189, -.021], [.025, .047, .083]);
  f.box(gold, [0, .017, -.348], [.104, .203, .035]);
}

function magicStaff(f: Forge, fire: boolean) {
  f.rod(fire ? 0x6b3a24 : 0x261a33, [0, -.75, 0], [0, 1.15, 0], .032, .026, 7);
  for (const y of [-.2, .35, .88]) f.rod(fire ? gold : 0x8d40e0, [0, y, 0], [0, y + .04, 0], .038);
  if (fire) {
    f.hoop(gold, [0, 1.28, 0], .14, .022, [1, 1.15, 1], undefined, 10);
    f.gem(0xff761a, [0, 1.28, 0], [.095, .115, .095], undefined, 1);
    f.gem(0xffe952, [0, 1.28, 0], [.06, .07, .06]);
  } else {
    f.path(0x261a33, [[0, 1.12, 0], [.09, 1.24, .03], [.02, 1.38, -.02], [-.1, 1.32, .02]], .025);
    f.gem(0xc83bff, [0, 1.27, 0], [.088, .11, .088], undefined, 1);
    f.gem(0xff9cff, [0, 1.27, 0], [.048, .062, .048]);
  }
}

export function drawWeapon(f: Forge, gear: Gear) {
  switch (gear) {
    case 'spear':
    case 'dory':
    case 'valkyrieSpear': {
      const ornate = gear === 'dory' || gear === 'valkyrieSpear';
      f.rod(gear === 'valkyrieSpear' ? gold : ornate ? tan : wood, [0, -1.022, 0], [0, 1.131, 0], .031, .028, 8);
      f.rod(iron, [0, -1.024, 0], [0, -.937, 0], .027, .036);
      f.rod(gold, [0, -.95, 0], [0, -.927, 0], .037);
      f.rod(brown, [0, .741, 0], [0, 1.089, 0], .036);
      for (const y of [.739, 1.002, 1.059]) f.rod(ornate ? gold : leather, [0, y, 0], [0, y + .041, 0], .047);
      if (gear === 'valkyrieSpear') {
        for (const s of sides) f.plate(0xf6f9ff, [[0, 1.06], [s * .16, 1.15], [s * .22, 1.04], [0, .94]], [0, 0, 0], .018);
      } else if (ornate) {
        f.path(0xb9282a, [[0, .979, 0], [-.116, .897, .042], [-.245, .908, .082], [-.281, .85, .08]], .033);
      } else {
        f.path(0x773329, [[-.025, 1.061, 0], [-.068, .823, 0], [-.061, .76, 0], [-.036, .731, 0], [.013, .752, 0], [.058, .872, 0], [.019, 1.01, 0]], .018);
      }
      point(f, 1.112, ornate ? .34 : .321, .072, ornate);
      return;
    }
    case 'trident':
    case 'pitchfork': {
      const farm = gear === 'pitchfork';
      f.rod(farm ? wood : bronze, [0, -.95, 0], [0, 1.04, 0], .028, .026, 8);
      f.box(farm ? iron : gold, [0, 1.04, 0], [.32, .048, .04]);
      point(f, 1.06, .34, farm ? .028 : .048, !farm);
      for (const s of sides) {
        f.rod(farm ? iron : gold, [s * .14, 1.04, 0], [s * .14, 1.38, 0], farm ? .018 : .024, .003, 5);
      }
      return;
    }
    case 'scythe': {
      // Towering Grim Reaper curved death scythe
      f.rod(0x221b20, [0, -.9, 0], [0, 1.48, 0], .032, .026, 7);
      f.rod(silver, [0, 1.36, 0], [0, 1.48, 0], .042);
      f.plate(silver, [[0, 1.48], [.28, 1.5], [.62, 1.38], [.86, 1.06], [.64, 1.24], [.32, 1.35], [0, 1.36]], [0, 0, 0], .026, undefined, .006);
      f.plate(steel, [[.05, 1.45], [.3, 1.46], [.58, 1.35], [.76, 1.12], [.55, 1.27], [.28, 1.37], [.05, 1.38]], [0, 0, 0], .034);
      f.gem(0x45f0ff, [0, 1.42, .035], [.035, .035, .02]);
      return;
    }
    case 'lance': {
      f.rod(wood, [0, -.45, 0], [0, 1.85, 0], .062, .018, 10);
      f.rod(gold, [0, -.12, 0], [0, .22, 0], .145, .072, 10);
      for (let i = 0; i < 6; i++) f.rod(i % 2 ? ivory : gold, [0, .3 + i * .22, 0], [0, .42 + i * .22, 0], .056 - i * .005);
      point(f, 1.75, .28, .055, true);
      return;
    }
    case 'tusk': {
      // Mahout spear/goad (the war elephant itself also bears colossal tusks!)
      f.rod(gold, [0, -.3, 0], [0, 1.35, 0], .03, .025, 8);
      point(f, 1.35, .36, .065, true);
      return;
    }
    case 'club':
    case 'stoneClub': {
      // Spiked tree club for Troll / colossal boulder war-club for Giant
      const giant = gear === 'stoneClub';
      f.rod(0x5a3622, [0, -.25, 0], [0, giant ? 1.55 : 1.3, 0], .055, giant ? .11 : .145, 8);
      if (giant) {
        f.gem(0x6e7378, [0, 1.38, 0], [.26, .32, .25], undefined, 1);
        f.rod(leather, [0, 1.05, 0], [0, 1.15, 0], .12, .12, 7);
      } else {
        for (let i = 0; i < 8; i++) {
          const a = i * PI / 4;
          const y = .65 + (i % 3) * .22;
          f.rod(iron, [Math.cos(a) * .1, y, Math.sin(a) * .1], [Math.cos(a) * .22, y + .04, Math.sin(a) * .22], .028, .003, 4);
        }
      }
      return;
    }
    case 'claws':
    case 'zombieClaws': {
      const col = gear === 'zombieClaws' ? 0x5c362c : ivory;
      for (const x of [-.065, 0, .065]) {
        f.rod(col, [x, .04, .04], [x * 1.1, .34, .18], .02, .003, 4);
      }
      return;
    }
    case 'dragonBreath': return;
    case 'staff': magicStaff(f, true); return;
    case 'hexStaff': magicStaff(f, false); return;
    case 'obsidian':
      f.rod(leather, [0, -.17, 0], [0, .389, 0], .032);
      f.plate(tan, [[-.047, .153], [-.09, .313], [-.09, 1.001], [.09, 1.001], [.09, .313], [.047, .153]], [0, 0, 0], .061, undefined, .011);
      for (const s of sides) for (let i = 0; i < 6; i++) {
        f.plate(ink, [[0, 0], [.068 * s, .015], [.049 * s, .112], [0, .103]], [s * .091, .316 + i * .114, 0], .019, undefined, .005);
      }
      for (let i = 0; i < 4; i++) diamond(f, .36 + i * .17, .059, .045, i % 2 ? gold : 0x036967);
      f.rod(0x058f89, [0, .1, 0], [0, .211, 0], .049);
      return;
    case 'twin': case 'viking': case 'dane': case 'halberd': case 'maul': case 'dwarfAxe': case 'labrys': case 'holyHammer':
      axe(f, gear); return;
    case 'bow': case 'crossbow': case 'elvenBow':
      bow(f, gear === 'crossbow', gear === 'elvenBow'); return;
    case 'musket': case 'enfield': case 'mp40': case 'plasmaRifle': case 'revolver': case 'officerPistol': case 'laserCannon':
      rifle(f, gear); return;
    case 'catapultArm': case 'ballistaBow': case 'cannonBarrel':
      // Operator's siege torch / linstock
      f.rod(wood, [0, -.15, 0], [0, .62, 0], .024);
      f.gem(0xff7718, [0, .68, 0], [.06, .09, .06]);
      return;
    case 'fists': return;
    default: blade(f, gear);
  }
}

export function shieldDims(type: UnitType): V3 {
  switch (type) {
    case 'legionary': return [.389, .605, .105];
    case 'knight': case 'cavalry': case 'paladin': return [.364, .51, .1];
    case 'spartan': return [.479, .479, .155];
    case 'viking': case 'valkyrie': return [.42, .42, .108];
    case 'mongol': return [.38, .38, .1];
    case 'jaguar': return [.36, .36, .09];
    case 'dwarf': return [.41, .46, .11];
    case 'skeleton': return [.3, .3, .08];
    default: return [.354, .354, .125];
  }
}

function shield(f: Forge, type: UnitType, p: Palette) {
  const [w, h] = shieldDims(type);
  if (type === 'knight' || type === 'cavalry' || type === 'paladin') {
    const layer = (s: number, c: number, z: number) => {
      const pts: V2[] = [[-1, .78], [-.64, .807], [0, .983], [.64, .807], [1, .78], [.919, -.184], [.657, -.599], [0, -1], [-.657, -.599], [-.919, -.184]];
      f.plate(c, pts.map(([x, y]) => [x * s * w, y * s * h]), [0, 0, z], .039, undefined, .009);
    };
    layer(1, type === 'paladin' ? gold : mail, .003); layer(.951, gold, .03); layer(.857, type === 'paladin' ? ivory : p.cloth, .055);
    f.plate(gold, [[0, -.35], [.056, -.13], [.046, .034], [.23, .002], [.23, .16], [.046, .135], [.089, .304], [-.089, .304], [-.046, .135], [-.23, .16], [-.23, .002], [-.046, .034], [-.056, -.13]], [0, 0, .094], .016);
    diamond(f, .084, .068, .108, type === 'paladin' ? 0x35c8ff : pale);
  } else if (type === 'dwarf') {
    const pts: V2[] = [[-w, h * .55], [0, h], [w, h * .55], [w, -h * .55], [0, -h], [-w, -h * .55]];
    f.plate(iron, pts, [0, 0, .02], .055, undefined, .01);
    f.plate(gold, pts.map(([x, y]) => [x * .82, y * .82]), [0, 0, .06], .03);
    f.plate(p.cloth, pts.map(([x, y]) => [x * .66, y * .66]), [0, 0, .085], .02);
    diamond(f, 0, .14, .105, gold);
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
    disc(w, type === 'skeleton' ? ivory : bronzeRim ? bronze : iron, 0);
    disc(w - .019, type === 'skeleton' ? brown : bronzeRim ? gold : steel, .026);
    disc(w - .06, type === 'spartan' ? 0xcd8333 : type === 'skeleton' ? 0x453a34 : p.cloth, .057);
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
      } else if (type !== 'jaguar' && type !== 'skeleton') {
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

export const projectileLengths: Record<Projectile, number> = {
  arrow: .879, bolt: .64, pilum: 1.756, ball: .059,
  fireball: .28, hex: .22, bullet: .12, plasma: .42, shuriken: .18,
  boulder: .48, harpoon: 2.1, cannonball: .28, dragonFlame: .46,
};

// Projectile origin is its tip, with the shaft trailing along local -Z.
export function missile(parent: THREE.Object3D, kind: Projectile, team: Team) {
  const g = branch(parent);
  const l = projectileLengths[kind];
  part(g, 'projectile', `${team}:${kind}`, f => {
    if (kind === 'ball') {
      f.gem(iron, [0, 0, 0], [.031, .031, .031]);
      return;
    }
    if (kind === 'bullet') {
      f.rod(gold, [0, 0, -.12], [0, 0, 0], .014, .006, 6);
      return;
    }
    if (kind === 'fireball' || kind === 'dragonFlame') {
      const big = kind === 'dragonFlame';
      const s = big ? 1.85 : 1;
      f.gem(big ? 0xff3b08 : 0xff5512, [0, 0, -.1 * s], [.18 * s, .18 * s, .28 * s], undefined, 1);
      f.gem(0xffc928, [0, 0, -.05 * s], [.12 * s, .12 * s, .18 * s]);
      if (big) f.gem(0xfff6a8, [0, 0, 0], [.09, .09, .14]);
      return;
    }
    if (kind === 'hex') {
      f.gem(0xb833ff, [0, 0, -.08], [.13, .13, .22], undefined, 1);
      f.gem(0xffa6ff, [0, 0, -.04], [.075, .075, .12]);
      return;
    }
    if (kind === 'plasma') {
      f.rod(0x4dff3b, [0, 0, -.42], [0, 0, 0], .038, .038, 6);
      f.rod(0xd6ffba, [0, 0, -.36], [0, 0, -.04], .02, .02, 5);
      return;
    }
    if (kind === 'shuriken') {
      for (let i = 0; i < 4; i++) {
        const a = i * PI / 2;
        f.tri(silver, [0, 0, 0], [Math.cos(a) * .12, 0, Math.sin(a) * .12], [Math.cos(a + .5) * .045, 0, Math.sin(a + .5) * .045]);
      }
      return;
    }
    if (kind === 'boulder') {
      f.gem(0x4b4642, [0, 0, -.15], [.32, .29, .33], undefined, 1);
      f.gem(0xff6a14, [0, .14, -.2], [.24, .18, .26]);
      f.gem(0xffd23f, [0, .2, -.24], [.14, .12, .16]);
      return;
    }
    if (kind === 'cannonball') {
      f.gem(0x282d38, [0, 0, -.1], [.18, .18, .18], undefined, 1);
      f.gem(0xff7722, [0, 0, -.2], [.1, .1, .14]);
      return;
    }
    if (kind === 'harpoon') {
      f.rod(wood, [0, 0, -l], [0, 0, -.2], .042, .038, 7);
      f.rod(steel, [0, 0, -.32], [0, 0, 0], .095, .003, 5);
      f.box(iron, [0, 0, -l + .24], [.18, .016, .34]);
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