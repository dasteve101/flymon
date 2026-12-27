// Screens, buttons and keys.
import { JETS, LEVELS, POWERS, LEVEL_BONUS, WILD_FROM } from './data.js';
import { CREATURES, EVOLVE_AT, MAX_LEVEL, FEED_COST, formOf, creatureName, crashesFor } from './creatures.js';
import { getQuality } from './world.js';
import { lanePoint } from './level.js';
import { save, store, resetSave, buyCreature, buyJet, goFirst, combineAll, jetValue, sellJet, sellCreature, creatureValue, givenBack } from './save.js';
import { play, unlockSound, engineSound } from './sound.js';
import { creaturePic, jetPic } from './thumbs.js';
import { powerOf, mixed } from './powers.js';
import { tunnelWay } from './tunnel.js';
import { MAGIC, GHOST_SECONDS } from './magic.js';
import { initGame, game, input, update, draw, status, startLevel, showMenu, refreshMenu, throwBall, usePower } from './game.js';

const $ = (id) => document.getElementById(id);
const nf = new Intl.NumberFormat('en');
const SCREENS = ['home', 'hangar', 'shop', 'combine'];
let screen = 'home';

function el(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'pressed') e.setAttribute('aria-pressed', v); else e[k] = v;
  }
  e.append(...kids);
  return e;
}
function showCoins() { document.querySelectorAll('[data-coins]').forEach((n) => { n.textContent = nf.format(save.coins); }); }

function go(name) {
  screen = name;
  SCREENS.forEach((s) => { $(s).hidden = s !== name; });
  $('panel').hidden = true;
  $('hud').hidden = true;
  if (name === 'home') drawHome();
  if (name === 'hangar') drawHangar();
  if (name === 'shop') drawShop();
  if (name === 'combine') drawCombine();
  showCoins();
}

// ---- Home ----
function drawHome() {
  if (game.mode !== 'menu') showMenu(save.level); else refreshMenu();
  $('levels').replaceChildren(...LEVELS.map((L, i) => el('button', {
    textContent: `${i + 1}. ${L.name}`, disabled: i >= save.unlocked, pressed: i === save.level,
    title: i >= save.unlocked ? 'Reach the portal in the level before this one' : '',
    onclick: () => { play('click'); save.level = i; store(); drawHome(); },
  })));
  drawSwitches();
  $('friendsBtn').textContent = save.friends ? `Friends: ${save.friends}` : 'Fly with friends';
  $('muteBtn').textContent = save.muted ? 'Sound is off' : 'Sound is on';
  $('resetBtn').textContent = 'Restart the whole game';
  $('resetBtn').classList.remove('sure');
}

function fly(index) {
  SCREENS.forEach((s) => { $(s).hidden = true; });
  $('panel').hidden = true;
  $('hud').hidden = false;
  document.activeElement?.blur();
  startLevel(index, save.under);
  $('hudLevel').textContent = `Level ${index + 1}: ${LEVELS[index].name}`;
  game.mode = 'paused';
  waiting = { index };
  panel(`Level ${index + 1}`, ['Press Space to start'], [['Start', choose, ''], ['Home', goHome]]);
}

// ---- The switches at the top: magic code on or off, and above water or underwater ----
function switches(water, changed) {
  const group = (name, options, now, set) => el('div', { className: 'switch', role: 'group', ariaLabel: name },
    ...options.map(([text, v]) => el('button', { textContent: text, pressed: now === v, onclick: () => { play('click'); set(v); store(); changed(); } })));
  return [el('span', { textContent: 'Magic code' }), group('Magic code', [['On', true], ['Off', false]], save.julius, (v) => { save.julius = v; }),
    ...(water ? [group('Where you start', [['Above water', false], ['Underwater', true]], save.under, (v) => { save.under = v; })] : [])];
}
const drawSwitches = () => $('switches').replaceChildren(...switches(true, drawSwitches));

