# Ride a bike through Porto: how the pieces fit

Goal: a first person 3D bike ride through the real Porto, matching https://bikenyc.netlify.app in quality and charm. Plain ES modules, three.js 0.188 (WebGL2) from `game/lib`, no build step, no network beyond own files. `import * as THREE from 'three'` works in page code. Look at `game/js/*.js` first: they are short. `game/js/main.js` starts everything.

## Coordinates
Metres. x east, z south, y up (sea level is y=1 as `world.level`). Origin near São Bento station. From latitude and longitude: `x=(lon+8.6109)*83820`, `z=-(lat-41.1456)*111132`. Heading `yaw`: 0 looks north (−z), forward = (−sin yaw, −cos yaw), positive turns left (west).
The world is x −8000..4000, z −5000..2000.

## A module
One file `game/js/mods/<name>.js`, `export async function init(G)`. It is already listed in `modules.js`. Own only your files (plus assets under `game/assets/<name>/`); do NOT edit core files (`main, city, world, ride, stream, materials, style`, workers, index.html). If a core change is really needed, describe it in your final message. Other agents are writing the other modules right now: never touch or revert their files.

`G`: `THREE, scene, camera, renderer, canvas, params, still` (true in screenshots: no animation loop, about 60 frames then one picture), `touch`, `time`, `mode` ('load' | 'intro' | 'ride' | 'map' | 'pause'), `tick[]` functions `(dt,G)` each frame before the camera, `late[]` after it, `on(event,fn)`/`emit`, `ride` (pos Vector3, yaw, v, speed, steer, lean, crank, wheel, grade, surface, input{go,brake,turn,boost}, `dock(x,z)`, `place(x,z,yaw,y)`), `sunDir`, `sun`, `mat{building,concrete,stone,tar,water,quay,strip}`, `tex{gC,gN,wC,wN}` (array textures), `freeCamera` (set true to drive the camera yourself), `focus` (Vector3 to stream around).
Events: progress(0..1), ready, key(code), crash{speed}, land, edge, frame, fail.

`G.world`: `heightAt(x,z)`, `surfaceAt(x,z,y)`→{y,deck}, `maskAt(x,z)`→{road,paved,green,cobble,bike,sand} signed metres (null when far), `nearestStreet(x,z,max,{named,ride,y})`→{name,cls,x,z,y,dx,dz,w,dist,seg}, `addWall(ax,az,bx,bz,y0,y1)`, `addPost(x,z,r,y0,y1)`, `addDeck(ax,ay,az,bx,by,bz,halfWidth)` (rideable strip), `net` (street graph: off, px, pz, py, cls, name, names, w, fl, lv; classes in net.classes), `rails`, `props` (mapped trees, lamps, benches…: uint16 pairs ×scale +x0/z0), `index.named` ([name,x,z] of 2000+ named buildings). `G.hideAt(x,z)` in init removes the plain building at that point so a model can stand there. `G.houses` (loaded near the rider) lists footprints with walls: ef 0 party wall, 1 yard, 2 street front.
`js/style.js`: `houseStyle`, `wallGrid`, `splitWall` say exactly where the shader paints windows, so geometry can sit on them.

`G.streams.add({name,size,radius,build(cx,cz,x,z,size)→Object3D|null|Promise, dispose?})` builds squares near the rider and disposes them. Geometry disposed automatically unless `geometry.userData.keep`. `stream.js` has `Mesher` (box, quad, v → geometry()).

## Loading
Modules marked `'late'` in `modules.js` start once the start button shows, so nothing else may need them in `init` (use `G.traffic?.` and the like). With `?still` or `?nointro` everything loads before `ready`, as before. After adding, removing or renaming files that load before the start button, run `node tools/preload.mjs`. After writing any number pack into `game/`, run `python3 pipeline/11_tighten.py` last: it packs the same numbers smaller.

## Memory
Phones have little. Once the graphics card has a shape, the page drops its own copy (`js/lean.js`) for streams added with `lean:true` and for modules marked `'fixed'` in `modules.js`. Use these only if nobody reads or changes the numbers afterwards and no two shapes share them, otherwise three.js fails with "null". If the device takes the graphics away, the page loads again and puts the rider back.

