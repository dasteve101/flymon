// The Magic Jet's 25 powers. key is the button for the ones you press. add puts the others into the mix, like the creatures' powers.
// No graphics here, so it can be tested on its own.
export const GHOST_SECONDS = 5, RUSH_SECONDS = 30, BUILD_WAIT = 3;
export const USES = { ghost: 3, rush: 2, rain: 2 }; // how many times in each level
export const MAGIC = [
  { name: 'Tunnel', key: 'T', button: 'tunnel', text: 'Dig a tunnel under the creek. Press it again to come up. Dig as many as you like!' },
  { name: 'Coin Magnet', text: 'All the coins come to you.', add: (m) => { m.magnet = true; } },
  { name: 'Endless Tunnel', text: 'Stay in your tunnel as long as you want. The portal is inside it!' },
  { name: 'Magic Builder', key: 'B', button: 'build', text: 'Build a wall, a castle or a rainbow. Only you can fly through it! Birds, shots and the enemy plane can\'t.' },
  { name: 'Speedy Digger', text: 'No waiting between tunnels, and you can dig at turbo speed.' },
  { name: 'Super Turbo', key: 'K', button: 'rush', text: `Turbo for ${RUSH_SECONDS} seconds. Works twice in each level.` },
  { name: 'Ghost', key: 'G', button: 'ghost', text: `Fly through everything for ${GHOST_SECONDS} seconds. Works 3 times in each level.` },
  { name: 'Coin Rain', key: 'C', button: 'rain', text: 'Coins fall out of the sky. Works twice in each level.' },
  { name: 'Magic Wings', text: 'You steer 15% faster.', add: (m) => { m.nimble += 0.15; } },
  { name: 'Magic Shield', text: 'Start with a shield.', add: (m) => { m.shields += 1; } },
  { name: 'Shield Spell', text: 'When you have no shield, a new one grows after 30 seconds.', add: (m) => { m.regrow = Math.min(m.regrow, 30); } },
  { name: 'Second Try', text: 'Get an extra chance when you crash.', add: (m) => { m.chances += 1; } },
  { name: 'Lucky Coins', text: 'One in every 6 coins is worth 5.', add: (m) => { m.treasure += 1 / 6; } },
  { name: 'Portal Prize', text: 'Get 150 extra coins when you reach the portal.', add: (m) => { m.finish += 150; } },
  { name: 'Power Pull', text: 'Power-ups near you fly to you.', add: (m) => { m.fetch += 9; } },
  { name: 'Smash Spell', text: 'Smash through the first 2 things you hit.', add: (m) => { m.smash += 2; } },
  { name: 'Bird Bubble', text: 'The first 6 birds you hit just bounce off.', add: (m) => { m.birds += 6; } },
  { name: 'Shot Stopper', text: 'Blocks the first 4 shots from the enemy plane.', add: (m) => { m.block += 4; } },
  { name: 'Lucky Escape', text: 'After a crash, nothing can hit you for 2 more seconds.', add: (m) => { m.after += 2; } },
  { name: 'Sleepy Birds', text: 'Birds move from side to side 60% slower.', add: (m) => { m.sleepy += 0.6; } },
  { name: 'Longer Turbo', text: 'Turbo power-ups last 2 seconds longer.', add: (m) => { m.longer.turbo += 2; } },
  { name: 'Double Double', text: 'Double coins last 15 seconds longer.', add: (m) => { m.longer.star += 15; } },
  { name: 'Easy Catch', text: 'Catching wild creatures is easier. The right distance is 60% bigger.', add: (m) => { m.aim += 0.6; } },
  { name: 'Catch Prize', text: 'Get 10 extra coins for every wild creature you catch.', add: (m) => { m.catch += 10; } },
  { name: 'Magic Zap', text: 'Zaps the enemy plane, and beating it pays 50 extra coins.', add: (m) => { m.hunter += 1; } },
];
export const magicButtons = MAGIC.filter((w) => w.button).map((w) => w.button);
