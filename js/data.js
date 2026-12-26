// Jets, levels and power-ups. Prices, speeds and colours can be tuned here.

export const JETS = [
  { id: 'night', name: 'Night Jet', price: 0, color: '#7a4dff', body: '#2a2850', trim: '#7a4dff',
    power: 'No powers. This is where everybody starts.' },
  { id: 'wood', name: 'Wooden Jet', price: 1000, color: '#e08a35', body: '#a8693a', trim: '#e9b872',
    power: 'Wood shield: get 5 coins when you crash out, instead of losing 1.' },
  { id: 'ice', name: 'Ice Jet', price: 2500, color: '#7fefff', body: '#d5f6ff', trim: '#58c4ee',
    power: 'Hold E to hover in one place like a helicopter.' },
  { id: 'water', name: 'Water Jet', price: 5000, color: '#1f8bff', body: '#1763c6', trim: '#6ff0e0',
    power: 'Dive under the water to find secret coins.' },
  { id: 'dragon', name: 'Dragon Jet', price: 10000, color: '#ff3b26', body: '#b3161b', trim: '#ffc22e',
    power: 'The best jet. Starts with a shield, and the shield grows back twice.' },
];

export const POWERS = {
  magnet: { name: 'Magnet', seconds: 10, count: 18, color: '#ff4b4b' },
  star: { name: 'Double coins', seconds: 30, count: 20, color: '#ffd52e' },
  turbo: { name: 'Turbo', seconds: 4, count: 12, color: '#ff8a1f' },
  shield: { name: 'Shield', seconds: 0, count: 10, color: '#5ff2ff' },
};
export const MAX_SHIELDS = 2;
export const LEVEL_BONUS = 1000;

// Three landscapes that come round twice. The second time there is more in the way.
const JUNGLE = { prop: 'jungle', ground: '#3f8f45', water: '#2ba6a0', wall: '#7a5a3c', trim: '#a6e05a' };
const DESERT = { prop: 'desert', ground: '#e2a45c', water: '#2f9fb0', wall: '#b5532f', trim: '#ffd166' };
const ISLAND = { prop: 'island', ground: '#f4dfa4', water: '#19b5d8', wall: '#6d7f8f', trim: '#ff8f7a' };

export const LEVELS = [
  { ...JUNGLE, name: 'Jungle', speed: 34, gap: 1.6, rival: 3, light: 1, bird: '#ff5a4f',
    sky: ['#2f8fe8', '#d4f7e4'], fog: '#c4efd6' },
  { ...DESERT, name: 'Desert', speed: 39, gap: 1.48, rival: 10, light: 1, bird: '#3b2430',
    sky: ['#3f9be0', '#ffe9bd'], fog: '#ffe3b0' },
  { ...ISLAND, name: 'Island', speed: 44, gap: 1.38, rival: 18, light: 1, bird: '#ffffff',
    sky: ['#1f86e8', '#c9f3ff'], fog: '#bcecfb' },
  { ...JUNGLE, name: 'Jungle Night', speed: 49, gap: 1.28, rival: 26, light: 0.72, bird: '#ffb3f0',
    sky: ['#08152f', '#2a6f78'], fog: '#235a63', night: true, trim: '#8dff6a' },
  { ...DESERT, name: 'Desert Sunset', speed: 54, gap: 1.2, rival: 36, light: 0.9, bird: '#2a1430',
    sky: ['#7a2f7f', '#ff8a4a'], fog: '#ff9d62' },
  { ...ISLAND, name: 'Island Night', speed: 60, gap: 1.12, rival: 48, light: 0.78, bird: '#fff3a6',
    sky: ['#0c0a35', '#6a4fb8'], fog: '#4f3f98', night: true },
];
