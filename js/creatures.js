// All 55 creatures. This is the file to edit to rename one or change its looks.
//
// Each line is: [name, second form, third form, last form, body, ears, wings, tail, main colour, second colour]
//   body:  round egg long cube star bird shell quad
//   ears:  none point floppy horn antenna leaf crest
//   wings: none bat feather bug
//   tail:  none thin puff spike flame fin
//
// The six groups are the six levels, in order.

const GROUPS = [
  [ // 1. Jungle
    ['Breezlet', 'Breezark', 'Galewing', 'Tempestor', 'bird', 'crest', 'feather', 'fin', '#7fd4ff', '#ffffff'],
    ['Sproutle', 'Sproutusk', 'Grovehorn', 'Terragrove', 'shell', 'leaf', 'none', 'thin', '#6cc24a', '#c98d4b'],
    ['Bumblo', 'Bumblord', 'Hivemarch', 'Honeyrex', 'round', 'antenna', 'bug', 'spike', '#ffc928', '#3b2a1a'],
    ['Pebblit', 'Pebblodon', 'Bouldrax', 'Mountainox', 'cube', 'none', 'none', 'spike', '#a59c8c', '#6f8f5a'],
    ['Mossnip', 'Mossnarl', 'Thornfang', 'Wildermaw', 'quad', 'point', 'none', 'puff', '#4f9d5d', '#c8e39a'],
    ['Dandipuff', 'Dandimane', 'Bloomroar', 'Floralion', 'round', 'floppy', 'none', 'puff', '#fff3c4', '#f2a93b'],
    ['Cluckoo', 'Cluckaroar', 'Crowblaze', 'Dawnstrutter', 'bird', 'crest', 'feather', 'puff', '#f4f0e6', '#e8483f'],
    ['Fernip', 'Fernox', 'Vineviper', 'Junglord', 'long', 'leaf', 'none', 'fin', '#3fae7a', '#f6e27a'],
    ['Sunnub', 'Sunnova', 'Solarix', 'Helioking', 'star', 'none', 'none', 'none', '#ffb11f', '#ff6d3a'],
  ],
  [ // 2. Desert
    ['Duneling', 'Dunedrake', 'Sandwyrm', 'Saharagon', 'long', 'horn', 'bat', 'spike', '#e0a458', '#8a4b2a'],
    ['Cactot', 'Cactitan', 'Spinebrute', 'Needlelord', 'egg', 'leaf', 'none', 'none', '#4fa56a', '#ff7fae'],
    ['Skorplet', 'Skorpeon', 'Venomclaw', 'Pharascorp', 'shell', 'antenna', 'none', 'spike', '#b8432f', '#f2c14e'],
    ['Sandibble', 'Sandgobble', 'Dunemunch', 'Quakemaw', 'round', 'floppy', 'none', 'thin', '#edc98a', '#9b6a3c'],
    ['Mirajin', 'Mirajoth', 'Phantasand', 'Illusultan', 'egg', 'horn', 'none', 'flame', '#a77bff', '#ffd97a'],
    ['Rattlo', 'Rattlord', 'Fangcoil', 'Cobraking', 'long', 'none', 'none', 'spike', '#c9b458', '#5b4a2f'],
    ['Tumblit', 'Tumblaze', 'Rollstorm', 'Twisterrex', 'round', 'none', 'none', 'puff', '#b07a45', '#e8c07a'],
    ['Scarabop', 'Scaraboom', 'Goldshell', 'Sunscarab', 'shell', 'horn', 'bug', 'none', '#1fa3a3', '#ffcf4a'],
    ['Joltjack', 'Joltjackal', 'Stormhowl', 'Anubolt', 'quad', 'point', 'none', 'thin', '#d98b3a', '#2f2a3d'],
  ],
  [ // 3. Island
    ['Frostip', 'Frostitan', 'Glacierock', 'Avalord', 'cube', 'horn', 'none', 'none', '#bfeaff', '#5aa9e6'],
    ['Snowbit', 'Snowbrute', 'Blizzabear', 'Yetimax', 'round', 'point', 'none', 'puff', '#ffffff', '#9fc8e8'],
    ['Chillbee', 'Chillbeast', 'Icestinger', 'Frostqueen', 'round', 'antenna', 'bug', 'spike', '#8fe0f2', '#2f4d8a'],
    ['Glacub', 'Glacubear', 'Polarclaw', 'Northernox', 'quad', 'floppy', 'none', 'puff', '#dff4ff', '#6c8fc7'],
    ['Icklet', 'Icklord', 'Crystarfish', 'Diamondstar', 'star', 'none', 'none', 'none', '#9be7ff', '#e4fbff'],
    ['Penguff', 'Penguard', 'Emperoar', 'Tsunaguin', 'egg', 'crest', 'feather', 'fin', '#2f3f66', '#ffffff'],
    ['Flurrip', 'Flurricane', 'Snowswan', 'Blizzwing', 'bird', 'leaf', 'feather', 'puff', '#cfe3ff', '#8f7bea'],
    ['Mammitt', 'Mammighty', 'Tuskquake', 'Colossotusk', 'quad', 'horn', 'none', 'thin', '#8a5f4d', '#fff1d8'],
    ['Shivver', 'Shivverous', 'Seaserpix', 'Leviafrost', 'long', 'crest', 'none', 'fin', '#59c7d9', '#f0ffff'],
  ],
  [ // 4. Jungle Night
    ['Neonip', 'Neonyx', 'Glowpanther', 'Lumipard', 'quad', 'point', 'none', 'thin', '#ff3fa4', '#32f0ff'],
    ['Zapkin', 'Zapking', 'Thunderoar', 'Voltemperor', 'round', 'crest', 'none', 'spike', '#ffe600', '#5b2bff'],
    ['Wattle', 'Wattlord', 'Ampjaw', 'Gigawattor', 'egg', 'antenna', 'none', 'thin', '#37e6a0', '#1b2a4a'],
    ['Glowbug', 'Glowbeetle', 'Lanternaut', 'Radiantler', 'shell', 'antenna', 'bug', 'none', '#b6ff3b', '#34325e'],
    ['Bytten', 'Bytelynx', 'Shadowlynx', 'Nightprowl', 'quad', 'point', 'none', 'puff', '#6a7bff', '#e9ecff'],
    ['Fizzbit', 'Fizzbolt', 'Sparkube', 'Plasmacube', 'cube', 'antenna', 'none', 'none', '#25d4ff', '#ff4fd8'],
    ['Lumoth', 'Lumonarch', 'Moonmoth', 'Auroramoth', 'long', 'antenna', 'bug', 'none', '#d6b3ff', '#ffef8a'],
    ['Pixlet', 'Pixelord', 'Glimmergrin', 'Dazzlord', 'cube', 'point', 'none', 'thin', '#ff5470', '#ffe066'],
    ['Voltadpole', 'Voltoad', 'Croakbolt', 'Thundertoad', 'round', 'none', 'none', 'fin', '#2f6bff', '#f7ff5a'],
  ],
  [ // 5. Desert Sunset
    ['Embit', 'Emberoc', 'Blazewing', 'Phoenixar', 'bird', 'crest', 'feather', 'flame', '#ff6a2a', '#ffd23f'],
    ['Cindle', 'Cindrake', 'Infernodon', 'Volcadrake', 'quad', 'horn', 'bat', 'flame', '#c8322b', '#ffb347'],
    ['Lavlet', 'Lavathan', 'Magmaserp', 'Eruptitan', 'long', 'horn', 'none', 'flame', '#ff4d1c', '#3a2226'],
    ['Smogget', 'Smogoyle', 'Cinderfiend', 'Ashgoyle', 'round', 'horn', 'bat', 'thin', '#6b6473', '#e05a3a'],
    ['Ashpup', 'Ashhound', 'Pyrohowl', 'Infernowolf', 'quad', 'floppy', 'none', 'flame', '#54484c', '#ff8b3d'],
    ['Magmini', 'Magmonster', 'Moltenox', 'Corequake', 'cube', 'none', 'none', 'flame', '#3d2a2c', '#ff5a1f'],
    ['Scorchick', 'Scorchawk', 'Sunraptor', 'Solarhawk', 'bird', 'crest', 'feather', 'fin', '#ffd057', '#d9381e'],
    ['Coalie', 'Coalcrusher', 'Furnaceback', 'Obsidiator', 'shell', 'none', 'none', 'spike', '#3b3840', '#ff7a2e'],
    ['Flarret', 'Flarrior', 'Starflare', 'Supernovar', 'star', 'none', 'none', 'none', '#ff8a1f', '#fff0a6'],
  ],
  [ // 6. Island Night
    ['Cometot', 'Cometitan', 'Meteorox', 'Asteroidon', 'round', 'none', 'none', 'flame', '#8fd0ff', '#fff6b0'],
    ['Starlit', 'Starlion', 'Galaxion', 'Constellion', 'star', 'none', 'none', 'none', '#fff27a', '#ff9ad5'],
    ['Moonip', 'Moonarch', 'Lunaguard', 'Eclipsera', 'egg', 'point', 'feather', 'puff', '#d9dcf5', '#7f86c9'],
    ['Nebulet', 'Nebulon', 'Cosmoserp', 'Galaxydra', 'long', 'crest', 'bat', 'fin', '#9a4dff', '#ff7ad9'],
    ['Orbip', 'Orbitron', 'Satellord', 'Planetitan', 'round', 'antenna', 'none', 'none', '#3fd0c9', '#ffb84d'],
    ['Gemkin', 'Gemking', 'Jewelord', 'Crownstone', 'cube', 'crest', 'none', 'spike', '#ff5fc1', '#c9f7ff'],
    ['Voidle', 'Voidrake', 'Abyssaur', 'Blackholon', 'long', 'horn', 'bat', 'spike', '#3a2670', '#8dfcff'],
    ['Astropup', 'Astrowolf', 'Rocketfang', 'Cosmowolf', 'quad', 'floppy', 'none', 'puff', '#f3f3ff', '#ff7b4a'],
    ['Eclipsy', 'Eclipsaur', 'Umbrashell', 'Midnightus', 'shell', 'horn', 'none', 'spike', '#2a2440', '#ffc53d'],
    ['Prismite', 'Prismajesty', 'Rainbowing', 'Spectravian', 'bird', 'crest', 'feather', 'fin', '#7dffcf', '#ff86e1'],
  ],
];

const PRICES = [150, 300, 450, 600, 800, 1000];

export const CREATURES = GROUPS.flatMap((group, level) =>
  group.map(([a, b, c, d, body, ears, wings, tail, c1, c2]) =>
    ({ names: [a, b, c, d], body, ears, wings, tail, c1, c2, level, price: PRICES[level] })));
CREATURES.forEach((c, id) => { c.id = id; });

export const EVOLVE_AT = [25, 50, 75]; // creature levels where it turns into its next form
export const MAX_LEVEL = 100;
export const FEED_COST = 5;            // coins for one creature level
export const wildLevel = (level) => 5 + level * 3; // level of a creature you just caught
export const formOf = (lvl) => EVOLVE_AT.filter((at) => lvl >= at).length; // 0, 1, 2 or 3
export const creatureName = (c, lvl) => c.names[formOf(lvl)];
export const crashesFor = (lvl) => formOf(lvl) + 1;
