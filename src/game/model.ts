import * as THREE from 'three';
import {
  branch, bronze, brown, type Forge, fur, gold, ink, iron, ivory, leather, mail,
  type Palette, palettes, part, silver, steel, tan, type V2, type V3,
} from './forge';
import { helmet, plume } from './helmets';
import { makeShield, makeWeapon, missile } from './armory';
import { UNIT_SPECS, type Team, type UnitType, WEAPONS, type Weapon } from './units';

export type Side = 'L' | 'R';
export const SIDES: Side[] = ['R', 'L'];
export const sign = (side: Side) => side === 'L' ? 1 : -1;
const PI = Math.PI;
const ribs = [-1, 1];
const plated = ['knight', 'chieftain', 'halberdier'];
const northern = ['axeman', 'berserker', 'chieftain', 'viking'];
const aqua = 0x03b0a5;

function waist(f: Forge, type: UnitType, p: Palette) {
  const roman = type === 'legionary';
  const trim = type === 'knight' || roman || type === 'samurai' ? gold : 0xe7bf8d;
  const sash = type === 'samurai' || type === 'jaguar';
  f.rings([p.dark, p.cloth], [[-.102, .208, .118], [.063, .195, .127], [.165, .194, .129]]);
  if (roman || type === 'spartan' || type === 'chieftain') {
    for (let i = 0; i < 15; i++) {
      const a = 2 * PI * i / 15;
      const x = Math.sin(a), z = Math.cos(a);
      f.box(i % 2 ? leather : brown, [.216 * x, -.052, .147 * z], [.079, .219, .032], [-.216, a, 0]);
      f.gem(gold, [.255 * x, -.126, .177 * z], [.014, .014, .014]);
    }
  } else if (type === 'samurai') {
    for (let i = 0; i < 3; i++) {
      const w = .239 - i * .015, y = -.135 + i * .056;
      f.rings([gold, ink], [[y, w, .166 - i * .013], [y + .012, w, .166 - i * .013], [y + .077, w - .023, .139 - i * .013]], 10);
      for (const k of [-.117, 0, .117]) f.box(p.bright, [k, y + .039, .162 - .013 * i - Math.abs(k) * .22], [.021, .031, .013]);
    }
  } else {
    f.rings([trim, p.cloth], [[-.128, .252, .148], [-.106, .246, .148], [.035, .193, .133]], 10);
    for (const s of ribs) {
      const panel: V2[] = [[0, 0], [.182 * s, 0], [.234 * s, -.176], [.067 * s, -.226]];
      f.plate(trim, panel, [0, .039, .149], .016, [-.092, s * .319, 0]);
      f.plate(type === 'jaguar' ? aqua : p.paint, panel.map(([x, y]) => [x * .927, y * .91]), [0, .039, .16], .018, [-.092, s * .32, 0]);
    }
  }
  if (type === 'jaguar') f.box(gold, [0, -.084, .172], [.117, .251, .024]);
  f.rings([sash ? ink : brown, sash ? p.bright : leather], [[.008, .226, .167], [.025, .222, .166], [.086, .216, .161]], 12, PI / 12);
  f.box(gold, [0, .049, .176], [.106, .08, .03]);
  f.box(sash ? aqua : brown, [0, .049, .194], [.068, .048, .012]);
  f.box(gold, [-.031, .049, .203], [.056, .014, .012]);
  if (!sash && !roman) {
    const r: V3 = [0, -.43, -.203];
    f.box(leather, [-.214, -.029, .095], [.137, .166, .092], r);
    f.box(brown, [-.228, .004, .139], [.143, .081, .028], r);
    f.box(tan, [-.231, -.003, .154], [.028, .096, .014], r);
    f.gem(gold, [-.242, -.027, .166], [.016, .017, .012]);
  }
}