## Phones
Safari on an iPhone ends the page without a word when it uses too much memory, even on the newest model (seen 2026-12-25 at about 1.5 GB). A picture takes width × height × 4 bytes in memory, a third more with mipmaps, however small its file is. So on a phone (`G.touch`, or `PHONE` in `lib.js`):
- big pictures have a smaller copy in `game/phone/`, made by `pipeline/12_phone.py` (run it after changing one of them) and fetched with `big(address)`; nothing over 1024 wide without need
- wrap a picture that never changes in `once(texture)`, so that the page forgets its own copy after sending it to the graphics card
- a new module may add at most about 15 MB of pictures and shapes together
After a crash the page comes back with `G.lite` 1, then 2 (`howLight` in `lean.js`): plain picture, fewer modules (list in `main.js`). `?lite=1` and `?lite=2` show it.

## One thumb
`touch()` in `js/mods/ui.js`: on a phone one thumb held anywhere on the canvas pedals, sideways steers, letting go brakes (`input.ease`, softer than `input.brake`), tapping and holding again within 0.3 s is fast, three quick taps ring the bell (`G.emit('bell')`, B on a keyboard). Power for fast waits until the thumb stays 0.2 s, and between taps the bike rolls, so ringing does not jerk it. The bell reaches people 24 m ahead and 7 m around: they look, step aside and up to three answer (`bell`, or `bell_cross` when they heard it a moment ago). Up and down do nothing on purpose. The labels show only while the bike stands. An iPhone since the 11 cannot feel a hard press. It listens on the canvas, so any `#ui` button above it still works. Never add a control that needs a second hand while riding. `node tools/thumb-test.mjs [outdir]` slides a real touch through all of it.

## Top bar
Everything a rider reads sits on one line at the top (`.top` in `js/mods/ui/hud.js`): round map, street or next turn, slope, speed, menu. Robson asked for it so that the street and the bike stay free: put nothing else on the screen while riding, new buttons go into the menu (`U.dress` in `js/mods/ui.js`). `fit(element, longest, shorter, …)` in `ui/shell.js` writes the first wording that fits on the line, `brief()` shortens Avenida to Av. A tap on the map or the street name opens the big map. The menu closes in three ways, so that nobody gets stuck: the cross where the menu icon was, the white Back to the ride button, and a tap on any empty part. A bike that needs fixing shows as a dot on the menu (`G.ui.hud.harm`), the button is in the menu, key R still works.

On a computer `.guide` (`js/mods/ui/hud.js`) shows every key whenever the bike stands still, and goes once it rolls. It never goes away for good. Two quick taps on W or the up arrow ring the bell (`ring` in `js/mods/ui.js`). Any new key must be added there, in `GUIDE` and `code`.

## Budget (whole page: 60 fps on a laptop)
Merge or instance. Your module: at most about 40 draw calls and 400k triangles in view, near details within about 90–160 m only, nothing over 3 ms per frame, build steps under 8 ms each. Downloads of your module under 1.5 MB (JPG, PNG or WebP only, never AVIF; GLB fine). No per-frame allocation. Shadow casting only where it shows.

## Look
Late golden afternoon, sun in the south-west. Real Porto: grey granite, azulejo, narrow tall houses, wrought iron, terracotta. Materials: MeshStandardMaterial; physically plausible roughness. Names on shops, restaurants, supermarkets, lodges and boats are the REAL ones (the user asked for it), written as plain lettering in fitting type and colours; never copy a logo drawing or a trademarked emblem. No emoji. Text in the game: English with Portuguese flavour, never use "—", "–", " - ", ";" or "•" in visible text.

## Free assets
Poly Haven (CC0) is reachable: `https://api.polyhaven.com/assets?t=models|textures`, `https://api.polyhaven.com/files/<id>`; `pipeline/ph.py` shows how. Resize hard. npm, PyPI and GitHub are reachable. Only CC0, CC BY, MIT, OFL or similar, from the official source. Write every asset used (name, author, licence, link, changes) to `credits/<module>.json` as a list of {name,by,licence,url,changes}. Procedural geometry and canvas textures are often better than hunting.

## Looking at it
`node tools/shot.mjs /tmp/you/a.jpg "at=-220,100&only=yourmodule" 900 560` renders a still in about 5 seconds (prints errors, triangles, calls). Query: `at=x,z[,height]` stand on the nearest street, `rev` face back, or `x=&z=&yaw=&pitch=&up=metres above ground` (or `y=`) for a free camera, `only=` / `skip=` modules, `EVAL='js expression'` env prints a value. `tools/sheet.sh out.jpg "q1" "q2" …` for several side by side. Look at your pictures critically with the Read tool, compare with what you know of the real place, and iterate until it looks good: aim for the quality of a finished game, not a sketch. Delete nothing of others. Keep your final message under 200 words: what exists, known gaps, any core change you need.

