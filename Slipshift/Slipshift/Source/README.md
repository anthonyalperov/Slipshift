# Slipshift

A browser arcade racer for desktop and mobile. The game runs entirely on the device, including animation, procedural audio, scorecards and progression. No service keys or runtime dependencies are required.

## Play

- Tap the left or right half of the road, or use the arrow keys or A and D. One press changes one lane.
- Follow traffic closely to charge boost. Moving away in the last 0.42 seconds before contact earns a near miss. A full meter activates boost automatically. Drive through traffic while the meter glows gold.
- Escape, P or Space pauses a run. M toggles audio. The game also pauses when the window loses focus.
- World Tour has four timed courses, each with fixed traffic. Finish to earn bronze, or beat the target times for silver and gold. You earn 25 coins for each new medal tier. The blue marker tracks your best run, interpolated between 100 m splits.
- Choose **Next race** to jump to the next unfinished course. Finish all four in any order to unlock the Nova Z and **Crown Run**. Existing saves with four finishes qualify automatically. Get four gold medals for the Prism trail.
- In Crown Run, race through all four locations in one 3.2 km sprint. Each section lasts 800 m. Ace is a ghost, so you can drive through the rival car. Beat **0:56.34** to win. A tie calls for another attempt. Your first win grants 150 bonus coins, the Tour champion badge and gold Crown paint for every car.
- Use the garage to change paint, light trails and your six-character plate. The trophy button opens records and ten badges.
- Drive over green chevrons to jump a traffic row, collect a blue shield for one free hit or pick up a magnet for seven seconds of automatic coin collection. Chain jumps, smashes and near misses within five seconds to multiply stunt points up to 5x.
- Daily Run lasts 60 seconds. Each local calendar date generates one traffic pattern. The first finish of the day awards 75 bonus coins. Replays are free.
- After an endless run, Daily Run or single-course time trial, choose Challenge a friend. Pass the device to race the same traffic sequence. The highest score so far becomes the next target. A duel from an earlier day cannot claim a second daily prize.
- Replay on the result screen plays the last run until you leave the results. Tap the speed control to cycle through 1x, 2x and 0.5x. Replay does not grant rewards.
- Save Score exports a track-specific image with your car and paint. Your plate stays private. Devices supporting native sharing show Share Score. Score sharing never grants access to the game.

## Offline edition

Open `Slipshift.html` in a desktop browser to play without an internet connection. To build the file from the source folder with Node 24, run the following command.

```sh
node tools/standalone.mjs
```

The export includes the art, fonts, font license, sound engine and game code. The web game and offline copy save progress separately. To keep playing a local profile, use the same browser and file path. Some browsers restrict local file storage.

## Run locally

Open the extracted project folder in VS Code. In its terminal, start a local server with Python 3.

```sh
python -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Open [http://127.0.0.1:8000](http://127.0.0.1:8000) in your browser. On Windows you can use `py` in place of `python`. Use Ctrl+C to stop the server. The local address has a separate save from the hosted game.

## Implementation

Serve `dist` over HTTP. The deployment is static, with no install step. Run `node --test tests/*.mjs` under Node 24 to exercise repeatability, steering, collisions, boosts, 365 daily routes, all three medal tiers on every course, garage spending, replay fidelity, the championship, reward accounting and the offline build.

- `dist/race.js` implements the fixed 120 Hz simulation, scoring and progression. Controls change the target lane. Collisions test actual position. Seeded traffic is independent of rendering and audio.
- `dist/tour.js` defines the routes, medals, badges, cosmetic options and save migration.
- `dist/menus.js` builds the course selection, garage, instructions and trophy screens.
- `dist/props.js` and `dist/poster.js` draw course scenery, icons and personalized scorecards.
- `dist/world.js` draws the road using projected texture rows, with camera follow, light effects, perspective and roadside scenery.
- `dist/sprites.js` draws original vehicle sprites, scenery and pickups.
- `dist/sound.js` synthesizes the soundtrack and effects in Web Audio.
- `dist/main.js` coordinates the menus, controls, local saves, scorecards and fixed-step loop.
- `design/type.py` builds the custom arcade face and vector logos with Python and fontTools. The generated files are already included. The supporting Montserrat face is distributed under the license at `dist/art/Montserrat-OFL.txt`.

The game stores its profile under `slipshift.v1` in localStorage. A browser that blocks storage retains progress only in memory. Device-local scores are for casual play. There is no online leaderboard, advertising SDK, financial transaction or tracking service.