function chest(f: Forge, type: UnitType, p: Palette) {
  f.rings([p.dark, p.cloth, p.body], [[.016, .188, .126], [.19, .207, .13], [.464, .246, .138], [.551, .148, .112]]);
  if (type === 'spearman' || type === 'legionary' || type === 'samurai' || type === 'chieftain') {
    const metal = type === 'legionary';
    const black = type === 'samurai' || type === 'chieftain';
    const count = metal || type === 'samurai' ? 6 : 4;
    const height = .427 / count;
    for (let i = 0; i < count; i++) {
      const w = .223 + i * .0078, d = .157 + i * .0042;
      const y = .096 + i * height;
      const tint = black ? mail : metal ? steel : i === count - 1 ? p.bright : p.paint;
      const edge = metal ? iron : gold;
      f.rings([edge, tint, black ? ink : tint], [
        [y, w + .005, d + .005, .039], [y + (i === 0 ? .019 : .01), w + .005, d + .006, .038],
        [y + height - .012, w, d, .037], [y + height + .01, w - .013, d - .006, .041],
      ], 10);
      if (black) for (const x of [-.16, -.107, .107, .16]) f.box(type === 'samurai' ? p.bright : bronze, [x, y + height * .45, d + .007 - Math.abs(x) * .218], [.021, .037, .018]);
    }
    for (const s of ribs) {
      if (metal) {
        f.box(leather, [.118 * s, .397, .165], [.041, .271, .029], [0, 0, -.067 * s]);
        f.box(gold, [.116 * s, .368, .183], [.048, .031, .02]);
      } else {
        f.path(gold, [[s * .189, .515, .113], [s * .127, .492, .154], [0, .477, .189]], .009);
        f.path(bronze, [[s * .189, .52, .112], [s * .2, .409, .116], [s * .199, .262, .108]], .009);
      }
    }
    if (metal) f.rings(p.cloth, [[.469, .231, .16, .11], [.516, .214, .156, .099], [.592, .117, .115]], 9);
    if (type === 'chieftain') f.box(p.cloth, [0, .271, .185], [.121, .374, .022]);
  } else if (type === 'knight' || type === 'swordsman' || type === 'halberdier') {
    f.rings([iron, steel, silver], [[.043, .21, .134], [.253, .228, .161], [.391, .268, .182], [.544, .224, .138]]);
    if (type === 'halberdier') {
      f.rings([gold, steel], [[.128, .246, .17, .072], [.145, .246, .17, .072], [.412, .27, .188, .032], [.428, .27, .191, .034], [.52, .212, .155]]);
      f.rod(gold, [0, .072, .174], [0, .403, .19], .009);
    } else {
      f.plate(p.cloth, [[-.136, .532], [.136, .532], [.116, .064], [-.116, .064]], [0, 0, .173], .037);
      f.box(gold, [0, .304, .199], [.048, .291, .012]);
      f.box(gold, [0, .358, .202], [.184, .046, .012]);
      for (const s of ribs) f.box(bronze, [s * .116, .306, .194], [.012, .44, .01], [0, 0, -.049 * s]);
    }
    f.rings([gold, iron], [[.48, .219, .182, .032], [.499, .218, .18, .039], [.564, .135, .127]], 9);
  } else if (type === 'spartan') {
    f.rings([bronze, 0xda8027, gold, bronze], [[.044, .221, .163], [.086, .232, .169], [.289, .204, .16], [.499, .256, .175], [.557, .157, .114]]);
    for (const s of ribs) {
      f.oval(gold, [.111 * s, .389, .103], [.137, .099, .102]);
      for (let i = 0; i < 3; i++) f.oval(0xe79832, [s * .048, .271 - i * .066, .149], [.046, .04, .029]);
    }
  } else {
    const wild = type === 'berserker' || type === 'jaguar';
    const musk = type === 'musketeer';
    const color = wild ? p.body : musk ? p.cloth : northern.includes(type) ? iron : leather;
    f.rings([p.dark, color, color], [[.012, .201, .126], [.102, .217, .145], [.447, .257, .159], [.539, .184, .137]]);
    if (wild) for (const s of ribs) f.oval(p.paint, [s * .116, .397, .112], [.13, .094, .079]);
    const band = musk ? tan : type === 'jaguar' ? gold : brown;
    for (const s of wild ? ribs : [1]) {
      const a = .6 * s;
      f.box(band, [0, .27, wild ? .193 : .159], [.066, .591, .031], [.019, 0, a]);
      f.box(gold, [-.044 * s, .334, wild ? .221 : .188], [.086, .061, .017], [0, 0, a]);
      f.box(leather, [-.044 * s, .334, wild ? .232 : .199], [.064, .035, .011], [0, 0, a]);
    }
    if (type === 'jaguar') {
      f.rod(aqua, [0, .373, .172], [0, .373, .242], .099, .074, 9);
      f.gem(gold, [0, .373, .25], [.051, .052, .027]);
    } else if (musk) {
      f.rings([ivory, silver], [[.472, .23, .183, .102], [.51, .23, .195, .112], [.575, .129, .115]], 10);
      for (let i = 0; i < 5; i++) f.rod(bronze, [.083 - .05 * i, .158 + .068 * i, .19], [.083 - .05 * i, .254 + .068 * i, .212], .022);
    } else if (type === 'archer' || type === 'arbalist') {
      f.rings([p.dark, p.paint, p.cloth], [[.433, .241, .185, .121], [.454, .247, .193, .113], [.512, .269, .176, .068], [.576, .144, .138]]);
      f.rod(brown, [-.07, .124, -.19], [.216, .593, -.221], .084, .101);
      f.rod(tan, [.182, .54, -.221], [.222, .602, -.225], .108);
      for (let i = -2; i < 3; i++) {
        const x = .315 + .039 * i, y = .781 - .008 * i;
        f.rod(tan, [x - .129, y - .228, -.223], [x, y, -.223], .009);
        f.box(i % 2 ? ivory : p.bright, [x - .021, y - .036, -.223], [.036, .076, .019], [0, 0, -.5]);
      }
    }
  }
  if (northern.includes(type)) {
    for (let i = 0; i < 13; i++) {
      const a = i * 2 * PI / 13;
      f.gem(i % 3 ? fur : leather, [.216 * Math.cos(a), .513 + .021 * Math.cos(3 * a), .147 * Math.sin(a)], [.091, .073, .084]);
      if (i % 3) f.rod(ivory, [.205 * Math.cos(a), .476, .168 * Math.sin(a)], [.211 * Math.cos(a), .398, .177 * Math.sin(a)], .022, .003, 5);
    }
    f.gem(gold, [0, .458, .216], [.058, .065, .031]);
  }
}