## Real places
`game/world/places.json` (pipeline/09_places.py): {trades, list:[[x,z,nx,nz,width,trade,name,size]], loose:[[x,z,trade,name]]}. x,z is the middle of a real shop front on a street wall of the houses in houses.json, nx,nz points to the street, width in metres, size 2 supermarket, 1 chain, 0 the rest. `loose` ones found no ordinary house wall (kiosks, market halls, buildings replaced by landmarks).

## House styles
`js/style.js` `TYPES` holds the kinds of Porto house: ribeira, bourgeois (tiled, 19th century), granite, cottage, villa, estado (1930 to 1960 plaster), brick and flats. `typeOf` chooses by quarter, storeys and size; colours, tiles, windows, balconies, shutters and frames follow from the kind. Window sizes live in `WIN` and `WINM`, which the far shader in `js/materials.js` reads too, so change them only there.

## Facts by hand
`pipeline/known_*.json` hold what the map lacks for single buildings and squares: storeys, height, wall, colours by map id, plus slabs, lawns, hedges, trees and parked cars. Facts that are estimates say so in `about`. After a change: `03_pack.py buildings` (add `props masks walls` for the rest), `05_bundle.py`, `06_web.py`, `13_level.py`, `07_shade.py`. Never take facts from Google imagery. `js/mods/ribeira.js`, `js/mods/foz.js` and `js/mods/avenida.js` (Aliados palaces, São João theatre, Majestic, Misericórdia) add what no footprint can say. A building named here is drawn from its own outline, its map parts are ignored. `11_brick.py` adds the brick layer once.
`pipeline/01b_heights.py` fetches the EUBUCCO height estimates (ODbL) into data/heights.npz, which 03_pack.py mixes with its own guess where nobody counted storeys. Entries in known_*.json marked "from a photo" were read off openly licensed Wikimedia Commons photos, listed in credits/houses.json. Do not take facts from Google Street View: its terms forbid it.

`03_pack.py masks` also fills the blank ground between street and house: paved at flats and in old quarters, short grass at houses further out.

## Level ground
Every street is flat from side to side, pavements included, and only climbs along its way. `pipeline/13_level.py` makes it so: it refines the ground of 03_pack.py to a grid of 2.5 m, gives streets that run side by side one height, and lets every corner a street touches take the height of the middle of that street. Then it puts streets, rails and house feet on the new ground. Order after any rebuild: `03_pack.py`, `05_bundle.py`, `06_web.py`, `13_level.py`, `11_tighten.py` last. The page needs step 13, the ground of 06 alone does not load. `python3 tools/tilt.py --worst` measures the side tilt of the whole city and lists the worst spots.
`world.H` holds half centimetres, so ask `heightAt`, never `H` itself. The page draws the finer corners only in squares that are not flat.

## Sky
`js/mods/weather.js`: `G.setSky(evening|cloudy|rain|night)`, chosen in the pause menu, `?sky=rain` for stills. Shaders that include `FARSUN` can read `uWet` and `uNight`. Every street lamp reports itself through `G.lampAt`; at night the nearest 6 (3 on a phone) are real lights, the rest only glow. The lights are made the first time night is chosen, so other skies cost nothing extra.

## Crashes
`ride.hit(speed,nx,nz,{kind,x,z})` in `js/ride.js` is the one door for every collision: under 2.8 m/s a brush, up to 6.9 a knock (short stop, bars wrench), above that `ride.fall` (over the bars, lying, back on the bike). `speed` is how fast both closed in, n points from the thing to the rider. Events: crash{speed,hard,kind,x,z}, body{x,z,speed} when somebody meets the ground, land. `js/fall.js` is the falling body, `G.crew.drop(person,velocity)` in `people.js` lets anybody fall, `person.fall` is set until they stand again. At most 6 at once, 3 on a phone. People who look away often notice a fast bicycle too late, the bell warns them. `node tools/crash-test.mjs [outdir]` checks it all.