// ---- Before you fly: underwater or above water? ----
let waiting = null; // the level that is about to start
function choose() {
  waiting.asked = true;
  const say = el('input', { id: 'say', placeholder: 'Type it here', autocomplete: 'off', maxLength: 30, ariaLabel: 'Type underwater or above water' });
  const note = el('p', { className: 'code', role: 'status' });
  const top = el('div', { className: 'switches' });
  const tell = () => {
    top.replaceChildren(...switches(false, tell));
    note.hidden = !save.julius;
    note.textContent = Object.keys(save.owned).length ? 'The magic code is on! All your creatures fly with you.' : 'The magic code is on! Buy creatures in the Creature Store and they will fly with you.';
  };
  say.autocapitalize = 'off'; say.spellcheck = false;
  say.oninput = () => {
    const word = say.value.toLowerCase().replace(/[^a-z]/g, '');
    if (word.endsWith('julius')) { save.julius = true; store(); say.value = ''; play('evolve'); tell(); }
    else if (word === 'underwater') begin(true);
    else if (word === 'abovewater') begin(false);
  };
  say.onkeydown = (e) => {
    if (e.key !== 'Enter') return;
    const word = say.value.toLowerCase().trim();
    if (word.startsWith('under')) begin(true); else if (word.startsWith('above')) begin(false); else if (!word) begin(save.under); else say.value = '';
  };
  panel('Underwater or above water?', [top, say, note], [['Above water', () => begin(false), save.under ? '' : 'chosen'], ['Underwater', () => begin(true), save.under ? 'blue chosen' : 'blue']]);
  tell();
  if (!document.body.classList.contains('touching')) say.focus({ preventScroll: true }); // no pop-up keyboard on phones
}
function begin(under) {
  const { index } = waiting;
  waiting = null;
  save.under = under;
  startLevel(index, under);
  resume();
  toast('Go!', 'good');
}

// ---- Hangar ----
function drawHangar() {
  $('jets').replaceChildren(...JETS.map((j) => {
    const owned = save.jets.includes(j.id), on = save.jet === j.id;
    const card = el('article', { className: `jet${on ? ' on' : ''}` },
      el('img', { src: jetPic(j), alt: '' }), el('h3', { textContent: j.name }), el('p', { textContent: j.power }),
      el('button', {
        className: `act ${owned ? 'quiet' : 'gold'}`,
        disabled: on || (!owned && save.coins < j.price),
        textContent: on ? 'Flying this one' : owned ? 'Fly this jet' : save.coins < j.price ? `Needs ${nf.format(j.price)} coins` : `Buy for ${nf.format(j.price)}`,
        onclick: () => {
          if (!owned) { buyJet(j); play('win'); } else play('click');
          goFirst(j, save.mix.jets.length > 0); drawHangar(); showCoins(); refreshMenu();
        },
      }));
    if (j.magic || j.all) card.append(el('button', { className: 'act quiet magic', textContent: 'See the 25 powers', onclick: () => { play('click'); magicPanel(); } }));
    if (owned && j.price) card.append(el('button', {
      className: 'act sell', textContent: `Sell for ${nf.format(jetValue(j))}`,
      onclick: () => { if (sellJet(j)) { play('coin'); drawHangar(); showCoins(); refreshMenu(); } },
    }));
    card.style.setProperty('--jet', j.color);
    return card;
  }));
}

// ---- Creature Store ----
let chosen = null;
function drawShop() {
  if (chosen === null) chosen = save.partner ?? 0;
  const grid = $('grid'), at = grid.scrollTop;
  grid.replaceChildren(...LEVELS.flatMap((L, i) => {
    const here = CREATURES.filter((c) => c.level === i);
    const got = here.filter((c) => save.caught.includes(c.id)).length;
    return [
      el('h3', {}, L.name, el('small', { textContent: i < WILD_FROM ? 'Only in the store' : save.bonus.includes(i) ? `All caught! You won ${nf.format(LEVEL_BONUS)} coins` : `Caught ${got} of ${here.length}. Catch them all for ${nf.format(LEVEL_BONUS)} coins` })),
      el('div', { className: 'tiles' }, ...here.map((c) => {
        const lvl = save.owned[c.id], owned = lvl !== undefined;
        return el('button', {
          className: `tile${owned ? ' owned' : ''}${save.julius && save.partner === c.id ? ' partner' : ''}`, pressed: chosen === c.id,
          onclick: () => { play('click'); chosen = c.id; drawShop(); },
        }, el('img', { src: creaturePic(c, owned ? formOf(lvl) : 0), alt: '' }), creatureName(c, lvl ?? 0),
        el('span', { className: 'sub', textContent: owned ? (save.julius && save.partner === c.id ? `Level ${lvl}, goes first` : `Level ${lvl}`) : `${nf.format(c.price)} coins` }));
      })),
    ];
  }));
  grid.scrollTop = at;
  drawDetail();
}

