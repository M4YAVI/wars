export const UNIT_TYPES = [
  'spearman', 'knight', 'archer',
  'samurai', 'viking', 'legionary',
  'spartan', 'berserker', 'musketeer',
  'jaguar', 'arbalist', 'halberdier',
  'axeman', 'swordsman', 'chieftain',
] as const;

export type UnitType = typeof UNIT_TYPES[number];
export type Team = 'blue' | 'red';
export type Composition = Record<UnitType, number>;
export type Projectile = 'arrow' | 'bolt' | 'ball' | 'pilum';
export type Swing = 'thrust' | 'cut' | 'overhead' | 'bash' | 'punch';
export type SoundKind = 'swing' | 'flesh' | 'clang' | 'bow' | 'thud' | 'shield' | 'smash' | 'shot' | 'spring' | 'horn' | 'step';
export type DamageType = 'pierce' | 'edge' | 'blunt';
export const ZONES = ['head', 'torso', 'waist', 'armR', 'armL', 'foreR', 'foreL', 'legR', 'legL', 'shinR', 'shinL'] as const;
export type Zone = typeof ZONES[number];
export type LimbId = Exclude<Zone, 'torso'>;
export const ZONE_NAMES: Record<Zone, string> = {
  head: 'Head', torso: 'Chest', waist: 'Waist', armR: 'Right arm', armL: 'Left arm',
  foreR: 'R. forearm', foreL: 'L. forearm', legR: 'Right leg', legL: 'Left leg', shinR: 'Right shin', shinL: 'Left shin',
};

export interface Weapon {
  name: string;
  kind: DamageType;
  // Extents of the striking surface measured from the grip.
  start: number;
  tip: number;
  damage: number;
  penetration: number;
  duration: number;
  cost: number;
  swings: Swing[];
  twoHands?: boolean;
  projectile?: Projectile;
}

export const WEAPONS = {
  spear: { name: 'War spear', kind: 'pierce', start: 1.14, tip: 1.434, damage: 37, penetration: .48, duration: .95, cost: 19, swings: ['thrust'], twoHands: true },
  sword: { name: 'Longsword', kind: 'edge', start: .28, tip: 1.09, damage: 41, penetration: .33, duration: 1, cost: 23, swings: ['overhead', 'cut', 'thrust'] },
  bow: { name: 'Longbow', kind: 'pierce', start: 0, tip: 0, damage: 34, penetration: .28, duration: 1.72, cost: 15, swings: [], twoHands: true, projectile: 'arrow' },
  katana: { name: 'Katana', kind: 'edge', start: .26, tip: 1.14, damage: 40, penetration: .29, duration: .77, cost: 18, swings: ['cut', 'overhead', 'thrust', 'cut'], twoHands: true },
  viking: { name: 'Bearded axe', kind: 'edge', start: .49, tip: .83, damage: 43, penetration: .43, duration: 1.02, cost: 24, swings: ['cut', 'overhead'] },
  gladius: { name: 'Gladius', kind: 'edge', start: .22, tip: .78, damage: 34, penetration: .4, duration: .81, cost: 17, swings: ['thrust', 'cut', 'thrust'] },
  dory: { name: 'Dory spear', kind: 'pierce', start: 1.13, tip: 1.41, damage: 34, penetration: .44, duration: 1.1, cost: 22, swings: ['thrust'] },
  twin: { name: 'Twin axes', kind: 'edge', start: .35, tip: .67, damage: 30, penetration: .33, duration: .63, cost: 15, swings: ['cut', 'overhead'] },
  musket: { name: 'Matchlock musket', kind: 'pierce', start: 0, tip: 0, damage: 80, penetration: .88, duration: 3.75, cost: 23, swings: [], twoHands: true, projectile: 'ball' },
  obsidian: { name: 'Macuahuitl', kind: 'edge', start: .34, tip: 1.02, damage: 43, penetration: .18, duration: .88, cost: 21, swings: ['cut', 'overhead'] },
  crossbow: { name: 'Steel crossbow', kind: 'pierce', start: 0, tip: 0, damage: 56, penetration: .69, duration: 2.72, cost: 22, swings: [], twoHands: true, projectile: 'bolt' },
  halberd: { name: 'Halberd', kind: 'edge', start: .86, tip: 1.46, damage: 51, penetration: .6, duration: 1.32, cost: 31, swings: ['thrust', 'overhead', 'cut'], twoHands: true },
  dane: { name: 'Dane axe', kind: 'edge', start: .87, tip: 1.24, damage: 57, penetration: .62, duration: 1.25, cost: 31, swings: ['overhead', 'cut'], twoHands: true },
  arming: { name: 'Arming sword', kind: 'edge', start: .25, tip: .95, damage: 33, penetration: .29, duration: .84, cost: 17, swings: ['cut', 'thrust', 'overhead'] },
  maul: { name: 'War hammer', kind: 'blunt', start: .92, tip: 1.27, damage: 63, penetration: .71, duration: 1.43, cost: 38, swings: ['overhead', 'cut'], twoHands: true },
  knife: { name: 'Dagger', kind: 'edge', start: .11, tip: .51, damage: 23, penetration: .28, duration: .69, cost: 13, swings: ['thrust', 'cut'] },
  rapier: { name: 'Rapier', kind: 'pierce', start: .45, tip: 1.11, damage: 31, penetration: .39, duration: .8, cost: 16, swings: ['thrust'] },
  fists: { name: 'Unarmed', kind: 'blunt', start: 0, tip: .1, damage: 11, penetration: .05, duration: .6, cost: 10, swings: ['punch'] },
} satisfies Record<string, Weapon>;
export type Gear = keyof typeof WEAPONS;

