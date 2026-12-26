# Ride a bike through Porto

A first person 3D bike ride through the real streets of Porto, Portugal, in the browser. Inspired by [Ride a bike through New York](https://bikenyc.netlify.app/).

## Run it

The page is the `game/` folder: plain JavaScript modules and three.js, with no build step and nothing to install.

```sh
python3 -m http.server 8000 --directory game
```

Then open http://localhost:8000. It needs a web server, so opening `index.html` as a file does not work.

## Deploy it

Import the repository in Vercel and press Deploy. `vercel.json` already says what to publish: the `game/` folder, as it is. There are no environment variables.

After that, every push to `main` updates the live site and every pull request gets its own preview address.

## Checks

GitHub starts the game on every pull request: once as a computer, once as a phone, then one thumb riding on a phone, then a postcard and its link, then the downhill race, then the map and directions, then 16 robot riders. A merge goes live, so wait for the green ticks. The pictures each check took are at the bottom of its run page for a week.

To run them yourself you need Node 22 and Google Chrome (set `CHROME` to its path if it is not `/usr/bin/google-chrome`):

```sh
npm ci --prefix tools
node tools/start-test.mjs computer
node tools/start-test.mjs phone
node tools/ui-test.mjs
node tools/thumb-test.mjs
node tools/stuck-test.mjs
node tools/card-test.mjs
node tools/race-test.mjs
node tools/files-test.mjs
node tools/lights-test.mjs
node tools/redlight-test.mjs
node tools/rolling-test.mjs
node tools/robot.mjs 16 60
```

Chrome draws without a graphics card there, so the checks say nothing about speed, and the phone is Chrome with phone settings, not a real iPhone.

## What is where

| Folder | What it holds |
| --- | --- |
| `game/` | The whole website |
| `pipeline/` | Scripts that turn open map data and assets into the files in `game/` |
| `data/packs/` | Packed data between two pipeline steps |
| `tools/` | Pictures, robot riders and the interface test |
| `credits/` | Author, licence and source of every asset used |

`MODULES.md` explains how the pieces fit together. The pipeline and tools were written for the machine they first ran on, so some paths in them need changing elsewhere. The website itself does not depend on them.

## Credits and licences

Map data © OpenStreetMap contributors, under the Open Database License, by way of the Overture Maps Foundation. Business names from Overture Maps places (CDLA Permissive 2.0, with Foursquare data under Apache 2.0). All authors are listed in `game/credits.html`, and the licence texts are in `game/licences.txt`.