function drawDetail() {
  const c = CREATURES[chosen], lvl = save.owned[c.id], owned = lvl !== undefined, form = owned ? formOf(lvl) : 0;
  const kids = [el('img', { src: creaturePic(c, form), alt: '' }), el('h3', { textContent: creatureName(c, lvl ?? 0) })];
  if (!owned) {
    kids.push(el('p', { textContent: `${c.level < WILD_FROM ? '' : `Flies in level ${c.level + 1}, ${LEVELS[c.level].name}. `}${save.julius ? 'Every creature you own is one more life when you crash.' : 'Add it to your jet on the Combine screen to use its power.'}` }), el('p', { className: 'power-line secret', textContent: 'Its power is a surprise. Buy it to find out!' }));
    kids.push(el('button', {
      className: 'act gold', disabled: save.coins < c.price, textContent: `Buy for ${nf.format(c.price)} coins`,
      onclick: () => { save.coins -= c.price; buyCreature(c.id); store(); play('catch'); drawShop(); showCoins(); meet(c); },
    }));
  } else {
    const bar = el('div', { className: 'bar' }, el('div'));
    bar.firstChild.style.width = `${lvl}%`;
    kids.push(el('p', { textContent: `Level ${lvl} of ${MAX_LEVEL}.${save.julius ? ` Survives ${crashesFor(lvl)} crash${form ? 'es' : ''}.` : ''}` }), bar, powerLine(powerOf(c, lvl)));
    const feed = (n) => {
      const levels = Math.min(n, MAX_LEVEL - lvl), cost = levels * FEED_COST;
      return el('button', {
        className: 'act gold', disabled: levels === 0 || save.coins < cost,
        textContent: levels === 0 ? 'Top level' : `+${levels} level${levels > 1 ? 's' : ''}: ${cost} coins`,
        onclick: () => {
          save.coins -= cost; save.owned[c.id] = lvl + levels; store();
          const next = formOf(lvl + levels);
          play(next > form ? 'evolve' : 'power');
          if (next > form) toast(`${c.names[form]} evolved into ${c.names[next]}! Its power grew!`, 'good');
          drawShop(); showCoins();
        },
      });
    };
    kids.push(lvl >= MAX_LEVEL ? feed(1) : el('div', { className: 'row' }, feed(1), feed(10)));
    if (save.julius) kids.push(el('button', {
      className: 'act quiet', disabled: save.partner === c.id, textContent: save.partner === c.id ? 'You ride this one first' : 'Ride this one first',
      onclick: () => { save.partner = c.id; store(); play('click'); drawShop(); },
    }));
    kids.push(el('button', {
      className: 'act sell', textContent: `Sell for ${nf.format(creatureValue(c.id))}`,
      onclick: () => { if (sellCreature(c.id)) { play('coin'); drawShop(); showCoins(); } },
    }));
  }
  kids.push(el('div', { className: 'forms' }, ...c.names.map((name, i) => el('figure', { className: owned && i === form ? 'now' : '' },
    el('img', { src: creaturePic(c, i), alt: '' }), el('figcaption', {}, name, el('small', { textContent: i ? `Level ${EVOLVE_AT[i - 1]}` : 'Start' }))))));
  $('detail').replaceChildren(...kids);
}

// A creature's power: its name, then what it does.
const powerLine = (w) => el('p', { className: 'power-line' }, el('b', { textContent: w.name }), w.text);
// You find out what a creature can do when you get it.
function meet(c) {
  const lvl = save.owned[c.id], w = powerOf(c, lvl);
  panel(`You got ${creatureName(c, lvl)}!`, [el('img', { className: 'meet', src: creaturePic(c, formOf(lvl)), alt: '' }), 'Its power is', powerLine(w),
    `${save.julius ? 'It works when you ride it. Combine it with your jet and it works all the time.' : 'Click Combine on the home screen to add it to your jet.'} It gets stronger each time it evolves.`],
  [['Great!', () => { $('panel').hidden = true; }, '']]);
}

