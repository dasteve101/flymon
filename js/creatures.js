// All 55 creatures. This is the file to edit to rename one or change its looks.
//
// Each line is: [name, evolved name, body, ears, wings, tail, main colour, second colour]
//   body:  round egg long cube star bird shell quad
//   ears:  none point floppy horn antenna leaf crest
//   wings: none bat feather bug
//   tail:  none thin puff spike flame fin
//
// The six groups are the six levels, in order.

const GROUPS = [
  [ // 1. Jungle
    ['Breezlet', 'Breezark', 'bird', 'crest', 'feather', 'fin', '#7fd4ff', '#ffffff'],
    ['Sproutle', 'Sproutusk', 'shell', 'leaf', 'none', 'thin', '#6cc24a', '#c98d4b'],
    ['Bumblo', 'Bumblord', 'round', 'antenna', 'bug', 'spike', '#ffc928', '#3b2a1a'],
    ['Pebblit', 'Pebblodon', 'cube', 'none', 'none', 'spike', '#a59c8c', '#6f8f5a'],
    ['Mossnip', 'Mossnarl', 'quad', 'point', 'none', 'puff', '#4f9d5d', '#c8e39a'],
    ['Dandipuff', 'Dandimane', 'round', 'floppy', 'none', 'puff', '#fff3c4', '#f2a93b'],
    ['Cluckoo', 'Cluckaroar', 'bird', 'crest', 'feather', 'puff', '#f4f0e6', '#e8483f'],
    ['Fernip', 'Fernox', 'long', 'leaf', 'none', 'fin', '#3fae7a', '#f6e27a'],
    ['Sunnub', 'Sunnova', 'star', 'none', 'none', 'none', '#ffb11f', '#ff6d3a'],
  ],
  [ // 2. Desert
    ['Duneling', 'Dunedrake', 'long', 'horn', 'bat', 'spike', '#e0a458', '#8a4b2a'],
    ['Cactot', 'Cactitan', 'egg', 'leaf', 'none', 'none', '#4fa56a', '#ff7fae'],
    ['Skorplet', 'Skorpeon', 'shell', 'antenna', 'none', 'spike', '#b8432f', '#f2c14e'],
    ['Sandibble', 'Sandgobble', 'round', 'floppy', 'none', 'thin', '#edc98a', '#9b6a3c'],
    ['Mirajin', 'Mirajoth', 'egg', 'horn', 'none', 'flame', '#a77bff', '#ffd97a'],
    ['Rattlo', 'Rattlord', 'long', 'none', 'none', 'spike', '#c9b458', '#5b4a2f'],
    ['Tumblit', 'Tumblaze', 'round', 'none', 'none', 'puff', '#b07a45', '#e8c07a'],
    ['Scarabop', 'Scaraboom', 'shell', 'horn', 'bug', 'none', '#1fa3a3', '#ffcf4a'],
    ['Joltjack', 'Joltjackal', 'quad', 'point', 'none', 'thin', '#d98b3a', '#2f2a3d'],
  ],
  [ // 3. Island
    ['Frostip', 'Frostitan', 'cube', 'horn', 'none', 'none', '#bfeaff', '#5aa9e6'],
    ['Snowbit', 'Snowbrute', 'round', 'point', 'none', 'puff', '#ffffff', '#9fc8e8'],
    ['Chillbee', 'Chillbeast', 'round', 'antenna', 'bug', 'spike', '#8fe0f2', '#2f4d8a'],
    ['Glacub', 'Glacubear', 'quad', 'floppy', 'none', 'puff', '#dff4ff', '#6c8fc7'],
    ['Icklet', 'Icklord', 'star', 'none', 'none', 'none', '#9be7ff', '#e4fbff'],
    ['Penguff', 'Penguard', 'egg', 'crest', 'feather', 'fin', '#2f3f66', '#ffffff'],
    ['Flurrip', 'Flurricane', 'bird', 'leaf', 'feather', 'puff', '#cfe3ff', '#8f7bea'],
    ['Mammitt', 'Mammighty', 'quad', 'horn', 'none', 'thin', '#8a5f4d', '#fff1d8'],
    ['Shivver', 'Shivverous', 'long', 'crest', 'none', 'fin', '#59c7d9', '#f0ffff'],
  ],
  [ // 4. Jungle Night
    ['Neonip', 'Neonyx', 'quad', 'point', 'none', 'thin', '#ff3fa4', '#32f0ff'],
    ['Zapkin', 'Zapking', 'round', 'crest', 'none', 'spike', '#ffe600', '#5b2bff'],
    ['Wattle', 'Wattlord', 'egg', 'antenna', 'none', 'thin', '#37e6a0', '#1b2a4a'],
    ['Glowbug', 'Glowbeetle', 'shell', 'antenna', 'bug', 'none', '#b6ff3b', '#34325e'],
    ['Bytten', 'Bytelynx', 'quad', 'point', 'none', 'puff', '#6a7bff', '#e9ecff'],
    ['Fizzbit', 'Fizzbolt', 'cube', 'antenna', 'none', 'none', '#25d4ff', '#ff4fd8'],
    ['Lumoth', 'Lumonarch', 'long', 'antenna', 'bug', 'none', '#d6b3ff', '#ffef8a'],
    ['Pixlet', 'Pixelord', 'cube', 'point', 'none', 'thin', '#ff5470', '#ffe066'],
    ['Voltadpole', 'Voltoad', 'round', 'none', 'none', 'fin', '#2f6bff', '#f7ff5a'],
  ],
  [ // 5. Desert Sunset
    ['Embit', 'Emberoc', 'bird', 'crest', 'feather', 'flame', '#ff6a2a', '#ffd23f'],
    ['Cindle', 'Cindrake', 'quad', 'horn', 'bat', 'flame', '#c8322b', '#ffb347'],
    ['Lavlet', 'Lavathan', 'long', 'horn', 'none', 'flame', '#ff4d1c', '#3a2226'],
    ['Smogget', 'Smogoyle', 'round', 'horn', 'bat', 'thin', '#6b6473', '#e05a3a'],
    ['Ashpup', 'Ashhound', 'quad', 'floppy', 'none', 'flame', '#54484c', '#ff8b3d'],
    ['Magmini', 'Magmonster', 'cube', 'none', 'none', 'flame', '#3d2a2c', '#ff5a1f'],
    ['Scorchick', 'Scorchawk', 'bird', 'crest', 'feather', 'fin', '#ffd057', '#d9381e'],
    ['Coalie', 'Coalcrusher', 'shell', 'none', 'none', 'spike', '#3b3840', '#ff7a2e'],
    ['Flarret', 'Flarrior', 'star', 'none', 'none', 'none', '#ff8a1f', '#fff0a6'],
  ],
  [ // 6. Island Night
    ['Cometot', 'Cometitan', 'round', 'none', 'none', 'flame', '#8fd0ff', '#fff6b0'],
    ['Starlit', 'Starlion', 'star', 'none', 'none', 'none', '#fff27a', '#ff9ad5'],
    ['Moonip', 'Moonarch', 'egg', 'point', 'feather', 'puff', '#d9dcf5', '#7f86c9'],
    ['Nebulet', 'Nebulon', 'long', 'crest', 'bat', 'fin', '#9a4dff', '#ff7ad9'],
    ['Orbip', 'Orbitron', 'round', 'antenna', 'none', 'none', '#3fd0c9', '#ffb84d'],
    ['Gemkin', 'Gemking', 'cube', 'crest', 'none', 'spike', '#ff5fc1', '#c9f7ff'],
    ['Voidle', 'Voidrake', 'long', 'horn', 'bat', 'spike', '#3a2670', '#8dfcff'],
    ['Astropup', 'Astrowolf', 'quad', 'floppy', 'none', 'puff', '#f3f3ff', '#ff7b4a'],
    ['Eclipsy', 'Eclipsaur', 'shell', 'horn', 'none', 'spike', '#2a2440', '#ffc53d'],
    ['Prismite', 'Prismajesty', 'bird', 'crest', 'feather', 'fin', '#7dffcf', '#ff86e1'],
  ],
];

const PRICES = [150, 300, 450, 600, 800, 1000];

export const CREATURES = GROUPS.flatMap((group, level) =>
  group.map(([name, evolved, body, ears, wings, tail, c1, c2]) =>
    ({ name, evolved, body, ears, wings, tail, c1, c2, level, price: PRICES[level] })));
CREATURES.forEach((c, id) => { c.id = id; });

export const EVOLVE_AT = 50;   // creature level where it evolves
export const MAX_LEVEL = 100;
export const FEED_COST = 5;    // coins for one creature level
export const wildLevel = (level) => 5 + level * 5; // level of a creature you just caught
export const isEvolved = (lvl) => lvl >= EVOLVE_AT;
export const creatureName = (c, lvl) => (isEvolved(lvl) ? c.evolved : c.name);
export const crashesFor = (lvl) => (isEvolved(lvl) ? 2 : 1);