export const SHOTS: Record<Projectile, { name: string; speed: number; spread: number; release: number }> = {
  arrow: { name: 'Arrow', speed: 22, spread: .028, release: .67 },
  bolt: { name: 'Bolt', speed: 34, spread: .019, release: .35 },
  ball: { name: 'Musket ball', speed: 78, spread: .026, release: .24 },
  pilum: { name: 'Pilum', speed: 15, spread: .036, release: .5 },
};

export interface UnitSpec {
  name: string;
  role: string;
  era: string;
  description: string;
  gear: Gear;
  sidearm?: Gear;
  shield?: string;
  strength?: number;
  hp: number;
  scale: number;
  speed: number;
  mass: number;
  armor: { torso: number; head: number; limb: number };
}

export const UNIT_SPECS: Record<UnitType, UnitSpec> = {
  spearman: {
    name: 'Spearman', role: 'Line infantry', era: 'Medieval Europe', gear: 'spear',
    description: 'Braces a long spear with both hands. Steps back between thrusts to keep faster opponents at the point.',
    hp: 110, scale: 1, speed: 3.5, mass: 78, armor: { torso: .38, head: .46, limb: .15 },
  },
  knight: {
    name: 'Knight', role: 'Heavy infantry', era: 'High Middle Ages', gear: 'sword', shield: 'Heater shield', strength: 130,
    description: 'Plate armor softens glancing hits. A raised shield covers the chest but leaves the legs exposed.',
    hp: 185, scale: 1.07, speed: 2.68, mass: 110, armor: { torso: .7, head: .73, limb: .54 },
  },
  archer: {
    name: 'Archer', role: 'Skirmisher', era: 'Medieval England', gear: 'bow', sidearm: 'knife',
    description: 'Leads moving targets and sends arrows in an arc over the front rank. Switches to a dagger at close range.',
    hp: 82, scale: .97, speed: 3.96, mass: 63, armor: { torso: .16, head: .1, limb: .07 },
  },
  samurai: {
    name: 'Samurai', role: 'Duelist', era: 'Sengoku Japan', gear: 'katana',
    description: 'Follows a sweeping cut with a quick overhead strike. A two-handed guard can turn an incoming blade aside.',
    hp: 126, scale: 1, speed: 3.78, mass: 82, armor: { torso: .5, head: .52, limb: .27 },
  },
  viking: {
    name: 'Viking', role: 'Raider', era: 'Viking Age Scandinavia', gear: 'viking', shield: 'Wooden round shield', strength: 84,
    description: 'Charges behind a painted round shield. The hooked axe is particularly effective at breaking a guard.',
    hp: 125, scale: 1.04, speed: 3.55, mass: 89, armor: { torso: .29, head: .4, limb: .13 },
  },
  legionary: {
    name: 'Legionary', role: 'Heavy infantry', era: 'Imperial Rome', gear: 'gladius', shield: 'Scutum', strength: 116,
    description: 'Opens with a single thrown pilum, then fights up close with a short sword and a tall shield. The pilum strains enemy shields.',
    hp: 136, scale: 1, speed: 3.07, mass: 93, armor: { torso: .58, head: .52, limb: .21 },
  },
  spartan: {
    name: 'Spartan', role: 'Hoplite', era: 'Classical Greece', gear: 'dory', shield: 'Aspis', strength: 100,
    description: 'Thrusts a dory past the rim of a broad bronze shield. The reach advantage disappears if an enemy gets inside the point.',
    hp: 131, scale: 1.02, speed: 3.22, mass: 97, armor: { torso: .45, head: .59, limb: .17 },
  },
  berserker: {
    name: 'Berserker', role: 'Shock infantry', era: 'Norse sagas', gear: 'twin',
    description: 'Rushes forward with alternating axes. Can keep swinging with either hand, but has little protection against arrows.',
    hp: 112, scale: 1.05, speed: 4.4, mass: 85, armor: { torso: .13, head: .14, limb: .04 },
  },
  musketeer: {
    name: 'Musketeer', role: 'Marksman', era: '17th-century Europe', gear: 'musket', sidearm: 'rapier',
    description: 'Fires a powerful shot through plate. The long reload gives enemies time to close in, forcing a switch to the rapier.',
    hp: 90, scale: 1, speed: 3.25, mass: 70, armor: { torso: .17, head: .06, limb: .06 },
  },
  jaguar: {
    name: 'Jaguar', role: 'Elite infantry', era: 'Mexica Empire', gear: 'obsidian', shield: 'Chimalli', strength: 61,
    description: 'Carries a feathered shield and a macuahuitl lined with obsidian blades. Fast and deadly against lightly armored units.',
    hp: 107, scale: .99, speed: 4.15, mass: 72, armor: { torso: .24, head: .21, limb: .1 },
  },
  arbalist: {
    name: 'Arbalist', role: 'Crossbowman', era: 'Late medieval Italy', gear: 'crossbow', sidearm: 'arming',
    description: 'Accurate steel crossbow bolts can pierce armor. Stops to span the bow between shots and draws a sword if cornered.',
    hp: 98, scale: .99, speed: 3.13, mass: 77, armor: { torso: .35, head: .43, limb: .13 },
  },
  halberdier: {
    name: 'Halberdier', role: 'Polearm infantry', era: 'Swiss Confederacy', gear: 'halberd',
    description: 'Uses the steel spike for thrusts and the axe head for wide cuts. Needs open space to finish a full swing.',
    hp: 122, scale: 1.04, speed: 3.1, mass: 90, armor: { torso: .53, head: .52, limb: .24 },
  },
  axeman: {
    name: 'Axeman', role: 'Guard breaker', era: 'Anglo-Saxon England', gear: 'dane',
    description: 'Commits both hands to long, heavy blows. A clean hit with the axe head deals more damage than the wooden haft.',
    hp: 135, scale: 1.06, speed: 3.32, mass: 91, armor: { torso: .29, head: .39, limb: .12 },
  },
  swordsman: {
    name: 'Swordsman', role: 'Shield infantry', era: 'Medieval Europe', gear: 'arming', shield: 'Round shield', strength: 78,
    description: 'Mixes quick slashes and thrusts. Protects the sword arm with a round shield between attacks.',
    hp: 120, scale: 1, speed: 3.68, mass: 81, armor: { torso: .4, head: .38, limb: .22 },
  },
  chieftain: {
    name: 'Chieftain', role: 'Heavy crusher', era: 'Northern folklore', gear: 'maul',
    description: 'Swings a massive hammer. The blunt head dents armor and can knock a lighter fighter off their feet. Slow to recover.',
    hp: 218, scale: 1.16, speed: 2.49, mass: 127, armor: { torso: .45, head: .44, limb: .25 },
  },
};