// The list of everything the Magic Jet can do.
function magicPanel() {
  panel('25 magic powers', [el('div', { className: 'spells' }, ...MAGIC.map((w, i) => el('p', { className: 'power-line' }, el('b', {}, `${i + 1}. ${w.name}`, ...(w.key ? [el('kbd', { textContent: w.key })] : [])), w.text)))],
    [['Great!', () => { $('panel').hidden = true; }, '']]);
}

// ---- Combine ----
function drawCombine() {
  const now = mixed(save), mine = JETS.filter((j) => save.jets.includes(j.id)), jets = mine.filter((j) => j.price && j.id !== save.jet), pets = CREATURES.filter((c) => c.id in save.owned);
  const flip = (list, id) => { play('click'); const at = list.indexOf(id); if (at < 0) list.push(id); else list.splice(at, 1); store(); drawCombine(); };
  const grid = $('mixGrid'), at = grid.scrollTop;
  const tile = (pic, name, sub, on, fixed, onclick) => el('button', { className: `tile owned${on ? ' mixed' : ''}`, pressed: on, disabled: fixed, onclick },
    el('img', { src: pic, alt: '' }), name, el('span', { className: 'sub', textContent: sub }));
  grid.replaceChildren(
    el('h3', {}, 'First in the queue', el('small', { textContent: mine.length > 1 ? 'This is the one you fly and see. Tap another to put it first' : 'Buy more jets in the Hangar to change this' })),
    el('div', { className: 'tiles first' }, ...mine.map((j) => { const first = j.id === save.jet; return tile(jetPic(j), j.name, first ? 'Goes first' : 'Put first', first, first, () => { goFirst(j, true); play('power'); refreshMenu(); drawCombine(); }); })),
    ...(jets.length ? [el('h3', {}, 'Combine these jets with it', el('small', { textContent: 'Tap one to add its power' })),
      el('div', { className: 'tiles' }, ...jets.map((j) => { const inside = !j.all && now.jets.some((k) => k.all), on = inside || now.jets.includes(j); return tile(jetPic(j), j.name, inside ? 'In the Dragon Jet' : on ? 'In the mix' : 'Add', on, inside, () => flip(save.mix.jets, j.id)); }))] : []),
    el('h3', {}, 'Your creatures', el('small', { textContent: pets.length ? 'Tap one to add its power' : 'Buy creatures in the Creature Store to mix them' })),
    el('div', { className: 'tiles' }, ...pets.map((c) => { const lvl = save.owned[c.id], on = now.creatures.includes(c.id); return tile(creaturePic(c, formOf(lvl)), creatureName(c, lvl), powerOf(c, lvl).name, on, false, () => flip(save.mix.creatures, c.id)); })));
  grid.scrollTop = at;
  const lead = mine.find((j) => j.id === save.jet), extra = now.jets.length - 1 + now.creatures.length;
  const more = pets.some((c) => !now.creatures.includes(c.id)) || (!now.jets.some((j) => j.all) && jets.some((j) => !now.jets.includes(j))) || (!lead.all && jets.some((j) => j.all && !now.jets.includes(j)));
  $('mixList').replaceChildren(
    el('img', { src: jetPic(lead), alt: '' }), el('h3', { textContent: extra ? `${lead.name} + ${extra}` : lead.name }),
    el('p', { textContent: extra ? 'You fly one jet with all these powers:' : 'Pick jets and creatures to add their powers to this jet.' }),
    el('div', { className: 'row' },
      el('button', { className: 'act', textContent: 'Fly', onclick: () => { play('click'); screen = 'home'; fly(save.level); } }),
      ...(more ? [el('button', { className: 'act gold', textContent: 'Combine all', onclick: () => { combineAll(); play('evolve'); drawCombine(); } })] : []),
      ...(extra ? [el('button', { className: 'act quiet', textContent: 'Clear', onclick: () => { save.mix = { jets: [], creatures: [] }; store(); play('click'); drawCombine(); } })] : [])),
    ...now.jets.map((j) => powerLine({ name: j.name, text: j.power })),
    ...now.creatures.map((id) => powerLine(powerOf(CREATURES[id], save.owned[id]))));
}

