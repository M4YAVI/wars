import {
  bronze, brown, fur, gold, ink, iron, ivory, leather, mail, pale, silver, steel, tan,
  type Forge, type Palette, type V2, type V3,
} from './forge';
import type { UnitType } from './units';

const sides = [-1, 1];
const PI = Math.PI;

function dome(f: Forge, color: number, trim: number, top = .357) {
  f.rings([trim, color, color, color], [
    [.176, .186, .2, -.018], [.202, .184, .196, -.017], [.258, .169, .178],
    [top - .033, .106, .123], [top, .028, .038],
  ], 10);
  for (const s of sides) f.gem(trim, [s * .11, .19, .162], [.012, .012, .012]);
}

function guards(f: Forge, color: number, trim: number, nasal = true) {
  f.box(color, [0, .082, -.114], [.266, .24, .119]);
  for (const s of sides) {
    const turn: V3 = [0, s * .39, 0];
    const plate: V2[] = [[-.023 * s, .19], [.022 * s, .19], [.03 * s, -.039], [-.055 * s, -.038], [-.057 * s, .083], [-.021 * s, .095]];
    f.plate(color, plate, [s * .132, 0, .075], .139, turn, .004);
    f.box(color, [s * .141, .07, -.02], [.056, .22, .184]);
    f.path(trim, [[s * .138, .18, .143], [s * .138, .093, .143], [s * .092, .081, .164], [s * .093, -.035, .164], [s * .17, -.035, .13]], .01);
    f.box(trim, [s * .158, -.035, -.01], [.031, .016, .268]);
  }
  if (nasal) {
    f.rings([gold, trim, trim], [[.054, .012, .012, 0, .199], [.067, .031, .024, 0, .202], [.19, .027, .021, 0, .204], [.224, .018, .017, 0, .189]], 4);
    f.gem(trim, [0, .197, .206], [.031, .024, .024]);
  }
}

function beard(f: Forge, color: number, light: number, length: number) {
  f.rings([color, color, light], [[-length, .046, .04, 0, .125], [-length * .55, .118, .077, 0, .099], [.046, .145, .101, .026, .074], [.078, .13, .076, .031, .09]], 9);
  for (const s of sides) {
    f.oval(light, [.056 * s, .041, .161], [.077, .032, .034], [0, 0, -.37 * s]);
    f.rod(color, [.117 * s, .101, .095], [.091 * s, -.062, .128], .043, .029);
    f.rod(light, [.077 * s, .014, .154], [.046 * s, -length, .151], .04, .011);
  }
}

function crest(f: Forge, color: number, dark: number, along = true) {
  const segments = 13;
  for (let i = 0; i < segments; i++) {
    const a = -.94 + i * 2.29 / (segments - 1);
    const pos = (rad: number, y: number): V3 => [along ? 0 : rad * Math.sin(a), y + Math.cos(a) * rad, along ? -rad * Math.sin(a) : 0];
    const r: V3 = along ? [-a, 0, 0] : [0, 0, -a];
    f.box(bronze, pos(.196, .181), along ? [.073, .046, .046] : [.046, .046, .073], r);
    f.box(i % 3 === 0 ? dark : color, pos(.275, .181), along ? [.078, .126, .064] : [.064, .126, .078], r);
  }
}

