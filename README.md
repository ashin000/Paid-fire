# Last Shore Motion

[Play Last Shore online](https://last-shore.ashinravindran4.workers.dev/) · [Download Android builds](https://github.com/ashin000/Paid-fire/releases)

An original third-person island game for Android and browsers. Pick a solo game or invite friends to a shared match.

![Original cover illustration for Last Shore](dist/kumari.png)

## Play

Use Node.js 20 or later. Three.js, fonts and artwork are included. No packages or accounts are required to run the local game.

```sh
git clone https://github.com/ashin000/Paid-fire.git
cd Paid-fire
npm start
```

Open [localhost on port 5173](http://localhost:5173) in a browser. The game uses JavaScript modules, so launch it through the server. For static hosting, publish the contents of `dist/` with `index.html` at the web root. There is no build step.

## Android

[Android APK runs](https://github.com/ashin000/Paid-fire/actions/workflows/android.yml) · [Download a published preview](https://github.com/ashin000/Paid-fire/releases)

The **Android APK** workflow tests the game and room logic, signs a preview APK, verifies the signature, and exercises the bundled game using simulated touch controls. The **LastShore-Motion** artifact includes the APK, a web archive and SHA-256 checksums. Runs on `main` publish these files in a GitHub prerelease.

**Last Shore Motion 1.3.0** targets Android 8+ with an updated Android System WebView. The app has a separate application ID, so it installs alongside Last Shore HD, Last Shore Online and Last Shore Preview. Profiles and progress stay in each app. Each CI run signs with a temporary test key. A future build with the same ID and a different signature will require removing the previous Motion preview, which erases that preview’s local progress. The only Android permission is internet access. Both solo modes work offline, including all surface textures.

## Character and camera

The new character wears a sleeveless hooded jacket, cargo trousers and a set of ivory and amber sail fins. The hair, hood and equipment move with the upper body. The shoulder camera frames the full character when standing. Hold the eye button and drag to inspect any angle without turning the character. Release it to return to the aiming view.

- Push the joystick partway for a walk or forward all the way to sprint. The run uses a shorter foot contact phase and a higher heel lift. The arms move between low carry, aiming, recoil and magazine handling.
- Tap the crouch or prone icon to lower your stance. Tap the active pose again to stand. Jump also returns a lowered player to standing. Movement slows and the camera follows the change in height.
- Online rooms send stances and aiming poses to other players. The server controls movement speed, muzzle height and the moving hit area. When prone, the hit area runs from the legs to the upper body.
- The full character uses WebGL. Performance mode keeps the detailed local model and simplifies remote players. The CPU fallback uses a basic model.

## Graphics and movement

- **Settings → Graphics → Ultra · HD** enables photographic textures, normal maps, moving shadows, wind in the trees and detailed characters near the camera. On high-density screens, the 3D render resolution adjusts to sustained frame times while the HUD stays sharp. Choose **Balanced** or **Performance** to reduce GPU load.
- **Settings → Weather** cycles through daylight, sunset and a monsoon over 150 seconds in **Dynamic** mode. Select **Clear sky**, **Sunset** or **Monsoon** for a fixed look. Rain changes the fog, water, surface shine, footstep spray and ambient sound. Taking shelter under a roof quiets the rain. Weather is visual and audible, so players using different settings share the same movement rules.
- The simulation uses metres and seconds. Jumps use gravity of 9.81 m/s². A parachute uses quadratic drag. Ground slope and surface type affect movement. Nearby characters bend their knees and elbows to position their feet on the slope and their hands on the weapon.
- Rounds have travel time, drag and gravity. Shots test the path between frames for cover and moving players. Aim ahead of moving targets at distance. The room server calculates damage for online matches.
- The game has a stylized 3D look. Full lighting and weather effects need a capable WebGL device. The software renderer keeps the game playable with simpler graphics.

## Build an Android preview

To build locally on Linux, install Node.js 22, JDK 17 or 21, OpenSSL, zip, unzip, and Android SDK Platform 35 with Build Tools 35.0.0. Set `ANDROID_HOME` to the SDK folder and run these commands from the project root.

```sh
npm test
npm ci --prefix android
bash android/build.sh
```

The verified APK is written to `build/LastShore.apk`.

## Play with friends

1. Open **Play with friends** and enter your call sign.
2. Pick **Versus** for a last-player-standing battle or **Co-op** to fight ten bots as a squad. Both support 2–6 people.
3. Tap **Create room** and share the invite or six-character code. Invite links open the browser game. In the APK, paste the link or code into the join field.
4. Once everyone joins, the host taps **Start match**. Online games continue while the menu is open. Use **Back to room** after a round to play again.

Anyone with the code can join before a match starts. When the host leaves, the next player hosts. A mid-match disconnect eliminates the player. Rejoining is available between rounds. Rooms disappear when empty.

The room server runs at `last-shore.ashinravindran4.workers.dev`. Each room uses a Cloudflare Durable Object. The server controls movement limits, loot, damage and the storm, and clients interpolate poses. Messages carry call signs and gameplay inputs. The app has no account system or chat.

## Solo modes

- **Solo Royale** drops you onto Kumari Island with 15 bots. Watch the white ring on the map and move toward the dotted next zone before the storm closes. The last survivor wins.
- **Free Roam** removes the storm, time limit and enemies. Practice the controls, explore the 33 houses and visit Beacon Point, Coral Town, West Port, Wind Ridge and Palm Bay.

Both modes use the same 3D terrain. Play in landscape on a phone for more space. Use Settings to change sensitivity, aim assist, resolution or sound. The first screen includes a controls guide and an editable player profile. Completed match statistics, XP and preferences are stored in the browser.

## Controls

| Action | Desktop | Touch |
| --- | --- | --- |
| Move | WASD, Shift to sprint | Left joystick, push forward to sprint |
| Look | Move the mouse, drag or use arrow keys | Drag on the right side |
| Shoot | Hold left mouse button or F | Hold the ammunition icon and drag to aim |
| Zoom | Right mouse button or E | Crosshair |
| Look around without turning | Hold V and move the mouse or use left and right arrows | Drag the eye button |
| Crouch or stand | C | Crouch button |
| Go prone or stand | Z | Prone button |
| Jump or fast drop | Space | Jump button |
| Reload | R | Circular arrow |
| Use medkit | H | Medical bag |
| Change weapon | Q, 1 or 2 | Ammo panel |
| Full map | M | Minimap |
| Pause | P or Esc | Pause button |

Walk beside a crate to collect it. Blue gives armor, green gives a medkit, gold gives rifle ammo and purple upgrades the AR-7. The Kestrel pistol has unlimited reserve ammunition.

## Development

Run `npm test` to check gameplay, the match outcome, asset loading, scene geometry and software rendering in portrait and landscape. The static files in `dist/` are the editable source.

| Module | Purpose |
| --- | --- |
| `island.js` | Terrain, buildings, collisions, sight lines and route planning |
| `match.js` | Bot decisions, safe zones, weapons, pickups and the player camera |
| `scenery.js`, `view.js`, `ranger.js` | Island meshes, articulated character animation and rendering |
| `physics.js`, `pose.js` | Ground traction, gravity and projectile collision shared with the server |
| `daylight.js`, `surfaces.js`, `canopy.js`, `weather.js` | Surface maps, light, vegetation, rain and the weather cycle |
| `software.js` | Automatic CPU rendering when the browser cannot create a WebGL context |
| `app.js`, `graphics.js` | Controls, sound effects, profile, lobby, compass and map |

## Room server

The source entry point is `server/worker.js`. Bundle with the esbuild version in `android/package-lock.json` after the Android dependency installation.

```sh
android/node_modules/.bin/esbuild server/worker.js --bundle --format=esm --external:cloudflare:workers --outfile=build/worker.mjs
```

The Worker uses a `ROOMS` Durable Object namespace bound to `IslandRoom` (SQLite migration v1) and a `REVISION` text binding containing the tested Git commit. Static files come from that commit’s public `dist/` directory. Check the served revision at `/health`. The GitHub release job publishes downloadable files. Updating the live Worker and its revision is a separate deployment. The browser client, Android activity and APK content security policy use this same origin.

## Credits

- [Texture credits and original scans](dist/materials-LICENSE.txt) from Poly Haven.
- Three.js r160, distributed under the [MIT license](dist/three-LICENSE.txt).
- [Anton](dist/anton-LICENSE.txt), [Barlow](dist/barlow-LICENSE.txt) and [Barlow Condensed](dist/barlow-condensed-LICENSE.txt), distributed under the SIL Open Font License.
- The lobby uses an original AI-generated illustration. The 3D landscape, characters, items, symbols and sound effects are generated in code.
