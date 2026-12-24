export const CLASSIC_UNITS = [
  'spearman', 'knight', 'archer',
  'samurai', 'viking', 'legionary',
  'spartan', 'berserker', 'musketeer',
  'jaguar', 'arbalist', 'halberdier',
  'axeman', 'swordsman', 'chieftain',
] as const;

export const UNIT_TYPES = [
  ...CLASSIC_UNITS,
  // More History & Royalty
  'mongol', 'king', 'farmer', 'pirate', 'pharaoh', 'ninja', 'gladiator',
  // Fantasy Heroes
  'valkyrie', 'paladin', 'wizard', 'witch', 'elf', 'dwarf',
  // Dragons, Demons, Undead, Monsters & Aliens
  'dragon', 'demon', 'zombie', 'reaper', 'giant', 'minotaur', 'werewolf', 'vampire', 'troll', 'skeleton', 'alien',
  // Modern, Cowboys, Generals & Sci-Fi
  'general', 'cowboy', 'ww2British', 'ww2German', 'cyborg',
  // Mounted Units (Horses & Elephants)
  'cavalry', 'horseArcher', 'elephant',
  // Ancient Siege Weapons
  'catapult', 'ballista', 'cannon',
] as const;

export type UnitType = typeof UNIT_TYPES[number];
export type UnitCategory = 'all' | 'history' | 'fantasy' | 'monsters' | 'modern' | 'mounts' | 'siege';
export const UNIT_CATEGORIES: { id: UnitCategory; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'history', label: 'History' },
  { id: 'fantasy', label: 'Fantasy' },
  { id: 'monsters', label: 'Beasts' },
  { id: 'modern', label: 'Guns' },
  { id: 'mounts', label: 'Mounts' },
  { id: 'siege', label: 'Siege' },
];

export type ArenaId = 'meadow' | 'fortress' | 'desert' | 'snow' | 'volcano' | 'trench';
export const ARENAS: { id: ArenaId; name: string; subtitle: string }[] = [
  { id: 'meadow', name: 'Castle Meadow', subtitle: 'Sunlit valley & hilltop keep' },
  { id: 'fortress', name: 'Stone Fortress', subtitle: 'Walled citadel courtyard & towers' },
  { id: 'desert', name: 'Desert Citadel', subtitle: 'Sandstone fort & scorching dunes' },
  { id: 'snow', name: 'Frozen Keep', subtitle: 'Glacial fortress & northern tundra' },
  { id: 'volcano', name: 'Obsidian Fort', subtitle: 'Lava rivers & dark basalt ramparts' },
  { id: 'trench', name: 'Warfront Bunker', subtitle: 'Concrete pillboxes & mud trenches' },
];

export type Team = 'blue' | 'red';
export type Composition = Record<UnitType, number>;
export type Projectile =
  | 'arrow' | 'bolt' | 'ball' | 'pilum'
  | 'fireball' | 'hex' | 'bullet' | 'plasma' | 'shuriken'
  | 'boulder' | 'harpoon' | 'cannonball' | 'dragonFlame';
export type Swing = 'thrust' | 'cut' | 'overhead' | 'bash' | 'punch';
export type SoundKind =
  | 'swing' | 'flesh' | 'clang' | 'bow' | 'thud' | 'shield' | 'smash'
  | 'shot' | 'spring' | 'horn' | 'step' | 'magic' | 'plasma' | 'cannon'
  | 'explosion' | 'roar' | 'hoof' | 'dash' | 'perfectDodge' | 'ult' | 'headshot';
export type DamageType = 'pierce' | 'edge' | 'blunt';
export const ZONES = ['head', 'torso', 'waist', 'armR', 'armL', 'foreR', 'foreL', 'legR', 'legL', 'shinR', 'shinL'] as const;
export type Zone = typeof ZONES[number];
export type LimbId = Exclude<Zone, 'torso'>;
export const ZONE_NAMES: Record<Zone, string> = {
  head: 'Head', torso: 'Chest', waist: 'Waist', armR: 'Right arm', armL: 'Left arm',
  foreR: 'R. forearm', foreL: 'L. forearm', legR: 'Right leg', legL: 'Left leg', shinR: 'Right shin', shinL: 'Left shin',
};
export const MOUNT_ZONES = [
  'mountHead', 'mountBody', 'mountTrunk', 'mountTail', 'mountWingL', 'mountWingR',
  'mountLegFL', 'mountLegFR', 'mountLegBL', 'mountLegBR',
] as const;
export type MountZone = typeof MOUNT_ZONES[number];
export const MOUNT_ZONE_NAMES: Record<MountZone, string> = {
  mountHead: 'Beast head', mountBody: 'Beast body', mountTrunk: 'Trunk', mountTail: 'Tail',
  mountWingL: 'Left wing', mountWingR: 'Right wing',
  mountLegFL: 'Front-left leg', mountLegFR: 'Front-right leg', mountLegBL: 'Back-left leg', mountLegBR: 'Back-right leg',
};
export const isMountZone = (z: string): z is MountZone => (MOUNT_ZONES as readonly string[]).includes(z);

