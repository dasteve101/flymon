// Jets, levels and power-ups. Prices, speeds and colours can be tuned here.

// steer is [sideways speed, up and down speed, how quickly it answers].
// button is the special power: roll, hover, double or tunnel.
// all: this jet has the powers of every jet.
// was: an older price, so people who paid it get the rest of their coins back.
export const JETS = [
  { id: 'night', name: 'Night Jet', price: 0, color: '#3a4fd0', steer: [13, 10.4, 7],
    power: 'An old, rusty jet with no powers. Everybody starts here.' },
  { id: 'water', name: 'Water Jet', price: 300, was: 5000, color: '#1f8bff', steer: [15, 12.3, 10], chances: 2,
    power: 'Has 2 chances, even above the water.' },
  { id: 'air', name: 'Air Jet', price: 500, color: '#2fe6b4', steer: [20.2, 17.6, 24],
    power: 'Steers exactly where you want, with no drifting.' },
  { id: 'wood', name: 'Wooden Jet', price: 1000, color: '#c9803c', steer: [15, 12.3, 10], button: 'roll',
    power: 'Zip roll: hold A or D and press Q to roll and shoot sideways. Get 5 coins when you crash out.' },
  { id: 'fire', name: 'Fire Jet', price: 3000, was: 10000, color: '#ff7a12', steer: [16.2, 13.7, 12], button: 'double',
    power: 'Click Double to make a second jet. If one crashes, the other keeps going. Works 5 times.' },
  { id: 'ice', name: 'Ice Jet', price: 20000, color: '#b5ecff', steer: [15.6, 13, 12], button: 'hover',
    power: 'Hold E to stay still in the air, frozen like ice.' },
  { id: 'magic', name: 'Magic Jet', price: 30000, color: '#b04dff', steer: [17.6, 15, 15], magnet: true, button: 'tunnel',
    power: 'Coins always fly to it. Press T to dig a tunnel under the creek, once every level. Stay down for up to 30 seconds, then go up before the portal!' },
  { id: 'dragon', name: 'Dragon Jet', price: 50000, color: '#ff2a2a', steer: [18.9, 16.2, 17], shields: 3, all: true,
    power: 'All the jets in one! It has every other jet\'s power, and starts with a triple shield.' },
];
export const RIDE_STEER = [15.6, 13, 12]; // steering while riding a creature
export const DOUBLES = 5;

export const POWERS = {
  magnet: { name: 'Magnet', seconds: 10, count: 18, color: '#ff4b4b' },
  star: { name: 'Double coins', seconds: 30, count: 20, color: '#ffd52e' },
  turbo: { name: 'Turbo', seconds: 4, count: 12, color: '#ff8a1f' },
  shield: { name: 'Shield', seconds: 0, count: 10, color: '#5ff2ff' },
};
export const MAX_SHIELDS = 3;
export const WILD_FROM = 3;      // wild creatures only fly in levels 4, 5 and 6 (this counts from 0)
export const LEVEL_BONUS = 1000; // for catching every kind of creature in a level
export const CATCH_COINS = 10;   // for each creature you hit with the ball

// The whole world is a small model, and the jets are toys about 17 cm long. One metre in the model is this long.
// Speeds below are in metres per second, so the fastest you can go without turbo is 1 metre a second.
export const METRE = 24;

// Three landscapes that come round twice. The second time there is more in the way.
const JUNGLE = { prop: 'jungle', ground: '#3f8f45', water: '#2ba6a0', wall: '#7a5a3c', trim: '#a6e05a' };
const DESERT = { prop: 'desert', ground: '#e2a45c', water: '#2f9fb0', wall: '#b5532f', trim: '#ffd166' };
const ISLAND = { prop: 'island', ground: '#f4dfa4', water: '#19b5d8', wall: '#6d7f8f', trim: '#ff8f7a' };

export const LEVELS = [
  { ...JUNGLE, name: 'Jungle', sun: [0.5, 0.8, 0.3], sunColor: '#fff3da', cloud: ['#ffffff', 0.5], speed: 0.7, space: 40, rocks: 9, extra: 1, rival: 3, light: 1, bird: '#ff5a4f',
    sky: ['#2f74c8', '#c3dfe4'], fog: '#c4efd6' },
  { ...DESERT, name: 'Desert', sun: [-0.6, 0.7, 0.25], sunColor: '#fff0cf', cloud: ['#fff6e6', 0.36], speed: 0.76, space: 34, rocks: 13, extra: 2, rival: 10, light: 1, bird: '#3b2430',
    sky: ['#3f86cc', '#f0dcb8'], fog: '#ffe3b0' },
  { ...ISLAND, name: 'Island', sun: [0.45, 0.75, -0.2], sunColor: '#fffaf0', cloud: ['#ffffff', 0.48], speed: 0.82, space: 31, rocks: 16, extra: 3, rival: 18, light: 1, bird: '#ffffff',
    sky: ['#1c6fd0', '#bfe2f2'], fog: '#bcecfb' },
  { ...JUNGLE, name: 'Jungle Night', sun: [-0.35, 0.5, -0.75], sunColor: '#a9c8ff', cloud: ['#4a6484', 0.46], speed: 0.88, space: 30, rocks: 19, extra: 4, rival: 26, light: 0.72, bird: '#ffb3f0',
    sky: ['#050b1f', '#1c4048'], fog: '#235a63', night: true, trim: '#8dff6a' },
  { ...DESERT, name: 'Desert Sunset', sun: [0.3, 0.2, -0.9], sunColor: '#ffb067', cloud: ['#ff9c78', 0.52], speed: 0.94, space: 29, rocks: 21, extra: 4, rival: 36, light: 0.9, bird: '#2a1430',
    sky: ['#4d3f86', '#f09a62'], fog: '#ff9d62' },
  { ...ISLAND, name: 'Island Night', sun: [0.3, 0.42, -0.85], sunColor: '#c3c8ff', cloud: ['#5a5590', 0.5], speed: 1, space: 28, rocks: 23, extra: 5, rival: 48, light: 0.78, bird: '#fff3a6',
    sky: ['#070624', '#3b3270'], fog: '#4f3f98', night: true },
].map((level) => ({ ...level, speed: level.speed * METRE }));