What stays behind is in `js/mods/damage.js` (`G.damage`). A car keeps up to two dents in `c.dm` (x, y, z in the car's own space, then depth; a minus means pushed in lengthways). `Flock.dent()` in `kit.js` hands them to the shader in `vehicles.js`, which moves the skin, scratches paint, cracks glass and puts out lamps; a flock made without `dents:true` simply shows none. `c.rk` is the rocking on its springs, `c.alarm` the seconds of alarm left. Pieces are one pool in one drawing (110, 48 on phones) and go after half a minute. The rider's bike keeps its damage in `ride.harm` {basket, scratch, wheel}, 0 to 1, outside the bike's shapes, so changing bikes keeps it; key R or Fix bike in the menu puts it right. New events: alarm{x,z,id}.

Number plates are drawn in `js/mods/plates.js`: 64 of them, sorted by age, in the style and letters Portugal really gave out from before 1992 until now. `plateFor(kind, 0..1)` picks one that fits the age of the model. On a dented car the shader keeps the plate on top of the folds.

The street answers in `people.js` and `traffic.js`, both on the crash event. A moment after it `roles()` gives people within 15 m a part in `p.act` {k: help, film or stare, at, t, end}: one goes to whoever lies there and crouches (`p.bend`), a few film, the rest stare, all flinch first (`p.fl`), and everybody goes back to what they did within half a minute. While `acts()` returns true nothing else moves that person. A driver who is hit has `c.shock` seconds of standing still with hazard lights (6 in the last lamp value means amber), a horn and a few words; cars behind honk, others pass slowly.

After a hard fall `js/mods/drama.js` takes the picture out of the rider's eyes (`G.drama`, `on` while it lasts). `G.me` is the rider from outside, one of the people with an olive jacket, drawn by `G.crew.draw` but not in `G.walkers`. Phases: hit (still the rider's eyes), fall (slow, `G.pace`), lie (the camera changes place every few seconds until two taps, two clicks or Space), rise (`UP` lists what the body does and for how long, by how bad the fall was), walk, mount. `ride.fall.staged` hands the camera over; `cut()` picks the direction with the longest free view, and `open()` keeps walls, cars and the ground out every frame. Taps are caught on window before the canvas gets them, so they never ride. In `?still` nothing waits unless `G.drama.hold` is true. Without the people module the old short fall runs. Test: `tools/drama-test.mjs`.

## Voices
Everything people say stands in `js/lines.js`, by kind (pass, hurt, cross, driver and so on). `G.emit('say',{text,kind,by,woman,old,x,z})` says a line, `line(kind)` picks one, `by` is the person or car it comes from. `js/mods/voices.js` (`G.voices`) plays the recording from where `by` is, follows it, fades it out by 45 m, keeps one voice for each person, and lets at most two speak at once: a cry or an angry driver goes before a greeting. Voices have a way out of their own past the street's compressor, and a shout or a helper turns the street down to 0.4 (`V.duck`), so nothing drowns them. On an iPhone `navigator.audioSession` is set to playback while the sound is on, otherwise the silent switch mutes the page. There is no text on the screen. The rider's words stand in `RIDER` and are said with kind `rider`, in the one voice marked `rider` in `list.json`, which nobody else gets, in the middle and before everybody else. The sound button and the pause menu silence voices like all other sound.
The recordings are synthetic, in Portuguese from Portugal: one MP3 a voice in `assets/voices/`, cut by `list.json`, about 1.5 MB, fetched after the start button shows and only when the sound is on. They stay packed in memory, only the last 8 lines are unpacked. After changing a line run `pipeline/13_voices.py` (its head says what it needs). A voice may lack a line that came out unclear, then another one of the same sex says it. `node tools/voices-test.mjs` checks all this, but nobody can check the accent without listening.

## Bikes
`js/mods/bikes.js` lists the bikes (Classic, Flower, Off road) with their colours and parts. `js/mods/bike.js` keeps what moves (wheel groups, bars, basket goods, arms) and `fit(kind)` hangs the parts of one bike on it, so only the chosen one is ever in memory. `G.bike`: `kind, set(kind), root, steer, front` (front wheel), `load` (what lies in the basket), `parts()` (meshes of the present bike; look them up anew, `set` replaces them). `?bike=flower` for stills. The choice is kept in `localStorage` as `porto.bike`. After a change of shape run `node pipeline/bike_ao.mjs [kind]`, after any change of looks `node pipeline/bike_pictures.mjs`, which takes the pictures of the first screen.

## The scooter rider
`pipeline/rider.py` sits one of the Rocketbox people on the Vespa and writes `game/assets/vehicles/rider.json` (three levels, colours in the corners, no pictures). `helmet()` and `visor()` in `js/mods/vehicles.js` build the open face helmet. Paint of the helmet (kind 20, eight choices) and of the jacket (kind 21, four) follow from the picture number of the vehicle. After a change of the pose run `11_tighten.py`.