export interface Weapon {
  name: string;
  kind: DamageType;
  start: number;
  tip: number;
  damage: number;
  penetration: number;
  duration: number;
  cost: number;
  swings: Swing[];
  twoHands?: boolean;
  projectile?: Projectile;
  splash?: number;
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
  // Expanded weapons
  ninjato: { name: 'Shinobi blade', kind: 'edge', start: .2, tip: .92, damage: 36, penetration: .36, duration: .62, cost: 14, swings: ['cut', 'thrust', 'overhead'], twoHands: false },
  trident: { name: 'Gladiator trident', kind: 'pierce', start: 1.05, tip: 1.48, damage: 42, penetration: .52, duration: .94, cost: 20, swings: ['thrust', 'cut'], twoHands: true },
  staff: { name: 'Fire staff', kind: 'blunt', start: 0, tip: 0, damage: 64, penetration: .75, duration: 1.95, cost: 20, swings: [], twoHands: true, projectile: 'fireball', splash: 2.3 },
  hexStaff: { name: 'Cursed staff', kind: 'pierce', start: 0, tip: 0, damage: 46, penetration: .68, duration: 1.38, cost: 16, swings: [], twoHands: true, projectile: 'hex', splash: 1.5 },
  elvenBow: { name: 'Elven recurve', kind: 'pierce', start: 0, tip: 0, damage: 38, penetration: .42, duration: 1.12, cost: 13, swings: [], twoHands: true, projectile: 'arrow' },
  dwarfAxe: { name: 'Runic battleaxe', kind: 'edge', start: .52, tip: .96, damage: 52, penetration: .58, duration: .98, cost: 22, swings: ['cut', 'overhead'] },
  labrys: { name: 'Minotaur labrys', kind: 'edge', start: .88, tip: 1.36, damage: 76, penetration: .66, duration: 1.24, cost: 30, swings: ['cut', 'overhead'], twoHands: true },
  claws: { name: 'Razor claws', kind: 'edge', start: .15, tip: .68, damage: 36, penetration: .38, duration: .54, cost: 12, swings: ['cut', 'overhead'] },
  bloodBlade: { name: 'Crimson sabre', kind: 'edge', start: .24, tip: 1.08, damage: 46, penetration: .42, duration: .72, cost: 15, swings: ['cut', 'thrust', 'overhead'] },
  club: { name: 'Spiked tree club', kind: 'blunt', start: .78, tip: 1.34, damage: 82, penetration: .72, duration: 1.46, cost: 34, swings: ['overhead', 'cut'], twoHands: true },
  scimitar: { name: 'Bone scimitar', kind: 'edge', start: .22, tip: .92, damage: 31, penetration: .27, duration: .76, cost: 13, swings: ['cut', 'overhead'] },
  plasmaRifle: { name: 'Plasma blaster', kind: 'pierce', start: 0, tip: 0, damage: 58, penetration: .84, duration: 1.18, cost: 16, swings: [], twoHands: true, projectile: 'plasma', splash: 1.1 },
  revolver: { name: 'Six-shooter', kind: 'pierce', start: 0, tip: 0, damage: 48, penetration: .76, duration: .88, cost: 13, swings: [], projectile: 'bullet' },
  enfield: { name: 'Lee-Enfield rifle', kind: 'pierce', start: 0, tip: 0, damage: 68, penetration: .86, duration: 1.45, cost: 16, swings: [], twoHands: true, projectile: 'bullet' },
  mp40: { name: 'MP40 SMG', kind: 'pierce', start: 0, tip: 0, damage: 36, penetration: .72, duration: .56, cost: 10, swings: [], twoHands: true, projectile: 'bullet' },
  lance: { name: 'Jousting lance', kind: 'pierce', start: 1.35, tip: 1.98, damage: 64, penetration: .65, duration: 1.05, cost: 22, swings: ['thrust'] },
  tusk: { name: 'Ivory tusks', kind: 'blunt', start: .95, tip: 1.75, damage: 95, penetration: .75, duration: 1.35, cost: 26, swings: ['overhead', 'cut'] },
  catapultArm: { name: 'Siege catapult', kind: 'blunt', start: 0, tip: 0, damage: 135, penetration: .92, duration: 3.8, cost: 20, swings: [], twoHands: true, projectile: 'boulder', splash: 3.6 },
  ballistaBow: { name: 'Heavy ballista', kind: 'pierce', start: 0, tip: 0, damage: 120, penetration: .95, duration: 2.9, cost: 18, swings: [], twoHands: true, projectile: 'harpoon' },
  cannonBarrel: { name: 'Siege cannon', kind: 'blunt', start: 0, tip: 0, damage: 155, penetration: .96, duration: 3.5, cost: 22, swings: [], twoHands: true, projectile: 'cannonball', splash: 3.1 },
  // Wave 2: Dragon, Demons, Zombies, Farmer, King, General, Valkyrie & Fan Favorites
  dragonBreath: { name: 'Dragonfire breath', kind: 'blunt', start: 0, tip: 0, damage: 125, penetration: .9, duration: 2.1, cost: 22, swings: [], projectile: 'dragonFlame', splash: 3.5 },
  hellBlade: { name: 'Hellfire greatsword', kind: 'edge', start: .32, tip: 1.42, damage: 78, penetration: .68, duration: 1.02, cost: 24, swings: ['cut', 'overhead', 'thrust'], twoHands: true },
  zombieClaws: { name: 'Rotting claws', kind: 'edge', start: .12, tip: .64, damage: 24, penetration: .22, duration: .72, cost: 10, swings: ['cut', 'overhead'] },
  pitchfork: { name: 'Iron pitchfork', kind: 'pierce', start: .95, tip: 1.42, damage: 26, penetration: .36, duration: .88, cost: 15, swings: ['thrust', 'overhead'], twoHands: true },
  royalSword: { name: 'Royal greatsword', kind: 'edge', start: .3, tip: 1.28, damage: 66, penetration: .56, duration: .94, cost: 22, swings: ['overhead', 'cut', 'thrust'], twoHands: true },
  officerPistol: { name: 'Officer pistol', kind: 'pierce', start: 0, tip: 0, damage: 54, penetration: .8, duration: .92, cost: 13, swings: [], projectile: 'bullet' },
  valkyrieSpear: { name: 'Valkyrie spear', kind: 'pierce', start: 1.08, tip: 1.54, damage: 56, penetration: .62, duration: .84, cost: 18, swings: ['thrust', 'cut'] },
  mongolSabre: { name: 'Khan sabre', kind: 'edge', start: .24, tip: 1.04, damage: 46, penetration: .44, duration: .76, cost: 17, swings: ['cut', 'overhead', 'thrust'] },
  cutlass: { name: 'Pirate cutlass', kind: 'edge', start: .22, tip: .92, damage: 39, penetration: .35, duration: .74, cost: 15, swings: ['cut', 'thrust'] },
  holyHammer: { name: 'Radiant warhammer', kind: 'blunt', start: .74, tip: 1.18, damage: 64, penetration: .68, duration: 1.08, cost: 24, swings: ['overhead', 'cut'] },
  khopesh: { name: 'Golden khopesh', kind: 'edge', start: .24, tip: .96, damage: 44, penetration: .42, duration: .78, cost: 16, swings: ['cut', 'overhead'] },
  laserCannon: { name: 'Cyber pulse rifle', kind: 'pierce', start: 0, tip: 0, damage: 48, penetration: .88, duration: .72, cost: 12, swings: [], twoHands: true, projectile: 'plasma', splash: .9 },
  scythe: { name: 'Soul scythe', kind: 'edge', start: .92, tip: 1.58, damage: 74, penetration: .72, duration: 1.04, cost: 22, swings: ['cut', 'overhead'], twoHands: true },
  stoneClub: { name: 'Colossal boulder club', kind: 'blunt', start: .88, tip: 1.48, damage: 112, penetration: .82, duration: 1.56, cost: 34, swings: ['overhead', 'cut'], twoHands: true },
} satisfies Record<string, Weapon>;
export type Gear = keyof typeof WEAPONS;

