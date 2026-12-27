// Progress is kept in this browser only.
import { JETS } from './data.js';
import { CREATURES, FEED_COST, wildLevel } from './creatures.js';
const KEY = 'flymon-v1';
const fresh = () => ({ coins: 0, jets: ['night'], jet: 'night', paid: {}, owned: {}, caught: [], partner: null,
  mix: { jets: [], creatures: [] }, under: false, julius: false, tunnels: {}, bonus: [], unlocked: 1, level: 0, finished: false, muted: false,
  best: {}, friends: 0, names: ['', '', ''] });

export const save = fresh();
try { Object.assign(save, JSON.parse(localStorage.getItem(KEY)) || {}); } catch { /* start fresh */ }

export function store() {
  try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* private window: play without saving */ }
}
// When a jet gets cheaper, everyone who paid more gets the rest of their coins back, once.
export const givenBack = [];
for (const j of JETS) {
  if (!j.price || !save.jets.includes(j.id)) continue;
  const extra = (save.paid[j.id] ?? j.was ?? j.price) - j.price;
  save.paid[j.id] = j.price;
  if (extra > 0) { save.coins += extra; givenBack.push([j.name, extra]); }
}
store();
export function resetSave() {
  const { muted, friends, names } = save;
  Object.assign(save, fresh(), { muted, friends, names });
  store();
}
export function buyJet(jet) {
  save.coins -= jet.price;
  save.jets.push(jet.id);
  save.paid[jet.id] = jet.price;
}
// Puts a jet first in the queue: the one you fly and see. The one that was first can stay in the mix, so you keep its power.
export function goFirst(jet, keep) {
  const old = save.jet;
  if (keep && old !== jet.id && old !== 'night' && !save.mix.jets.includes(old)) save.mix.jets.push(old);
  save.jet = jet.id;
  store();
}
// Puts the powers of everything you own into the jet that goes first.
export function combineAll() {
  save.mix = { jets: JETS.filter((j) => j.price && save.jets.includes(j.id)).map((j) => j.id), creatures: Object.keys(save.owned).map(Number) };
  store();
}
// What you paid for a jet.
export const jetValue = (jet) => save.paid[jet.id] ?? jet.price;
// Selling a jet gives back everything you paid. The free jet stays, so you always have one to fly.
export function sellJet(jet) {
  if (!jet.price || !save.jets.includes(jet.id)) return false;
  save.jets = save.jets.filter((id) => id !== jet.id);
  save.mix.jets = save.mix.jets.filter((id) => id !== jet.id);
  save.coins += jetValue(jet);
  delete save.paid[jet.id];
  if (save.jet === jet.id) save.jet = 'night';
  store();
  return true;
}
// The store is the only place to get creatures.
export function buyCreature(id) {
  save.owned[id] = wildLevel(CREATURES[id].level);
  if (save.partner === null) save.partner = id;
}
// What you get for selling a creature: its price, plus every coin you fed it.
export const creatureValue = (id) => CREATURES[id].price + Math.max(0, save.owned[id] - wildLevel(CREATURES[id].level)) * FEED_COST;
export function sellCreature(id) {
  if (!(id in save.owned)) return false;
  save.coins += creatureValue(id);
  delete save.owned[id];
  save.mix.creatures = save.mix.creatures.filter((c) => c !== id);
  if (save.partner === id) save.partner = team()[0] ?? null; // the next strongest goes first
  store();
  return true;
}
// Every creature you own, in the order you will ride them: your partner first, then the strongest.
export function team() {
  const ids = Object.keys(save.owned).map(Number).sort((a, b) => save.owned[b] - save.owned[a] || a - b);
  return save.partner in save.owned ? [save.partner, ...ids.filter((id) => id !== save.partner)] : ids;
}