function upperArm(f: Forge, type: UnitType, p: Palette, s: number) {
  const plate = plated.includes(type);
  const wild = ['berserker', 'jaguar', 'spartan'].includes(type);
  const c = plate ? steel : northern.includes(type) ? mail : p.paint;
  f.rings([p.dark, p.body, p.paint], [[-.38, .06, .064], [-.27, .074, .078], [-.148, .086, .09], [.015, .076, .073]]);
  f.oval(c, [0, 0, 0], [.096, .094, .101]);
  if (wild) {
    f.rings([bronze, gold, bronze], [[-.181, .09, .091], [-.173, .093, .095], [-.129, .093, .095], [-.116, .09, .091]]);
    if (type === 'jaguar') f.rings([aqua, gold], [[-.098, .09, .094], [-.065, .105, .107], [-.049, .11, .108]]);
  } else if (plate || type === 'legionary' || type === 'samurai') {
    const color = type === 'samurai' ? ink : type === 'chieftain' ? iron : steel;
    for (let i = 0; i < 3; i++) {
      const y = -.181 + .067 * i, w = .107 + i * .012;
      f.rings([i === 0 ? gold : iron, color], [[y, w, w * 1.07], [y + .018, w, w * 1.07], [y + .084, w * .91, w]], 8);
      f.gem(type === 'samurai' ? p.bright : gold, [s * .03, y + .035, w], [.016, .016, .015]);
    }
    f.rings([gold, color, color], [[.004, .135, .144], [.02, .139, .151], [.091, .101, .116], [.119, .042, .068]]);
    if (plate) f.rod(iron, [0, -.148, 0], [0, -.332, 0], .089, .077, 8);
  } else {
    f.rings([p.dark, c, c], [[-.155, .111, .121], [-.137, .11, .118], [.03, .102, .109], [.084, .058, .064]], 7);
    if (type !== 'spearman') f.rings(gold, [[-.141, .114, .121], [-.123, .114, .122]], 7);
  }
}