function animal(f: Forge, jaguar: boolean, p: Palette) {
  const base = jaguar ? 0xffb22e : 0x81513a;
  const shaded = jaguar ? 0xc67620 : 0x422539;
  const spot = jaguar ? 0x5f3522 : 0x372338;
  f.oval(base, [0, .236, -.018], [.219, .166, .222], undefined, 10);
  f.oval(shaded, [0, .057, -.092], [.192, .165, .16]);
  for (const s of sides) {
    f.oval(base, [s * .16, .068, .007], [.061, .165, .112], [0, 0, -s * .07]);
    f.oval(base, [s * .149, .35, -.01], [.077, .079, .046]);
    f.oval(spot, [s * .152, .36, .023], [.043, .047, .021]);
    f.oval(spot, [s * .081, .291, .159], [.042, .019, .023], [0, s * .27, s * .33]);
    f.gem(jaguar ? pale : gold, [s * .072, .288, .18], [.015, .008, .009]);
    f.oval(jaguar ? ivory : tan, [s * .041, .231, .188], [.069, .042, .061]);
    f.rod(ivory, [s * .115, .215, .17], [s * .126, .115, .172], .025, .002);
    if (jaguar) {
      for (let i = 0; i < 6; i++) {
        f.gem(spot, [s * (.136 + (i % 2) * .044), .175 + i * .024, .14 - (i % 2) * .054], [.022, .018, .02]);
      }
      f.oval(gold, [s * .181, .017, .112], [.044, .044, .022]);
      f.gem(0x00a69e, [s * .181, .017, .13], [.026, .026, .018]);
    } else {
      for (let i = 0; i < 3; i++) f.rod(i % 2 ? base : fur, [s * .174, .122, .04 - .037 * i], [s * (.204 + i * .017), -.054, .065 - i * .067], .058, .004, 5);
    }
  }
  f.gem(ink, [0, .254, .235], [.053, .03, .031]);
  if (jaguar) {
    for (let i = -3; i < 4; i++) {
      f.oval([0x1fc8bd, 0x126774, p.bright][(i + 3) % 3], [i * .062, .445 - Math.abs(i) * .023, -.14], [.045, .135, .022], [-.54, 0, -i * .204]);
    }
  } else beard(f, 0x623333, 0x9a5033, .116);
}