export const SHOTS: Record<Projectile, { name: string; speed: number; spread: number; release: number; gravity?: number }> = {
  arrow: { name: 'Arrow', speed: 22, spread: .028, release: .67 },
  bolt: { name: 'Bolt', speed: 34, spread: .019, release: .35 },
  ball: { name: 'Musket ball', speed: 78, spread: .026, release: .24 },
  pilum: { name: 'Pilum', speed: 15, spread: .036, release: .5 },
  fireball: { name: 'Fireball', speed: 24, spread: .018, release: .48, gravity: 2.2 },
  dragonFlame: { name: 'Dragonfire', speed: 29, spread: .022, release: .42, gravity: 1.4 },
  hex: { name: 'Hex orb', speed: 28, spread: .016, release: .44, gravity: .8 },
  bullet: { name: 'Rifle round', speed: 92, spread: .018, release: .22, gravity: 1.5 },
  plasma: { name: 'Plasma bolt', speed: 54, spread: .014, release: .26, gravity: .2 },
  shuriken: { name: 'Shuriken', speed: 27, spread: .024, release: .42, gravity: 3.2 },
  boulder: { name: 'Flaming boulder', speed: 17, spread: .035, release: .55, gravity: 9.81 },
  harpoon: { name: 'Ballista spear', speed: 46, spread: .012, release: .32, gravity: 4.5 },
  cannonball: { name: 'Cannonball', speed: 56, spread: .02, release: .25, gravity: 5.8 },
};