function bracer(f: Forge, type: UnitType, p: Palette) {
  const plate = plated.includes(type);
  const c = plate ? steel : type === 'spartan' || type === 'jaguar' ? gold : leather;
  f.oval(plate ? iron : p.body, [0, 0, 0], [.074, .074, .074]);
  f.rod(p.body, [0, .008, 0], [0, -.278, 0], .071, .059, 7);
  f.rings([plate ? gold : brown, c, plate ? iron : brown, c], [[-.303, .068, .068], [-.285, .073, .072], [-.111, .102, .094], [-.095, .105, .096], [-.081, .103, .096]], 7);
  if (type !== 'spearman') {
    f.rod(gold, [0, -.156, 0], [0, -.132, 0], .101, .104, 7);
    f.gem(plate ? iron : gold, [0, -.197, .083], [.016, .018, .013]);
  }
}

function leg(f: Forge, type: UnitType, p: Palette, shin: boolean) {
  const plate = plated.includes(type);
  const boot = type === 'spearman' ? p.paint : plate ? steel : type === 'spartan' ? bronze : brown;
  if (!shin) {
    f.rings([plate ? iron : p.dark, plate ? steel : p.cloth], [[-.473, .077, .073], [-.33, .089, .094], [.022, .114, .116]], 8);
    return;
  }
  f.oval(p.dark, [0, 0, 0], [.093, .092, .09]);
  f.rings([p.dark, boot, boot, plate ? gold : p.dark], [[-.449, .073, .065], [-.302, .078, .08], [-.145, .104, .095], [-.072, .112, .118], [-.041, .104, .1]], 7);
  if (type === 'spearman' || plate || type === 'legionary' || type === 'samurai') {
    f.hoop(gold, [0, -.008, .09], .089, .016, [1, 1.12, 1], undefined, 9);
    f.oval(plate ? steel : p.paint, [0, -.008, .089], [.089, .1, .051], undefined, 9);
    if (plate || type === 'samurai') f.box(gold, [0, -.245, .081], [.021, .197, .017], [.073, 0, 0]);
  } else {
    for (const y of [-.126, -.292]) f.rod(type === 'spartan' ? gold : leather, [0, y, 0], [0, y + .032, 0], y < -.2 ? .091 : .115);
  }
}

export const lengths = { thigh: .451, shin: .45, upper: .341, lower: .34 };