// ---- Pop-ups ----
function panel(title, lines, buttons) {
  $('panelBox').replaceChildren(el('h2', { id: 'panelTitle', textContent: title }), ...lines.map((t) => (typeof t === 'string' ? el('p', { textContent: t }) : t)),
    el('div', { className: 'stack' }, ...buttons.map(([text, fn, cls = 'quiet']) => el('button', { className: `act ${cls}`, textContent: text, onclick: () => { play('click'); fn(); } }))));
  $('panel').hidden = false;
  $('panelBox').querySelector('button').focus({ preventScroll: true });
}
const goHome = () => { waiting = null; game.mode = 'out'; go('home'); };
const report = (r) => [
  el('p', { className: 'far', textContent: r.percent === 100 ? `You flew all the way through ${LEVELS[r.index].name}!` : `You got ${r.percent}% of the way through ${LEVELS[r.index].name}.` }),
  r.best ? el('p', { className: 'best', textContent: "That's your furthest yet!" }) : `Your furthest is ${save.best[r.index]}%.`,
  `You got ${nf.format(r.coins)} coin${r.coins === 1 ? '' : 's'}${r.index < WILD_FROM ? '' : ` and caught ${r.caught} creature${r.caught === 1 ? '' : 's'}`}.`,
  ...(r.bonus ? [`Your powers gave you ${r.bonus} of those coins at the portal.`] : []),
];
game.on.over = (r) => panel('Crashed!', [...report(r), ...(r.change > 0 ? [`Your wood shield gave you ${r.change} coins.`] : [])],
  [['Try again', () => fly(r.index), ''], ['Home', goHome]]);
game.on.won = (r) => {
  if (r.last) panel('You beat the game!', report(r), [['Fly it again', () => fly(r.index), ''], ['Home', goHome]]);
  else panel('Through the portal!', [...report(r), `Next is ${LEVELS[r.index + 1].name}. It's faster!`], [['Next level', () => fly(r.index + 1), ''], ['Fly it again', () => fly(r.index)], ['Home', goHome]]);
};

// Pretend friends
function friendsPanel() {
  const pick = el('div', { className: 'pick', role: 'group', ariaLabel: 'How many friends' }, ...[0, 1, 2, 3].map((n) => el('button', {
    textContent: n, pressed: save.friends === n, onclick: () => { save.friends = n; store(); play('click'); friendsPanel(); },
  })));
  const names = [0, 1, 2].slice(0, save.friends).map((i) => el('label', {}, `Friend ${i + 1}`,
    el('input', { value: save.names[i], maxLength: 12, placeholder: 'Type a name', autocomplete: 'off', oninput: (e) => { save.names[i] = e.target.value.trim(); store(); } })));
  panel('Friends', ['How many pretend friends fly with you?', pick, ...names], [['Done', () => { $('panel').hidden = true; drawHome(); }, '']]);
  pick.children[save.friends].focus({ preventScroll: true });
}
$('friendsBtn').onclick = () => { play('click'); friendsPanel(); };

function pause() {
  if (game.mode !== 'fly') return;
  game.mode = 'paused'; engineSound(0); store();
  panel('Paused', [], [['Keep flying', resume, ''], ['Home', goHome]]);
}
function resume() { $('panel').hidden = true; document.activeElement?.blur(); held.clear(); steer(); game.mode = 'fly'; }

