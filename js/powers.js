// What every creature's power does, and how powers are mixed on the Combine screen.
// No graphics here, so it can be tested on its own.
import { JETS, MAX_SHIELDS, RIDE_STEER } from './data.js';
import { formOf } from './creatures.js';
import { MAGIC, magicButtons } from './magic.js';

const s = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
// Each kind of power: how big it is at strength 1 to 5, what it says, and what it adds to the mix.
const KINDS = {
  nimble: [[10, 15, 20, 25, 30], (v) => `You steer ${v}% faster.`, (m, v) => { m.nimble += v / 100; }],
  tiny: [[10, 15, 20, 25, 30], (v) => `You are ${v}% smaller, so you fit through gaps.`, (m, v) => { m.tiny += v / 100; }],
  calm: [[5, 8, 11, 14, 17], (v) => `The level goes ${v}% slower, so you have more time.`, (m, v) => { m.calm += v / 100; }],
  rescue: [[1, 1, 2, 2, 3], (v) => `If you crash above the water, you get rescued. Works ${v === 1 ? 'once' : v === 2 ? 'twice' : `${v} times`}.`, (m, v) => { m.rescue += v; }],
  pull: [[5, 7, 9, 11, 13], (v, n) => `Coins near you fly to you. Pull strength ${n} of 5.`, (m, v) => { m.pull += v; }],
  fetch: [[5, 6, 7, 9, 11], (v, n) => `Power-ups near you fly to you. Pull strength ${n} of 5.`, (m, v) => { m.fetch += v; }],
  treasure: [[12, 10, 8, 6, 5], (v) => `One in every ${v} coins is worth 5.`, (m, v) => { m.treasure += 1 / v; }],
  finish: [[50, 75, 100, 150, 200], (v) => `Get ${v} extra coins when you reach the portal.`, (m, v) => { m.finish += v; }],
  shield: [[1, 1, 2, 2, 3], (v) => `Start with ${s(v, 'shield')}.`, (m, v) => { m.shields += v; }],
  regrow: [[60, 50, 40, 30, 20], (v) => `When you have no shield, a new one grows after ${v} seconds.`, (m, v) => { m.regrow = Math.min(m.regrow, v); }],
  chance: [[1, 1, 1, 2, 2], (v) => `Get ${s(v, 'extra chance')} when you crash.`, (m, v) => { m.chances += v; }],
  smash: [[1, 1, 2, 2, 3], (v) => `Smash through the first ${v === 1 ? 'thing' : `${v} things`} you hit.`, (m, v) => { m.smash += v; }],
  birds: [[2, 4, 6, 9, 12], (v) => `The first ${v} birds you hit just bounce off.`, (m, v) => { m.birds += v; }],
  block: [[2, 3, 4, 6, 8], (v) => `Blocks the first ${v} shots from the enemy plane.`, (m, v) => { m.block += v; }],
  after: [[1, 1.5, 2, 2.5, 3], (v) => `After a crash, nothing can hit you for ${v} more second${v === 1 ? '' : 's'}.`, (m, v) => { m.after += v; }],
  sleepy: [[30, 45, 60, 80, 100], (v) => (v === 100 ? 'Birds stop moving from side to side.' : `Birds move from side to side ${v}% slower.`), (m, v) => { m.sleepy += v / 100; }],
  rocket: [[1, 1.5, 2, 2.5, 3], (v) => `Start with ${v} second${v === 1 ? '' : 's'} of turbo.`, (m, v) => { m.rocket += v; }],
  turbo: [[1, 1.5, 2, 2.5, 3], (v) => `Turbo lasts ${v} second${v === 1 ? '' : 's'} longer.`, (m, v) => { m.longer.turbo += v; }],
  star: [[5, 10, 15, 20, 25], (v) => `Double coins last ${v} seconds longer.`, (m, v) => { m.longer.star += v; }],
  magnet: [[5, 8, 11, 14, 17], (v) => `Magnets last ${v} seconds longer.`, (m, v) => { m.longer.magnet += v; }],
  aim: [[20, 40, 60, 80, 100], (v) => `Catching wild creatures is easier. The right distance is ${v}% bigger.`, (m, v) => { m.aim += v / 100; }],
  catch: [[5, 10, 15, 20, 25], (v) => `Get ${v} extra coins for every wild creature you catch.`, (m, v) => { m.catch += v; }],
  hunter: [[1, 1, 2, 2, 3], (v) => `Zaps the enemy plane, and beating it pays ${v * 50} extra coins.`, (m, v) => { m.hunter += v; }],
};

