# Julius's Game

A 3D flying game for ages 7 and up. Fly your jet down the creek, dodge everything, and collect all 55 creatures.

**Play it: https://dasteve101.github.io/flymon/**

## Controls

| | Computer | Phone |
|---|---|---|
| Steer | W A S D or arrow keys | Pull the circle. Pull it to the edge to go double |
| Throw the ball | Space | Throw button |
| Special power | Roll: Q. Double: Q, or F if you also have Roll. Hover: hold E. Magic: T, B, K, G and C | The button above Throw |
| Pause | P or Esc | Pause button |

Wild creatures only fly in levels 4, 5 and 6. You can't crash into them, only catch them. A creature turns the colour of your jet when it is exactly the right distance away. Throw then.

Each level has a main creek full of obstacles and two quieter paths. Follow the glowing arrows to find them. Every jet can also dive under the water.

## Jets

You fly one jet at a time. Choose it in the hangar before you take off. You can sell a jet there and get back every coin you paid for it.

| Jet | Coins | Power |
|---|---|---|
| Night | Free | None |
| Water | 300 | 2 chances |
| Air | 500 | Very accurate steering |
| Wooden | 1,000 | Zip roll that shoots you sideways, and 5 coins when you crash out |
| Fire | 3,000 | Makes a second jet, 5 times |
| Ice | 20,000 | Stays still in the air |
| Magic | 30,000 | 25 magic powers |
| Dragon | 50,000 | Every other jet's power, and a triple shield |

Before each flight, press Space and choose underwater or above water. Underwater means you stay down there the whole way. Above water means you start in the air, and you can dive whenever you like.

Creatures come from the Creature Store. Combine them with your jet to use their powers. There is also a magic code, which you turn on or off at the top of the home screen. With it, all your creatures fly along with you, in the air and under the water, and each one is an extra life. They all come back for the next flight. The rider's sleeves match your jet, and their shirt has six of the game's creatures on it. Levels 1, 2 and 3 have extra coins. Crashing never costs you anything. Catching wild creatures earns 10 coins each, and 1,000 for catching every kind in a level.

Creatures have four forms. They evolve at levels 25, 50 and 75. You can sell a creature in the store and get back what you paid, plus every coin you spent on its levels.

## Powers and combining

Every creature has a power. The game tells you what it is when you buy the creature. It works when you combine the creature with your jet, or while you ride it, and it gets stronger each time it evolves.

Click Combine to choose which jet goes first in the queue. That's the one you fly and see. Then add the powers of your other jets and your creatures to it, or click Combine all. Creature powers in the mix keep working after your jet crashes.

The world is a small model and the jets are toys. The fastest you can fly without turbo is 1 metre a second at that size.

## Magic powers

The Magic Jet has 25 powers, and the Dragon Jet has them too. Click "See the 25 powers" in the Hangar for the whole list. Most of them work by themselves. These have a key, or a button on a phone:

| Key | Power |
|---|---|
| T | Dig a tunnel under the creek, as often as you like. Press T again, or hold W against the roof, to come up |
| B | Build a wall, a castle or a rainbow that only you can fly through |
| K | Turbo for 30 seconds, twice in each level |
| G | Be a ghost and fly through everything for 5 seconds, 3 times in each level |
| C | Coin rain, twice in each level |

You can stay in a tunnel as long as you want, because the portal is inside it. Tunnels stay there for your next flights, up to ten in each level. Any jet can fly into one from under the water. More rocks fall in every flight.

## Changing the game

There is nothing to build. Edit a file, push it, and the website updates.

- `js/creatures.js`: names, looks and prices of the creatures
- `js/powers.js`: what every creature's power does
- `js/data.js`: jets, prices, level speeds and colours, power-ups
- `js/level.js`: obstacles, coins, paths and how the birds move
- `js/magic.js`: the Magic Jet's 25 powers
- `js/tunnel.js`: the shape of the tunnels and the rocks in them
- `js/models.js`: what the jets, creatures and obstacles look like
- `js/world.js`: the land, water, sky and light

To try it on your own computer, run `python3 -m http.server` in this folder and open http://localhost:8000.

Progress, and any friends' names you type, are saved only in your own browser.

Made with [three.js](https://threejs.org) (MIT) and the Lilita One font (OFL).