let toastTimer;
function toast(text, tone = 'good') {
  const t = $('toast');
  t.textContent = text; t.className = `show ${tone}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.className = tone; }, 1300);
}
game.on.toast = toast;

// ---- HUD ----
// Which special buttons you have, and their keys. Double moves to F when Roll needs Q.
function powerKeys() {
  const have = status().p.mods.buttons;
  const magic = Object.fromEntries(MAGIC.filter((w) => w.key).map((w) => [w.button, w.key]));
  return ['roll', 'double', 'hover', ...Object.keys(magic)].filter((k) => have.includes(k)).map((k) => [k, magic[k] || (k === 'hover' ? 'E' : k === 'double' && have.includes('roll') ? 'F' : 'Q')]);
}
const shown = {};
function put(key, value, fn) { if (shown[key] !== value) { shown[key] = value; fn(value); } }
function drawHud() {
  const { p, course, levelCreatures, riderPower } = status();
  put('coins', save.coins, (v) => { $('hudCoins').lastElementChild.textContent = nf.format(v); });
  put('double', p.star > 0, (v) => $('hudCoins').classList.toggle('double', v));
  put('shields', p.shields, (v) => $('shields').replaceChildren(...Array.from({ length: v }, () => el('i'))));
  put('hp', p.riding ? p.hp : -1, (v) => { $('rider').hidden = v < 0; $('rider').textContent = v > 1 ? `Riding: ${v} chances` : 'Riding: 1 chance'; });
  put('riderPower', riderPower?.name || '', (v) => { $('riderPower').hidden = !v; $('riderPower').textContent = v; });
  put('team', p.team.length, (n) => { $('team').hidden = n === 0; $('team').textContent = `${n} creature${n === 1 ? '' : 's'} with you`; });
  put('lives', !p.riding && p.mods.chances > 1 ? p.chances : -1, (v) => { $('lives').hidden = v < 0; $('lives').textContent = v > 1 ? `${v} chances` : 'Last chance!'; });
  const keys = powerKeys();
  put('power', `${keys}${p.doubles}${p.twin}${p.rollWait > 0}${p.mine}${!!p.tun}${Object.values(p.uses)}${p.buildWait > 0}${p.ghost > 0}${p.turbo > 10}`, () => {
    keys.forEach(([kind, key], i) => {
      const b = $('powers').children[i];
      b.dataset.kind = kind; b.hidden = false;
      b.replaceChildren(el('span', { textContent: { hover: 'Hover', roll: 'Roll', double: `Double (${p.doubles})`, tunnel: p.mine ? 'Go up' : 'Tunnel', build: 'Build', rush: `Turbo (${p.uses.rush})`, ghost: `Ghost (${p.uses.ghost})`, rain: `Coins (${p.uses.rain})` }[kind] }), el('kbd', { textContent: key }));
      b.disabled = kind === 'double' ? p.twin || p.doubles === 0 : kind === 'tunnel' ? !!p.tun && !p.mine : kind === 'build' ? p.buildWait > 0 : kind in p.uses ? !p.uses[kind] || (kind === 'ghost' && p.ghost > 0) || (kind === 'rush' && p.turbo > 10) : kind === 'roll' && p.rollWait > 0;
    });
    [...$('powers').children].slice(keys.length).forEach((b) => { b.hidden = true; });
  });
  put('track', Math.round(p.d / course.length * 200) / 2, (v) => { $('track').style.width = `${Math.min(100, v)}%`; });
  put('caught', `${course.index}:${save.caught.length}`, () => { $('hudCaught').hidden = $('throwTouch').hidden = course.index < WILD_FROM; $('hudCaught').textContent = `Caught ${levelCreatures.filter((c) => save.caught.includes(c.id)).length} of ${levelCreatures.length}`; });
  const bars = ['turbo', 'magnet', 'star'].filter((k) => p[k] > 0.01).map((k) => [k, POWERS[k].name, p[k] / (k === 'turbo' ? p.turboFull : POWERS[k].seconds), POWERS[k].color, Math.ceil(p[k])]);
  if (p.ghost > 0) bars.push(['ghost', 'Ghost', p.ghost / GHOST_SECONDS, '#e6dcff', Math.ceil(p.ghost)]);
  if (p.mods.buttons.includes('hover')) bars.push(['hover', 'Hover', p.fuel, '#b5ecff', '']);
  put('bars', bars.map((b) => b[0]).join(), () => $('timers').replaceChildren(...bars.map((b) => { const d = el('div', {}, el('span'), el('i')); d.style.setProperty('--c', b[3]); return d; })));
  bars.forEach((b, i) => {
    const d = $('timers').children[i];
    const text = `${b[1]} ${b[4]}`;
    if (d.firstChild.textContent !== text) d.firstChild.textContent = text;
    d.lastChild.style.width = `${b[2] * 100}%`;
  });
}

// ---- Keys ----
const KEYS = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right' };
const held = new Set();
function steer() {
  input.x = held.has('right') - held.has('left');
  input.y = held.has('up') - held.has('down');
}
addEventListener('keydown', (e) => {
  unlockSound();
  if (waiting) {
    if (e.code === 'Escape' && !e.repeat) goHome();
    else if (e.code === 'Space' && !waiting.asked) { e.preventDefault(); if (!e.repeat) { play('click'); choose(); } }
    return;
  }
  if (game.mode !== 'fly') { if (game.mode === 'paused' && e.code === 'Escape' && !e.repeat) resume(); return; }
  if (KEYS[e.code]) { held.add(KEYS[e.code]); steer(); e.preventDefault(); }
  if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) throwBall(); }
  if (e.code === 'KeyE') input.hover = true;
  const kind = e.repeat || e.code === 'KeyE' ? null : powerKeys().find(([, key]) => e.code === `Key${key}`);
  if (kind) usePower(kind[0]);
  if ((e.code === 'KeyP' || e.code === 'Escape') && !e.repeat) pause();
});
addEventListener('keyup', (e) => {
  if (KEYS[e.code]) { held.delete(KEYS[e.code]); steer(); }
  if (e.code === 'KeyE') input.hover = false;
});
addEventListener('blur', () => { held.clear(); steer(); input.hover = false; pause(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

// ---- Phone joystick: pull a little for single, all the way to the edge for double ----
const stick = $('stick'), knob = $('knob');
let finger = null;
const stepped = (v) => (Math.abs(v) < 0.22 ? 0 : Math.sign(v) * (Math.abs(v) < 0.72 ? 0.5 : 1));
function pull(e) {
  const r = stick.getBoundingClientRect(), half = r.width / 2;
  let x = (e.clientX - r.left - half) / (half * 0.72), y = (e.clientY - r.top - half) / (half * 0.72);
  const len = Math.hypot(x, y);
  if (len > 1) { x /= len; y /= len; }
  knob.style.transform = `translate(${x * half * 0.72}px, ${y * half * 0.72}px)`;
  input.x = stepped(x); input.y = -stepped(y);
  stick.dataset.x = input.x; stick.dataset.y = input.y;
}
function letGo() {
  finger = null; input.x = input.y = 0; knob.style.transform = '';
  stick.dataset.x = stick.dataset.y = 0;
}
stick.addEventListener('pointerdown', (e) => { e.preventDefault(); unlockSound(); finger = e.pointerId; stick.setPointerCapture(finger); pull(e); });
stick.addEventListener('pointermove', (e) => { if (e.pointerId === finger) pull(e); });
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) stick.addEventListener(type, letGo);
if (matchMedia('(pointer: coarse)').matches) document.body.classList.add('touching');
addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') document.body.classList.add('touching'); }, true);
document.addEventListener('contextmenu', (e) => { if (document.body.classList.contains('touching')) e.preventDefault(); });
$('throwTouch').addEventListener('pointerdown', (e) => { e.preventDefault(); throwBall(); });
for (const b of $('powers').children) {
  b.addEventListener('pointerdown', (e) => { e.preventDefault(); if (b.dataset.kind === 'hover') input.hover = true; else usePower(b.dataset.kind); });
  for (const type of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(type, () => { if (b.dataset.kind === 'hover') input.hover = false; });
}

// ---- Buttons ----
document.addEventListener('click', unlockSound, true);
document.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => { play('click'); go(b.dataset.go); }));
$('flyBtn').onclick = () => { play('click'); fly(save.level); };
$('pauseBtn').onclick = pause;
$('muteBtn').onclick = () => { save.muted = !save.muted; store(); drawHome(); play('click'); };
$('resetBtn').onclick = (e) => {
  if (!e.target.classList.contains('sure')) { e.target.classList.add('sure'); e.target.textContent = 'This deletes everything. Click again to do it'; return; }
  resetSave(); chosen = null; showMenu(0); go('home');
};

initGame(view);
go('home');
if (givenBack.length) {
  panel('Coins for you!', givenBack.map(([name, n]) => `The ${name} got cheaper, so you get ${nf.format(n)} coins back.`), [['Great!', () => { $('panel').hidden = true; }, '']]);
  play('win');
}
let last = performance.now();
renderLoop(last);
function renderLoop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (screen === 'home') {
    if (game.mode !== 'paused') update(dt);
    if (game.mode !== 'menu' || !$('home').hidden) draw(game.mode === 'paused' ? 0 : dt);
    if (!$('hud').hidden) drawHud();
  }
  requestAnimationFrame(renderLoop);
}
window.flymon = { game, input, status, update, draw, save, store, startLevel, throwBall, usePower, lanePoint, getQuality, tunnelWay }; // handy for testing in the console