// One for each creature, in the same order as creatures.js.
const NAMES = [
  ['Tail Wind', 'nimble'], ['Leaf Shell', 'shield'], ['Honey Pull', 'pull'], ['Rock Breaker', 'smash'], ['Soft Landing', 'after'], ['Light as Fluff', 'tiny'], ['Bird Friend', 'birds'], ['Vine Grab', 'fetch'], ['Long Sunshine', 'star'],
  ['Sand Rocket', 'rocket'], ['Prickle Guard', 'block'], ['Plane Stinger', 'hunter'], ['Treasure Digger', 'treasure'], ['Mirage', 'chance'], ['Rattle Warning', 'sleepy'], ['Keep Rolling', 'turbo'], ['Gold Finder', 'finish'], ['Static Cling', 'magnet'],
  ['Ice Wall', 'regrow'], ['Snow Nap', 'calm'], ['Frosty Birds', 'sleepy'], ['Warm Fur', 'after'], ['Sparkle Coins', 'treasure'], ['Deep Rescue', 'rescue'], ['Snow Wings', 'nimble'], ['Tusk Smash', 'smash'], ['Sea Rescue', 'rescue'],
  ['Night Eyes', 'aim'], ['Thunder Zap', 'hunter'], ['Full Battery', 'turbo'], ['Lantern Light', 'star'], ['Tiny Paws', 'tiny'], ['Super Magnet', 'magnet'], ['Moon Dust', 'catch'], ['Pixel Grab', 'fetch'], ['Pond Rescue', 'rescue'],
  ['Rise Again', 'chance'], ['Fire Start', 'rocket'], ['Lava Crash', 'smash'], ['Smoke Screen', 'block'], ['Good Nose', 'pull'], ['Hot Treasure', 'finish'], ['Sun Talons', 'catch'], ['Coal Armour', 'shield'], ['Flare Coins', 'treasure'],
  ['Comet Tail', 'turbo'], ['Starlight', 'star'], ['Moon Calm', 'calm'], ['Space Pull', 'pull'], ['Orbit Shield', 'regrow'], ['Crown Jewels', 'finish'], ['Black Hole', 'fetch'], ['Space Fetch', 'aim'], ['Shadow Shell', 'birds'], ['Rainbow Wings', 'nimble'],
];

// The power of a creature at a level. It gets stronger each time it evolves, and creatures from levels 4 to 6 start stronger.
export function powerOf(c, lvl) {
  const [name, kind] = NAMES[c.id], [sizes, say, add] = KINDS[kind], n = formOf(lvl) + (c.level >= 3 ? 2 : 1), v = sizes[n - 1];
  return { name, kind, strength: n, text: say(v, n), add: (m) => add(m, v) };
}

const blank = () => ({ steer: [0, 0, 0], buttons: [], magnet: false, chances: 1, shields: 0, crashCoins: 0,
  nimble: 0, tiny: 0, calm: 0, pull: 0, fetch: 0, treasure: 0, finish: 0, regrow: Infinity, smash: 0, birds: 0, block: 0, rescue: 0, after: 0, sleepy: 0, rocket: 0,
  longer: { turbo: 0, star: 0, magnet: 0 }, aim: 0, catch: 0, hunter: 0 });

// Adds up the powers of some jets and some creatures ([creature, level] pairs).
export function mix(jets, creatures) {
  const m = blank();
  if (jets.some((j) => j.all)) jets = JETS; // the Dragon Jet can do everything
  for (const j of jets) {
    m.steer = m.steer.map((v, i) => Math.max(v, j.steer[i]));
    if (j.button) m.buttons.push(j.button);
    if (j.magic) { m.buttons.push(...magicButtons); for (const w of MAGIC) w.add?.(m); }
    m.chances += (j.chances || 1) - 1; m.shields += j.shields || 0;
    if (j.id === 'wood') m.crashCoins = 5;
  }
  if (!jets.length) m.steer = RIDE_STEER;
  creatures.forEach(([c, lvl]) => powerOf(c, lvl).add(m));
  // however much you mix, it still has to be a game
  const top = { nimble: 0.6, tiny: 0.45, calm: 0.35, pull: 24, fetch: 20, treasure: 0.5, after: 5, sleepy: 1, rocket: 5, aim: 1.5, shields: MAX_SHIELDS };
  for (const k in top) m[k] = Math.min(top[k], m[k]);
  return m;
}

// What is in the mix right now: the jet you fly, plus everything picked on the Combine screen that you still own.
export function mixed(save) {
  const jets = JETS.filter((j) => j.id === save.jet || (save.mix.jets.includes(j.id) && save.jets.includes(j.id)));
  const best = jets.find((j) => j.all); // it already has the others inside it
  return { jets: best ? jets.filter((j) => j === best || j.id === save.jet) : jets, creatures: save.mix.creatures.filter((id) => id in save.owned) };
}