export interface UnitSpec {
  name: string;
  category: Exclude<UnitCategory, 'all'>;
  role: string;
  era: string;
  description: string;
  gear: Gear;
  sidearm?: Gear;
  shield?: string;
  strength?: number;
  hp: number;
  mountHp?: number;
  scale: number;
  speed: number;
  mass: number;
  armor: { torso: number; head: number; limb: number };
  mount?: 'horse' | 'elephant' | 'dragon';
  siege?: 'catapult' | 'ballista' | 'cannon';
  blood?: 'red' | 'green' | 'zombie' | 'demon' | 'none';
}

export const UNIT_SPECS: Record<UnitType, UnitSpec> = {
  spearman: {
    name: 'Spearman', category: 'history', role: 'Line infantry', era: 'Medieval Europe', gear: 'spear',
    description: 'Braces a long spear with both hands. Steps back between thrusts to keep faster opponents at the point.',
    hp: 110, scale: 1, speed: 3.5, mass: 78, armor: { torso: .38, head: .46, limb: .15 },
  },
  knight: {
    name: 'Knight', category: 'history', role: 'Heavy infantry', era: 'High Middle Ages', gear: 'sword', shield: 'Heater shield', strength: 130,
    description: 'Plate armor softens glancing hits. A raised shield covers the chest but leaves the legs exposed.',
    hp: 185, scale: 1.07, speed: 2.68, mass: 110, armor: { torso: .7, head: .73, limb: .54 },
  },
  archer: {
    name: 'Archer', category: 'history', role: 'Skirmisher', era: 'Medieval England', gear: 'bow', sidearm: 'knife',
    description: 'Leads moving targets and sends arrows in an arc over the front rank. Switches to a dagger at close range.',
    hp: 82, scale: .97, speed: 3.96, mass: 63, armor: { torso: .16, head: .1, limb: .07 },
  },
  samurai: {
    name: 'Samurai', category: 'history', role: 'Duelist', era: 'Sengoku Japan', gear: 'katana',
    description: 'Follows a sweeping cut with a quick overhead strike. A two-handed guard can turn an incoming blade aside.',
    hp: 126, scale: 1, speed: 3.78, mass: 82, armor: { torso: .5, head: .52, limb: .27 },
  },
  viking: {
    name: 'Viking', category: 'history', role: 'Raider', era: 'Viking Age Scandinavia', gear: 'viking', shield: 'Wooden round shield', strength: 84,
    description: 'Charges behind a painted round shield. The hooked axe is particularly effective at breaking a guard.',
    hp: 125, scale: 1.04, speed: 3.55, mass: 89, armor: { torso: .29, head: .4, limb: .13 },
  },
  legionary: {
    name: 'Legionary', category: 'history', role: 'Heavy infantry', era: 'Imperial Rome', gear: 'gladius', shield: 'Scutum', strength: 116,
    description: 'Opens with a single thrown pilum, then fights up close with a short sword and a tall shield. The pilum strains enemy shields.',
    hp: 136, scale: 1, speed: 3.07, mass: 93, armor: { torso: .58, head: .52, limb: .21 },
  },
  spartan: {
    name: 'Spartan', category: 'history', role: 'Hoplite', era: 'Classical Greece', gear: 'dory', shield: 'Aspis', strength: 100,
    description: 'Thrusts a dory past the rim of a broad bronze shield. The reach advantage disappears if an enemy gets inside the point.',
    hp: 131, scale: 1.02, speed: 3.22, mass: 97, armor: { torso: .45, head: .59, limb: .17 },
  },
  berserker: {
    name: 'Berserker', category: 'history', role: 'Shock infantry', era: 'Norse sagas', gear: 'twin',
    description: 'Rushes forward with alternating axes. Can keep swinging with either hand, but has little protection against arrows.',
    hp: 112, scale: 1.05, speed: 4.4, mass: 85, armor: { torso: .13, head: .14, limb: .04 },
  },
  musketeer: {
    name: 'Musketeer', category: 'history', role: 'Marksman', era: '17th-century Europe', gear: 'musket', sidearm: 'rapier',
    description: 'Fires a powerful shot through plate. The long reload gives enemies time to close in, forcing a switch to the rapier.',
    hp: 90, scale: 1, speed: 3.25, mass: 70, armor: { torso: .17, head: .06, limb: .06 },
  },
  jaguar: {
    name: 'Jaguar', category: 'history', role: 'Elite infantry', era: 'Mexica Empire', gear: 'obsidian', shield: 'Chimalli', strength: 61,
    description: 'Carries a feathered shield and a macuahuitl lined with obsidian blades. Fast and deadly against lightly armored units.',
    hp: 107, scale: .99, speed: 4.15, mass: 72, armor: { torso: .24, head: .21, limb: .1 },
  },
  arbalist: {
    name: 'Arbalist', category: 'history', role: 'Crossbowman', era: 'Late medieval Italy', gear: 'crossbow', sidearm: 'arming',
    description: 'Accurate steel crossbow bolts can pierce armor. Stops to span the bow between shots and draws a sword if cornered.',
    hp: 98, scale: .99, speed: 3.13, mass: 77, armor: { torso: .35, head: .43, limb: .13 },
  },
  halberdier: {
    name: 'Halberdier', category: 'history', role: 'Polearm infantry', era: 'Swiss Confederacy', gear: 'halberd',
    description: 'Uses the steel spike for thrusts and the axe head for wide cuts. Needs open space to finish a full swing.',
    hp: 122, scale: 1.04, speed: 3.1, mass: 90, armor: { torso: .53, head: .52, limb: .24 },
  },
  axeman: {
    name: 'Axeman', category: 'history', role: 'Guard breaker', era: 'Anglo-Saxon England', gear: 'dane',
    description: 'Commits both hands to long, heavy blows. A clean hit with the axe head deals more damage than the wooden haft.',
    hp: 135, scale: 1.06, speed: 3.32, mass: 91, armor: { torso: .29, head: .39, limb: .12 },
  },
  swordsman: {
    name: 'Swordsman', category: 'history', role: 'Shield infantry', era: 'Medieval Europe', gear: 'arming', shield: 'Round shield', strength: 78,
    description: 'Mixes quick slashes and thrusts. Protects the sword arm with a round shield between attacks.',
    hp: 120, scale: 1, speed: 3.68, mass: 81, armor: { torso: .4, head: .38, limb: .22 },
  },
  chieftain: {
    name: 'Chieftain', category: 'history', role: 'Heavy crusher', era: 'Northern folklore', gear: 'maul',
    description: 'Swings a massive hammer. The blunt head dents armor and can knock a lighter fighter off their feet. Slow to recover.',
    hp: 218, scale: 1.16, speed: 2.49, mass: 127, armor: { torso: .45, head: .44, limb: .25 },
  },

  // --- MORE HISTORICAL WARRIORS & ROYALTY ---
  mongol: {
    name: 'Mongol Khan', category: 'history', role: 'Steppe warlord', era: 'Mongol Empire', gear: 'mongolSabre', shield: 'Steppe shield', strength: 98,
    description: 'Fierce Mongol commander clad in gilded lamellar armor, carving through infantry with a curved Khan sabre.',
    hp: 162, scale: 1.04, speed: 3.85, mass: 94, armor: { torso: .54, head: .56, limb: .32 },
  },
  king: {
    name: 'King', category: 'history', role: 'Royal champion', era: 'Medieval Kingdom', gear: 'royalSword',
    description: 'Crowned sovereign in gilded royal plate and ermine cloak, cleaving ranks with a towering royal greatsword.',
    hp: 275, scale: 1.12, speed: 3.2, mass: 126, armor: { torso: .76, head: .65, limb: .62 },
  },
  farmer: {
    name: 'Farmer', category: 'history', role: 'Peasant militia', era: 'Countryside', gear: 'pitchfork',
    description: 'Humble village farmer wearing a straw sun hat and denim overalls, bravely defending the land with a pitchfork.',
    hp: 76, scale: .98, speed: 3.7, mass: 68, armor: { torso: .08, head: .05, limb: .04 },
  },
  pirate: {
    name: 'Pirate', category: 'history', role: 'Buccaneer', era: 'Golden Age of Piracy', gear: 'cutlass',
    description: 'Swashbuckling corsair in a tricorn hat and eyepatch slashing furiously with a curved boarding cutlass.',
    hp: 118, scale: 1, speed: 4.1, mass: 78, armor: { torso: .22, head: .15, limb: .1 },
  },
  pharaoh: {
    name: 'Pharaoh', category: 'history', role: 'Sun ruler', era: 'Ancient Egypt', gear: 'khopesh',
    description: 'Royal Egyptian war-pharaoh wearing a golden cobra Nemes headdress and wielding a razor-sharp khopesh.',
    hp: 168, scale: 1.04, speed: 3.6, mass: 88, armor: { torso: .46, head: .52, limb: .24 },
  },
  ninja: {
    name: 'Ninja', category: 'history', role: 'Shadow assassin', era: 'Feudal Japan', gear: 'ninjato',
    description: 'Opens with a razor-sharp throwing shuriken, then closes in at blinding speed with a rapid Shinobi blade.',
    hp: 102, scale: .96, speed: 4.85, mass: 64, armor: { torso: .18, head: .16, limb: .1 },
  },
  gladiator: {
    name: 'Gladiator', category: 'history', role: 'Arena champion', era: 'Roman Colosseum', gear: 'trident',
    description: 'Wields a gleaming bronze arena trident with wide lunging thrusts and armored shoulder guard.',
    hp: 148, scale: 1.05, speed: 3.65, mass: 92, armor: { torso: .34, head: .64, limb: .32 },
  },

  // --- FANTASY HEROES ---
  valkyrie: {
    name: 'Valkyrie', category: 'fantasy', role: 'Winged warrior', era: 'Norse Mythology', gear: 'valkyrieSpear', shield: 'Winged shield', strength: 132,
    description: 'Radiant winged Norse battle-maiden descending into combat with a gleaming spear and golden winged shield.',
    hp: 205, scale: 1.04, speed: 4.45, mass: 88, armor: { torso: .62, head: .64, limb: .46 },
  },
  paladin: {
    name: 'Paladin', category: 'fantasy', role: 'Holy crusader', era: 'High Fantasy', gear: 'holyHammer', shield: 'Sun tower shield', strength: 160,
    description: 'Unbreakable holy knight clad in golden plate carrying a radiant warhammer and massive tower shield.',
    hp: 255, scale: 1.1, speed: 2.95, mass: 124, armor: { torso: .78, head: .78, limb: .62 },
  },
  wizard: {
    name: 'Wizard', category: 'fantasy', role: 'Arcane caster', era: 'High Fantasy', gear: 'staff', sidearm: 'knife',
    description: 'Channels blazing fireballs from an enchanted staff that explode on impact, blasting entire clusters of foes.',
    hp: 105, scale: 1.01, speed: 3.18, mass: 68, armor: { torso: .18, head: .15, limb: .1 },
  },
  witch: {
    name: 'Witch', category: 'fantasy', role: 'Hex weaver', era: 'Dark Fantasy', gear: 'hexStaff', sidearm: 'knife',
    description: 'Fires rapid cursed hex orbs from a gnarled staff that erupt in violet arcane bursts.',
    hp: 96, scale: .97, speed: 3.55, mass: 62, armor: { torso: .15, head: .14, limb: .09 },
  },
  elf: {
    name: 'Elf Ranger', category: 'fantasy', role: 'Master archer', era: 'Sylvan Realm', gear: 'elvenBow', sidearm: 'sword',
    description: 'Graceful immortal marksman with a rapid-fire elven recurve bow and a gleaming longsword for close combat.',
    hp: 112, scale: 1.03, speed: 4.55, mass: 66, armor: { torso: .32, head: .22, limb: .2 },
  },
  dwarf: {
    name: 'Dwarf', category: 'fantasy', role: 'Ironbreaker', era: 'Mountain Hold', gear: 'dwarfAxe', shield: 'Runic shield', strength: 145,
    description: 'Stout, unyielding mountain warrior clad in thick runic plate. Carves through enemies with an enchanted battleaxe.',
    hp: 215, scale: .84, speed: 2.75, mass: 122, armor: { torso: .72, head: .75, limb: .58 },
  },

  // --- DRAGONS, DEMONS, UNDEAD, MONSTERS & ALIENS ---
  dragon: {
    name: 'Dragon', category: 'monsters', role: 'Apex wyrm', era: 'Ancient Legend', gear: 'dragonBreath', sidearm: 'claws',
    description: 'Colossal winged dragon unleashing explosive torrents of dragonfire across entire armies.',
    hp: 760, mountHp: 760, scale: 1.15, speed: 3.9, mass: 620, armor: { torso: .68, head: .66, limb: .58 }, mount: 'dragon', blood: 'demon',
  },
  demon: {
    name: 'Demon Lord', category: 'monsters', role: 'Infernal juggernaut', era: 'Underworld', gear: 'hellBlade',
    description: 'Towering horned demon with dark bat wings swinging a blazing hellfire greatsword.',
    hp: 340, scale: 1.26, speed: 3.65, mass: 165, armor: { torso: .54, head: .58, limb: .42 }, blood: 'demon',
  },
  zombie: {
    name: 'Zombie', category: 'monsters', role: 'Undead horde', era: 'Apocalypse', gear: 'zombieClaws',
    description: 'Relentless shambling corpse that lunges at the living with rotting claws in overwhelming numbers.',
    hp: 94, scale: .99, speed: 2.55, mass: 70, armor: { torso: .08, head: .05, limb: .05 }, blood: 'zombie',
  },
  reaper: {
    name: 'Grim Reaper', category: 'monsters', role: 'Death wraith', era: 'Dark Folklore', gear: 'scythe',
    description: 'Hooded harbinger of doom sweeping a gigantic curved soul scythe that cleaves armor and bone alike.',
    hp: 240, scale: 1.12, speed: 4.15, mass: 78, armor: { torso: .38, head: .35, limb: .25 }, blood: 'demon',
  },
  giant: {
    name: 'Giant', category: 'monsters', role: 'Colossal titan', era: 'Mythic Age', gear: 'stoneClub',
    description: 'Towering mountain giant slamming a massive boulder-studded club that sends whole squads flying.',
    hp: 520, scale: 1.56, speed: 2.35, mass: 360, armor: { torso: .46, head: .4, limb: .38 },
  },
  minotaur: {
    name: 'Minotaur', category: 'monsters', role: 'Labyrinth beast', era: 'Greek Mythology', gear: 'labrys',
    description: 'Towering bull-headed juggernaut swinging a colossal double-headed labrys that cleaves multiple warriors.',
    hp: 310, scale: 1.28, speed: 3.4, mass: 175, armor: { torso: .36, head: .48, limb: .25 },
  },
  werewolf: {
    name: 'Werewolf', category: 'monsters', role: 'Apex predator', era: 'Dark Folklore', gear: 'claws',
    description: 'Relentless lycanthrope tearing into battle at terrifying speed with rapid twin claw slashes.',
    hp: 195, scale: 1.12, speed: 5.1, mass: 108, armor: { torso: .22, head: .25, limb: .16 },
  },
  vampire: {
    name: 'Vampire', category: 'monsters', role: 'Night lord', era: 'Gothic Folklore', gear: 'bloodBlade',
    description: 'Aristocratic creature of the night striking with supernatural agility and a razor-edged crimson sabre.',
    hp: 175, scale: 1.04, speed: 4.5, mass: 80, armor: { torso: .35, head: .25, limb: .2 },
  },
  troll: {
    name: 'Cave Troll', category: 'monsters', role: 'Giant smasher', era: 'Nordic Folklore', gear: 'club',
    description: 'Hulking moss-skinned giant wielding an uprooted spiked tree trunk that sends soldiers flying.',
    hp: 360, scale: 1.36, speed: 2.45, mass: 220, armor: { torso: .42, head: .35, limb: .32 },
  },
  skeleton: {
    name: 'Skeleton', category: 'monsters', role: 'Undead warrior', era: 'Necromancy', gear: 'scimitar', shield: 'Bone buckler', strength: 52,
    description: 'Animated skeletal fighter armed with a rusted scimitar and buckler. Immune to bleeding.',
    hp: 88, scale: .98, speed: 3.65, mass: 52, armor: { torso: .14, head: .18, limb: .08 }, blood: 'none',
  },
  alien: {
    name: 'Alien', category: 'monsters', role: 'Star trooper', era: 'Deep Space', gear: 'plasmaRifle', sidearm: 'ninjato',
    description: 'Extraterrestrial invader equipped with a glowing plasma blaster that melts straight through medieval plate.',
    hp: 130, scale: 1.02, speed: 4.05, mass: 74, armor: { torso: .44, head: .46, limb: .3 }, blood: 'green',
  },

  // --- MODERN, COWBOYS, GENERALS & SCI-FI ---
  general: {
    name: 'General', category: 'modern', role: 'Army commander', era: 'Modern Warfare', gear: 'officerPistol', sidearm: 'bloodBlade',
    description: 'Decorated battlefield general in peaked officer cap and medals, firing crisp pistol shots and drawing a sabre up close.',
    hp: 165, scale: 1.04, speed: 3.65, mass: 86, armor: { torso: .36, head: .28, limb: .2 },
  },
  cowboy: {
    name: 'Cowboy', category: 'modern', role: 'Gunslinger', era: 'Wild West', gear: 'revolver', sidearm: 'knife',
    description: 'Quick-draw frontier outlaw firing rapid six-shooter rounds with lethal accuracy.',
    hp: 104, scale: 1, speed: 3.85, mass: 74, armor: { torso: .16, head: .12, limb: .08 },
  },
  ww2British: {
    name: 'British Tommy', category: 'modern', role: 'Allied rifleman', era: 'World War II', gear: 'enfield', sidearm: 'knife',
    description: 'WWII British infantryman in a steel Brodie helmet armed with a bolt-action Lee-Enfield rifle.',
    hp: 118, scale: 1, speed: 3.45, mass: 80, armor: { torso: .26, head: .58, limb: .12 },
  },
  ww2German: {
    name: 'Axis Trooper', category: 'modern', role: 'WWII stormtrooper', era: 'World War II', gear: 'mp40', sidearm: 'knife',
    description: 'WWII German infantryman wearing a steel Stahlhelm helmet and spraying rapid fire from an MP40 submachine gun.',
    hp: 118, scale: 1.01, speed: 3.55, mass: 82, armor: { torso: .28, head: .62, limb: .14 },
  },
  cyborg: {
    name: 'Cyborg', category: 'modern', role: 'Chrome soldier', era: 'Cyber Future', gear: 'laserCannon', sidearm: 'ninjato',
    description: 'Armored cybernetic trooper with a red targeting visor unleashing rapid bursts of superheated plasma.',
    hp: 195, scale: 1.06, speed: 3.9, mass: 128, armor: { torso: .68, head: .7, limb: .58 }, blood: 'red',
  },

  // --- MOUNTED UNITS (HORSES & ELEPHANTS) ---
  cavalry: {
    name: 'Warhorse', category: 'mounts', role: 'Heavy cavalry', era: 'Medieval Europe', gear: 'lance', sidearm: 'sword', shield: 'Heater shield', strength: 135,
    description: 'Armored knight atop a charging warhorse. Rider and horse have separate health—kill the rider and the horse rampages wildly!',
    hp: 155, mountHp: 215, scale: 1.08, speed: 5.7, mass: 260, armor: { torso: .62, head: .64, limb: .45 }, mount: 'horse',
  },
  horseArcher: {
    name: 'Mongol Rider', category: 'mounts', role: 'Horse archer', era: 'Mongol Empire', gear: 'elvenBow', sidearm: 'scimitar',
    description: 'Swift steppe nomad riding a fast warhorse. Kill the horse to force a foot duel, or snipe the rider to unleash a wild rampage!',
    hp: 115, mountHp: 175, scale: 1.02, speed: 6.1, mass: 210, armor: { torso: .34, head: .4, limb: .22 }, mount: 'horse',
  },
  elephant: {
    name: 'War Elephant', category: 'mounts', role: 'Colossal beast', era: 'Ancient Carthage & India', gear: 'tusk', sidearm: 'spear',
    description: 'Massive armored war elephant carrying a rider in a timber howdah. If the rider falls, the uncontrolled beast rampages everyone!',
    hp: 135, mountHp: 520, scale: 1.18, speed: 3.25, mass: 540, armor: { torso: .42, head: .4, limb: .28 }, mount: 'elephant',
  },

  // --- ANCIENT SIEGE WEAPONS ---
  catapult: {
    name: 'Catapult', category: 'siege', role: 'Siege artillery', era: 'Ancient Siege', gear: 'catapultArm', sidearm: 'knife',
    description: 'Wheeled timber onager hurling flaming boulders high across the battlefield with devastating splash explosions.',
    hp: 280, scale: 1.05, speed: 1.35, mass: 420, armor: { torso: .45, head: .35, limb: .32 }, siege: 'catapult', blood: 'red',
  },
  ballista: {
    name: 'Ballista', category: 'siege', role: 'Torsion launcher', era: 'Imperial Rome', gear: 'ballistaBow', sidearm: 'gladius',
    description: 'Giant Roman torsion launcher firing heavy iron-tipped spears that punch straight through shields and monsters.',
    hp: 245, scale: 1.02, speed: 1.45, mass: 360, armor: { torso: .42, head: .35, limb: .3 }, siege: 'ballista', blood: 'red',
  },
  cannon: {
    name: 'Siege Cannon', category: 'siege', role: 'Heavy artillery', era: 'Black Powder Era', gear: 'cannonBarrel', sidearm: 'arming',
    description: 'Bronze field cannon on spoked timber wheels firing explosive iron shells that shatter formations.',
    hp: 290, scale: 1.04, speed: 1.3, mass: 450, armor: { torso: .48, head: .4, limb: .35 }, siege: 'cannon', blood: 'red',
  },
};