export function helmet(f: Forge, type: UnitType, p: Palette) {
  f.rings([p.dark, p.body, p.body], [[-.025, .091, .103], [.04, .134, .139], [.18, .15, .155], [.241, .124, .13]], 10);
  switch (type) {
    case 'spearman':
      guards(f, p.paint, gold);
      dome(f, p.paint, gold);
      f.rings([bronze, gold], [[.181, .193, .205, -.018], [.189, .194, .206, -.018], [.207, .186, .199, -.014]], 10);
      break;
    case 'knight': {
      f.rings([gold, iron, steel, steel, silver], [[-.034, .18, .17, .01], [-.014, .193, .204], [.048, .194, .206], [.078, .188, .19], [.087, .182, .188], [.091, .151, .164]], 10);
      f.rings([mail, steel, silver, iron], [[.164, .203, .21, -.018], [.186, .207, .221, -.019], [.295, .195, .207], [.346, .131, .134], [.365, .036, .045]], 10);
      f.box(gold, [0, .134, .217], [.031, .304, .028]);
      f.path(gold, [[-.185, .193, .099], [-.12, .2, .19], [0, .217, .224], [.12, .2, .19], [.185, .193, .099]], .015);
      for (const s of sides) {
        f.box(iron, [s * .15, .114, -.016], [.057, .181, .245]);
        f.rod(gold, [s * .151, .207, 0], [s * .22, .207, 0], .053);
        for (let k = 0; k < 3; k++) f.box(ink, [s * (.044 + k * .032), .025, .2 - .011 * k], [.013, .059, .019], [0, s * .29, 0]);
      }
      f.rod(gold, [0, .341, 0], [0, .412, 0], .052, .043);
      break;
    }
    case 'archer': {
      f.oval(p.dark, [0, .162, -.065], [.206, .211, .195], [.21, 0, 0], 10);
      f.rings([p.paint, p.cloth], [[.16, .206, .211, -.064, -.011], [.293, .151, .166, -.022, -.041], [.404, .035, .051, 0, -.129]], 10);
      f.path(p.bright, [[-.191, .165, .074], [-.12, .19, .162], [0, .224, .211], [.12, .19, .162], [.191, .165, .074]], .028);
      for (const s of sides) {
        f.oval(p.paint, [s * .161, .07, .033], [.048, .153, .118], [0, s * .114, s * .128]);
        f.path(p.bright, [[s * .137, .19, .136], [s * .136, .042, .13], [s * .058, -.033, .156]], .02);
      }
      f.rings([p.dark, p.cloth], [[-.042, .152, .151], [.034, .149, .161], [.091, .151, .17, .03]], 9);
      f.oval(ivory, [-.179, .304, -.12], [.04, .152, .02], [-.62, 0, .31]);
      f.gem(gold, [-.144, .195, .137], [.035, .033, .026]);
      break;
    }
    case 'samurai': {
      for (let i = 0; i < 4; i++) {
        const w = .252 - i * .013;
        const h = -.054 + .062 * i;
        f.rings([gold, ink], [[h, w, .216, 0, -.122], [h + .011, w, .217, 0, -.122], [h + .076, w - .032, .184, 0, -.122]], 10);
        for (const s of sides) f.box(p.bright, [.197 * s - i * .011 * s, h + .031, .017], [.059, .017, .042], [0, .64 * s, 0]);
      }
      dome(f, ink, bronze);
      f.rings([gold, ink], [[.172, .219, .233, -.023], [.184, .22, .239, -.023], [.215, .173, .184]], 10);
      f.rings([ink, p.dark], [[-.056, .081, .094, 0, .052], [.014, .148, .168], [.083, .14, .173, .019]], 8);
      for (const s of sides) {
        f.plate(gold, [[0, 0], [s * .054, -.027], [s * .198, .088], [s * .272, .274], [s * .157, .134]], [0, .228, .219], .016, [0, s * .23, 0], .004);
        f.box(gold, [s * .059, .026, .157], [.069, .013, .019], [0, .4 * s, .29 * s]);
      }
      f.gem(pale, [0, .246, .235], [.052, .061, .038]);
      break;
    }
    case 'legionary':
      guards(f, steel, bronze, false);
      dome(f, steel, bronze);
      f.rings([bronze, gold], [[.173, .207, .242, -.016], [.192, .209, .243, -.013], [.204, .183, .206]], 10);
      f.rod(gold, [0, .33, .003], [0, .405, .003], .031);
      for (const s of sides) f.rod(gold, [s * .15, .083, 0], [s * .202, .083, 0], .05);
      crest(f, 0xf23d2d, 0xba2335, false);
      break;
    case 'spartan':
      guards(f, 0xe69a34, pale);
      dome(f, gold, bronze);
      for (const s of sides) {
        f.plate(0xec9e34, [[s * .108, .076], [s * .056, -.058], [s * .16, -.014], [s * .164, .114]], [0, 0, .171], .035, [0, s * .23, 0]);
        f.rod(bronze, [s * .027, .183, .212], [s * .153, .226, .116], .019, .024);
      }
      crest(f, p.cloth, p.dark);
      break;
    case 'viking':
      dome(f, iron, bronze, .38);
      guards(f, leather, bronze);
      f.path(gold, [[0, .23, .19], [0, .292, .155], [0, .382, .03], [0, .38, -.035], [0, .255, -.185]], .019);
      for (const s of sides) f.hoop(bronze, [s * .069, .133, .181], .067, .011, [1, .76, 1], [0, s * .25, .15 * s]);
      beard(f, 0xac4821, 0xea782b, .144);
      for (const s of sides) f.rod(gold, [s * .051, -.091, .155], [s * .047, -.113, .155], .021);
      break;
    case 'berserker':
    case 'jaguar':
      animal(f, type === 'jaguar', p);
      break;
    case 'musketeer':
      f.oval(fur, [0, .095, -.093], [.183, .188, .136]);
      f.rings([brown, gold, leather], [[.169, .323, .298, -.028], [.19, .337, .295, -.028], [.197, .323, .297, -.025], [.22, .189, .205]], 12);
      f.rings([p.cloth, brown, leather], [[.192, .196, .19], [.265, .18, .176], [.343, .156, .16], [.352, .144, .142]], 10);
      f.box(gold, [.042, .237, .18], [.076, .052, .018]);
      for (let i = 0; i < 8; i++) {
        f.oval(i % 2 ? pale : ivory, [-.181 - i * .026, .239 + .034 * i, .07 - i * .03], [.064 - i * .004, .088, .03], [-.4, 0, i * .182]);
      }
      for (const s of sides) f.rod(fur, [s * .01, .041, .157], [s * .107, .01, .136], .02, .008);
      f.gem(fur, [0, -.012, .125], [.06, .066, .049]);
      break;
    case 'arbalist':
      f.oval(mail, [0, .098, -.036], [.187, .205, .157]);
      dome(f, 0x667893, iron, .327);
      f.rings([bronze, leather], [[.154, .188, .221, -.028], [.179, .19, .226, -.026], [.214, .176, .181]], 10);
      for (const s of sides) {
        f.box(mail, [s * .142, .051, .022], [.049, .23, .15]);
        f.gem(gold, [s * .14, .199, .134], [.021, .021, .021]);
      }
      f.rings([p.dark, p.paint], [[-.066, .162, .145], [.025, .159, .17], [.071, .161, .182, .02]], 9);
      f.rod(bronze, [0, .31, 0], [0, .379, 0], .041, .003);
      break;
    case 'halberdier':
      dome(f, steel, gold, .385);
      f.rings([bronze, silver], [[.142, .226, .259, -.06], [.161, .231, .262, -.058], [.206, .178, .19, -.022]], 10);
      f.box(iron, [0, .074, -.13], [.29, .205, .115]);
      f.oval(iron, [0, .323, -.013], [.033, .116, .173], [-.3, 0, 0]);
      f.oval(p.bright, [.169, .369, -.061], [.069, .185, .041], [-.72, 0, -.83]);
      f.oval(0xffac32, [.149, .346, -.064], [.064, .176, .052], [-.52, 0, -.37]);
      for (const s of sides) f.oval(fur, [s * .055, .043, .149], [.065, .027, .031], [0, 0, -.32 * s]);
      break;
    case 'axeman':
      guards(f, mail, iron);
      dome(f, iron, leather, .377);
      f.rod(steel, [0, .321, .009], [0, .404, .009], .041, .005);
      for (const s of sides) {
        f.rod(bronze, [s * .144, .235, 0], [s * .222, .218, 0], .084, .069);
        f.rod(ivory, [s * .195, .217, 0], [s * .314, .257, .015], .067, .045);
        f.rod(ivory, [s * .304, .244, .014], [s * .351, .389, .042], .047, .003);
      }
      beard(f, brown, fur, .107);
      break;
    case 'swordsman':
      dome(f, steel, iron, .338);
      f.rings([iron, steel, leather], [[.151, .274, .251, -.019], [.173, .281, .253, -.019], [.222, .181, .18], [.242, .177, .174]], 12);
      f.box(mail, [0, .072, -.106], [.312, .216, .125]);
      for (const s of sides) {
        f.rod(leather, [s * .145, .168, .059], [s * .097, -.015, .075], .022, .015);
        f.oval(gold, [s * .105, .227, .149], [.015, .015, .015]);
      }
      break;
    case 'chieftain':
      dome(f, mail, gold, .362);
      guards(f, bronze, gold, false);
      for (const s of sides) {
        f.rod(gold, [s * .144, .241, .002], [s * .24, .239, .02], .088, .08);
        f.rod(0xe7c486, [s * .223, .24, .02], [s * .326, .316, .027], .079, .057);
        f.rod(ivory, [s * .314, .293, .029], [s * .339, .493, .003], .061, .003);
      }
      for (let i = 0; i < 9; i++) {
        const a = i * PI * 2 / 9;
        f.rod(gold, [.178 * Math.sin(a), .19, .187 * Math.cos(a)], [.178 * Math.sin(a), i === 0 ? .382 : .304, .184 * Math.cos(a)], .056, .006, 4);
      }
      f.gem(0xef4640, [0, .238, .219], [.028, .038, .021]);
      beard(f, 0x38283a, 0x604044, .162);
  }
}

export function plume(f: Forge, p: Palette) {
  const pts: V3[] = [[0, 0, 0], [0, .093, -.054], [0, .119, -.149], [0, .094, -.226], [0, .04, -.296], [0, -.102, -.35], [0, -.21, -.357]];
  for (let i = 1; i < pts.length; i++) {
    f.rod(i < 4 ? p.bright : p.cloth, pts[i - 1], pts[i], .084 - .008 * i, .08 - .011 * i);
    f.oval(p.paint, pts[i - 1], [.077 - .008 * i, .069 - .006 * i, .07]);
  }
}