export function army(partial: Partial<Composition> = {}): Composition {
  return Object.fromEntries(UNIT_TYPES.map(type => [type, partial[type] ?? 0])) as Composition;
}
export const compTotal = (c: Composition) => UNIT_TYPES.reduce((sum, type) => sum + c[type], 0);
export const MAX_ARMY = 32;
export const PRESETS = [
  { name: 'Across the ages', blue: army({ knight: 2, samurai: 2, spearman: 2, archer: 2, legionary: 2 }), red: army({ viking: 2, spartan: 2, jaguar: 2, musketeer: 2, halberdier: 2 }) },
  { name: 'Rome vs Sparta', blue: army({ legionary: 8, archer: 2 }), red: army({ spartan: 9, spearman: 3 }) },
  { name: 'Steel vs powder', blue: army({ samurai: 6, halberdier: 3, archer: 3 }), red: army({ musketeer: 7, swordsman: 5 }) },
  { name: 'Balanced battle', blue: army({ spearman: 3, knight: 2, archer: 3, swordsman: 2, axeman: 1, chieftain: 1 }), red: army({ spearman: 3, knight: 2, archer: 3, swordsman: 2, axeman: 1, chieftain: 1 }) },
  { name: 'Shields vs axes', blue: army({ spearman: 5, knight: 3, archer: 2, swordsman: 2 }), red: army({ archer: 1, axeman: 5, berserker: 4, chieftain: 2 }) },
  { name: 'Knights vs bows', blue: army({ knight: 7, chieftain: 1 }), red: army({ spearman: 3, archer: 11 }) },
  { name: 'Total war', blue: army({ ...Object.fromEntries(UNIT_TYPES.map(t => [t, 1])), knight: 3, spearman: 4 }), red: army({ ...Object.fromEntries(UNIT_TYPES.map(t => [t, 1])), viking: 3, spartan: 4 }) },
];