export function army(partial: Partial<Composition> = {}): Composition {
  return Object.fromEntries(UNIT_TYPES.map(type => [type, partial[type] ?? 0])) as Composition;
}
export const compTotal = (c: Composition) => UNIT_TYPES.reduce((sum, type) => sum + c[type], 0);
export const MAX_ARMY = 50;
export const PRESETS = [
  { name: 'Kings vs Dragons', blue: army({ king: 1, valkyrie: 3, paladin: 3, knight: 4, archer: 4, ballista: 1 }), red: army({ dragon: 1, demon: 2, reaper: 2, minotaur: 2, skeleton: 6 }) },
  { name: 'Zombie Apocalypse', blue: army({ general: 1, farmer: 8, cowboy: 4, ww2British: 4 }), red: army({ zombie: 22, giant: 1, werewolf: 2 }) },
  { name: 'Vikings vs Mongols', blue: army({ viking: 8, berserker: 4, valkyrie: 2, chieftain: 1 }), red: army({ mongol: 6, horseArcher: 6, catapult: 2 }) },
  { name: 'WWII Frontline', blue: army({ general: 1, ww2British: 12, cannon: 2 }), red: army({ general: 1, ww2German: 12, cannon: 2 }) },
  { name: 'Cowboys vs Aliens', blue: army({ cowboy: 8, horseArcher: 4, cannon: 1 }), red: army({ alien: 8, cyborg: 4, giant: 1 }) },
  { name: 'Elephants & Siege', blue: army({ elephant: 2, cavalry: 3, catapult: 2, ballista: 2, legionary: 5 }), red: army({ elephant: 2, mongol: 4, cannon: 2, pharaoh: 4, pirate: 4 }) },
  { name: 'Total Chaos', blue: army({ king: 1, valkyrie: 2, wizard: 2, elf: 2, dwarf: 2, pirate: 2, cowboy: 2, cyborg: 2, cavalry: 2, elephant: 1 }), red: army({ dragon: 1, demon: 1, reaper: 2, giant: 1, zombie: 4, vampire: 2, alien: 2, ww2German: 2, cannon: 1 }) },
];