// Progress is kept in this browser only.
import { CREATURES, wildLevel } from './creatures.js';
const KEY = 'flymon-v1';
const fresh = () => ({ coins: 0, jets: ['night'], jet: 'night', owned: {}, caught: [], partner: null,
  bonus: [], unlocked: 1, level: 0, finished: false, muted: false,
  best: {}, friends: 0, names: ['', '', ''] });

export const save = fresh();
try { Object.assign(save, JSON.parse(localStorage.getItem(KEY)) || {}); } catch { /* start fresh */ }

export function store() {
  try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* private window: play without saving */ }
}
export function resetSave() {
  const { muted, friends, names } = save;
  Object.assign(save, fresh(), { muted, friends, names });
  store();
}
// Adds a creature you caught or bought. A second one of the same kind makes yours stronger.
export function addCreature(id) {
  const isNew = !(id in save.owned);
  save.owned[id] = isNew ? wildLevel(CREATURES[id].level) : Math.min(100, save.owned[id] + 1);
  if (save.partner === null) save.partner = id;
  return isNew;
}
