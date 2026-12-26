# Flymon

A 3D flying game for ages 7 and up. Fly your jet down the creek, dodge everything, and catch all 55 creatures.

**Play it: https://dasteve101.github.io/flymon/**

## Controls

| | Computer | Phone |
|---|---|---|
| Steer | W A S D or arrow keys | Pull the circle. Pull it to the edge to go double |
| Throw the ball | Space | Throw button |
| Hover (Ice Jet) | Hold E | Hover button |
| Pause | P or Esc | Pause button |

A creature turns the colour of your jet when it is exactly the right distance away. Throw then.

## Changing the game

There is nothing to build. Edit a file, push it, and the website updates.

- `js/creatures.js`: names, looks and prices of the creatures
- `js/data.js`: jets, prices, level speeds and colours, power-ups
- `js/level.js`: obstacles, coins, paths and how the birds move

To try it on your own computer, run `python3 -m http.server` in this folder and open http://localhost:8000.

Progress, and any friends' names you type, are saved only in your own browser.

Made with [three.js](https://threejs.org) (MIT) and the Lilita One font (OFL).