export function createModel(type: UnitType, team: Team) {
  const spec = UNIT_SPECS[type];
  const p = palettes[team];
  const root = new THREE.Group();
  root.scale.setScalar(spec.scale);
  const body = branch(root);
  const hips = branch(body, 0, 1.022);
  const spine = branch(hips, 0, .082);
  const neck = branch(spine, 0, .565);
  const head = branch(neck, 0, .063);
  const id = `${team}:${type}`;
  part(hips, 'waist', `${id}:belt`, f => waist(f, type, p));
  part(spine, 'torso', `${id}:chest`, f => chest(f, type, p));
  part(neck, 'head', `${team}:neck`, f => f.rod(p.dark, [0, -.063, 0], [0, .132, 0], .089, .104));
  part(head, 'head', `${id}:helm`, f => helmet(f, type, p));
  const tuft = branch(head, 0, .394, -.007);
  if (type === 'knight') part(tuft, 'head', `${team}:feather`, f => plume(f, p));
  const cape = branch(spine, 0, .51, -.112);
  if (['knight', 'spartan', 'chieftain', 'musketeer', 'viking', 'samurai'].includes(type)) {
    part(cape, 'torso', `${id}:cape`, f => {
      const c = type === 'chieftain' ? fur : p.cloth;
      const len = type === 'samurai' ? .52 : .892;
      for (let i = 0; i < 8; i++) {
        const pt = (k: number, v: number): V3 => [(k - 4) * (.061 + v * .016), -len * v, -.039 - v * .154 - (k % 2) * .039];
        f.quad(c, pt(i, 0), pt(i + 1, 0), pt(i + 1, .963), pt(i, .963));
        f.quad(gold, pt(i, .963), pt(i + 1, .963), pt(i + 1, 1), pt(i, 1));
      }
    });
  }
  const eyes = branch(head, 0, .131, type === 'knight' ? .188 : .144);
  const pupils = branch(eyes);
  part(eyes, 'head', 'eyes', f => {
    for (const s of ribs) f.oval(0xfffcf5, [s * .065, 0, 0], [.047, .048, .045], undefined, 16);
  });
  part(pupils, 'head', 'pupils', f => {
    for (const s of ribs) {
      f.oval(0x0a1641, [s * .065, 0, .043], [.021, .022, .01], undefined, 12);
      f.oval(0xffffff, [s * .065 + .006, .009, .052], [.005, .005, .003]);
    }
  });

  function pair(side: Side) {
    const s = sign(side);
    const shoulder = branch(spine, s * .27, .469);
    const elbow = branch(shoulder, 0, -lengths.upper);
    const hand = branch(elbow, 0, -lengths.lower);
    const hip = branch(hips, s * .11, -.033);
    const knee = branch(hip, 0, -lengths.thigh);
    const foot = branch(knee, 0, -lengths.shin);
    const plate = plated.includes(type);
    part(shoulder, `arm${side}`, `${id}:sleeve:${side}`, f => upperArm(f, type, p, s));
    part(elbow, `fore${side}`, `${id}:bracer`, f => bracer(f, type, p));
    part(hand, `fore${side}`, `hand:${plate}:${side}`, f => {
      f.oval(plate ? steel : leather, [0, 0, 0], [.083, .094, .093], undefined, 7);
      f.gem(plate ? iron : leather, [-s * .044, .03, .033], [.053, .056, .056]);
      f.gem(plate ? steel : 0xb15a3c, [0, -.015, .043], [.079, .07, .057]);
    });
    part(hip, `leg${side}`, `${id}:leg`, f => leg(f, type, p, false));
    part(knee, `shin${side}`, `${id}:boot`, f => leg(f, type, p, true));
    part(foot, `shin${side}`, `${id}:shoe`, f => {
      const c = plate ? steel : type === 'spearman' ? p.paint : leather;
      f.rings([plate ? mail : type === 'spearman' ? p.dark : brown, c, c], [
        [-.09, .104, .182, 0, .081], [-.045, .104, .182, 0, .081], [.018, .091, .126, 0, .033], [.093, .077, .078],
      ], 8, PI / 8);
    });
    return { shoulder, elbow, hand, hip, knee, foot };
  }
  const L = pair('L'), R = pair('R');
  const gear = spec.gear, weapon: Weapon = WEAPONS[gear];
  const main = makeWeapon(gear === 'bow' ? L.hand : R.hand, gear);
  const off = spec.shield ? makeShield(L.hand, team, type) : gear === 'twin' ? makeWeapon(L.hand, gear) : null;
  const backup = spec.sidearm ? makeWeapon(R.hand, spec.sidearm) : null;
  if (backup) backup.visible = false;
  const pilum = type === 'legionary' ? missile(R.hand, 'pilum', team) : null;
  if (pilum) pilum.visible = false;
  const ammo = weapon.projectile && weapon.projectile !== 'ball' ? missile(main, weapon.projectile, team) : null;
  const strings = ammo ? ribs.map(() => part(main, 'string', 'string', f => f.rod(ivory, [0, -.5, 0], [0, .5, 0], .005, .005, 4))) : [];
  return { root, body, hips, spine, neck, head, eyes, pupils, tuft, cape, L, R, main, off, backup, pilum, ammo, strings };
}

export type Model = ReturnType<typeof createModel>;