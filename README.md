# Last Shore Roadside

[Play Last Shore online](https://last-shore.ashinravindran4.workers.dev/) · [Download Windows and Android builds](https://github.com/ashin000/Paid-fire/releases)

An original third-person battle royale and exploration game for Android, Windows and browsers. Pick a solo game or invite friends to a shared match.

![Original cover illustration for Last Shore](dist/kumari.png)

## Play

Use Node.js 20 or later. Three.js, fonts and artwork are included. No packages or accounts are required to run the local game.

```sh
git clone https://github.com/ashin000/Paid-fire.git
cd Paid-fire
npm start
```

Open [localhost on port 5173](http://localhost:5173) in a browser. The game uses JavaScript modules, so launch it through the server. For static hosting, publish the contents of `dist/` with `index.html` at the web root. There is no build step.

## Windows PC

Download **LastShore-Windows-x64.zip** from [the releases page](https://github.com/ashin000/Paid-fire/releases). Extract everything and open **LastShore.exe**. Keep the runtime and resources beside it. Local modes work offline. Use **F11** or **Alt + Enter** for fullscreen. This is a preview without a custom publisher signature.

On Windows with Node 22, PowerShell 7 and 7-Zip in PATH, run the following in a clean work directory after cloning.

```powershell
$env:RUNNER_TEMP = New-Item -ItemType Directory -Path (Join-Path $env:TEMP ([guid]::NewGuid().ToString()))
./desktop/build.ps1
```

The packaging script verifies the official Electron archive, runs a desktop smoke test and writes the portable ZIP to `build/`. The game uses an isolated local window. There is no local listening port.

## Android

[Android APK runs](https://github.com/ashin000/Paid-fire/actions/workflows/android.yml) · [Download a published preview](https://github.com/ashin000/Paid-fire/releases)

The **Android and Windows** workflow tests the game and room logic, signs a preview APK, verifies the signature, and exercises the bundled game using simulated touch controls. The **LastShore-Roadside** artifact includes the APK, a web archive and SHA-256 checksums. Runs on `main` publish these files in a GitHub prerelease.

**Last Shore Roadside 9.0.0** targets Android 8+ with an updated Android System WebView. The app has a separate application ID, so it installs alongside Last Shore Crossroads, Last Shore Highlands, Last Shore Junction, Last Shore Frontier, Last Shore Streets, Last Shore Ghats, Last Shore Cape, Last Shore Motion, Last Shore HD, Last Shore Online and Last Shore Preview. Profiles and progress stay in each app. Each CI run signs with a temporary test key. A future build with the same ID and a different signature will require removing the previous Roadside preview, which erases that preview’s local progress. The only Android permission is internet access. The solo modes work offline, including all surface textures.

## Hill roads

Open the minimap or press **M**, then choose **Hill roads**. In **Free Roam**, pick **Western Ghats**, **Ridge bends**, **Pechiparai approach**, **Mathoor climb** or **Thiruparappu road** and tap **Travel here**. **Mark stop** sets a waypoint in any mode. White edge paint and reflective posts follow the graded surface. Steel rails mark exposed drops. At Mathoor the full-width approaches narrow to the pedestrian aqueduct.

The game uses a compressed terrain model. Elevation profiles, bends, junctions and buildings are designed for this game. Distances and grades differ from the real roads.

## City Drive

Choose **City Drive** on the home screen or on the map in offline Free Roam. The menu above the car jumps to 24 starting points. **Flyover** starts in the left lane at Pammam. **Lower road** starts on the service road. Choose **Market Road • upper fork** and hold **GO** to follow the curved exit to Gandhi Maithanam and the bus stand. Steering or reversing disengages the guide. **Marthandam Main Junction** followed by two taps on **View** gives a plan view of the triangular opening.

| Control | Touch | Keyboard |
| --- | --- | --- |
| Accelerate and reverse | Hold GO or REV | W or S |
| Steer | Hold ‹ or › | A or D |
| Brake | STOP | Space |
| Chase, bonnet and aerial cameras | View | C |
| Change the light on WebGL | Dusk or Day | N |
| Return to the selected stop | Reset | R |
| Leave the drive | Back | Esc |

Drag to look around. Stop and press **B** or tap **Walk** to get out. Use WASD or the thumbstick to walk, and hold Shift or tap Sprint to run. Return to your own parked vehicle and press **B** or tap **Get in** to get back in. Solo and multiplayer tours use the same road model. The Marthandam centreline measures 2,808 game metres. It has 109 spans, steel supports with visible numbers on the raised sections, underside beams, a concrete slab, two ramps and a service road with junctions. The Parvathipuram crossing and the links between towns are shorter than their real counterparts. Vehicles and people follow scripted paths. They do not simulate a citywide traffic network.

- **Nagercoil** has Manimedai, Rajas Mall, Nagaraja Temple, St. Xavier’s Cathedral in Kottar, Kalaivanar Maligai, Nagercoil Junction railway station and the Parvathipuram flyover. The college stop represents [St. Xavier’s Catholic College of Engineering](https://sxcce.edu.in/web2/contactus.php) in Chunkankadai.
- **Thuckalay** has a bus stand, auto rank and shop boards based on the addresses for [Poorvika](https://www.poorvika.com/stores/kanyakumari/thuckalay/thuk), [Deepa Metals](https://magicpin.in/Thuckalay/Thuckalay/Lifestyle/Deepa-Metals/store/37a25aa) and [Darling Retail](https://darlingretail.com/pages/electronics-mobile-furniture-solar-store-thuckalay-kanniakumari). The last address refers to the old bus stand.
- **Marthandam** has the CSI District Church, NMCC, the new bus stand, [Anand Cinemas](https://www.district.in/movies/anand-cinemas-dolby-atmos-4k-rgb-laser-CD9420), Market Road and North Street. The route includes Pammam, Old Theatre, Main, Gandhi Maithanam and Vettuvenni junctions, and continues to the Kuzhithurai River Bridge.

The [engineering reference](https://www.pragaticonsultants.org/s-projects-side-by-side-2) gives the overall length and a 20–50 m range of spans. The individual pier stations, horizontal alignment, road widths, grades, frontage and building exteriors are artistic approximations. This is a game map and should not be used for navigation.

## Equipment and combat map

On the compact island, look for the clock tower off the Nagercoil road and orange building footprints on the map. Named exteriors take the place of several houses, with pickups outside. Weapons lie flat on the ground. Their barrels, magazines and optics distinguish them from medical bags, armour, ammo boxes and power upgrades. Up to three visible supplies within six metres appear in the item strip. Tap **Swap** or press **G** to trade your primary when close enough. Drawing the sidearm stows the primary on the detailed player model.

## Marthandam flyover and coastal route

Select **Marthandam**, choose **Free Roam** and drop onto the flyover. Use the minimap or **M** and choose **Aerial view** to see the triangular junction from above. **Change angle** switches between overhead and three oblique views. The camera pauses local exploration and is disabled in competitive and online play. Walk down the ramps to pass under the highway at street level. Look through the triangular opening for the bus bay, then switch the angle to look along the shops and church. Traffic runs in Free Roam only. Vehicles slow for players on the deck and cannot be driven.

In the map, choose **Road guide**, tap a stop or select one in the list, then choose **Mark stop**. Follow the gold highway through Marthandam, Swamiyarmadam, Azhagiyamandapam, Thuckalay, Villukuri, Chunkankadai, Parvathipuram, Vadasery Bus Stand, Nagercoil, Suchindram, Kottaram and Kanniyakumari. Distances are in game metres. Towns and side streets are compressed and buildings are modeled for play. The game does not use online map tiles or track your location.

## Vadasery street

Select **Vadasery Bus Stand** in the landing list. A fast drop brings you to the road by the rickshaw rank. Pass the hotel on the left to reach the open lane between the buses. In Free Roam, use the map to travel between sites. Street geometry is original and compressed for play. The panorama shows the sky only. See [material credits](dist/materials-LICENSE.txt).

## Scope and sprint

Right click, press **E** or tap the scope ring to toggle sights. The sidearm, SMG and shotgun have 1.5× optics, the rifle and LMG have 2× optics and the DMR has a 4× optic. Magnification changes the projected field of view. The reticle aligns with the camera ray, while projectiles still start at the muzzle. A low wall can stop a shot. Reloading, healing and changing weapons close the optic.

On mobile, tap **SPRINT** to keep running while steering with the camera. Tap **STOP**, pull back, fire, use a scope or change stance to cancel. Hold **Shift** while moving on a keyboard. Opening menus clears the sprint lock.

## Character and camera

The character wears a field cap, rolled sleeves, cargo trousers and a canvas pack. The cap and pack share the head and torso meshes. Foot placement accounts for both the walkway and the valley under Mathoor. The shoulder camera frames the full character when standing. Hold the eye button and drag to inspect any angle without turning the character. Release it to return to the aiming view.

- Push the joystick partway for a walk or forward all the way to sprint. The run uses a shorter foot contact phase and a higher heel lift. The arms move between low carry, aiming, recoil and magazine handling.
- Tap the crouch or prone icon to lower your stance. Tap the active pose again to stand. Jump also returns a lowered player to standing. Movement slows and the camera follows the change in height.
- Online rooms send stances and aiming poses to other players. The server controls movement speed, muzzle height and the moving hit area. When prone, the hit area runs from the legs to the upper body.
- The full character uses WebGL. Performance mode keeps the detailed local model and simplifies remote players. The CPU fallback uses a basic model.

## Graphics and movement

- **Settings → Graphics → Ultra · HD** enables photographic textures, normal maps, moving shadows, wind in the trees and detailed characters near the camera. All WebGL modes adjust 3D resolution in response to sustained frame times while keeping the controls sharp. The renderer streams surface uploads, limits distant geometry, reuses character rigs and refreshes nearby dynamic shadows at a reduced rate. Choose **Balanced** or **Performance** to reduce GPU load.
- **Settings → Weather** cycles through daylight, sunset and a monsoon over 150 seconds in **Dynamic** mode. Select **Sunny**, **Overcast**, **Sunset** or **Monsoon** for a fixed look. Rain changes the fog, water, surface shine, footstep spray and ambient sound. Taking shelter under a roof quiets the rain. Weather is visual and audible, so players using different settings share the same movement rules.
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
2. Choose **City Drive** or **City Battle** for the road map. On the compact island, choose **Royale** for 2–50 people with bots filling the remaining seats. Choose **Versus** for 2–50 humans only. Parties of up to six people play a shorter encounter in Versus. **Co-op** puts 2–6 friends on one team against ten bots.
3. Tap **Create room** and share the invite or six-character code. Invite links open the browser game. In the APK, paste the link or code into the join field.
4. Once everyone joins, the host taps **Start match**. Online games continue while the menu is open. Use **Back to room** after an island round. City sessions return to the home screen or room creator.

Both city modes support 2–50 human players with no bots. **City Drive** shares traffic and all 24 travel stops. Everyone can pick their own stop. **City Battle** starts on foot on the lower road near Main Junction with a seven-second countdown. Use your car to outrun the shrinking zone. Park to fight and collect weapons, vests and medical supplies. In battle there is no fast travel, aerial camera or commuter traffic. Use **E** to aim, **F** or the left mouse button to shoot, **R** to reload and **G** for nearby loot. Hits, pickups, car positions and the winner are checked by the room server.

Use Roadside 9.0 or the current browser game for city rooms. Version 8 clients can still join island rooms. Anyone with the code can join before a match starts. When the host leaves, the next player hosts. A mid-match disconnect eliminates the player. Rejoining is available between rounds. Rooms disappear when empty.

The room server runs at `last-shore.ashinravindran4.workers.dev`. Each room uses a Cloudflare Durable Object. The server controls movement limits, loot, damage and the storm, and clients interpolate poses. Messages carry call signs and gameplay inputs. The app has no account system or chat.

## Solo modes

- **Solo Royale** drops you onto the cape with 49 bots. Watch the white ring on the map and move toward the dotted next zone before the storm closes. The last survivor wins.
- **Free Roam** removes the storm, time limit and enemies. Try the guns in the 156 houses and cross the sea bridge to the memorial and Kural Rock.

Use the pin beside the player count to choose one of 12 drop sites before starting a solo game. Tap land on the map to pin a destination. Tap the sea to clear it.

### Touring the district

In **Free Roam**, land first and tap the mini-map → **Travel to a landmark**. On desktop, press **M** to open the map. Travel keeps weapons, supplies and elapsed time. Competitive and online games have no teleport action.

| Drop | What to explore |
| --- | --- |
| Marthandam | Shopfronts and a divided street under the flyover |
| Vadasery Bus Stand | Six bus bays, a hotel frontage, parked autos and motorcycles, a transformer and bilingual boards |
| Padmanabhapuram Palace | Tiled roofs, timber screens and a walk-through courtyard |
| Mathoor Thotti Palam | Riverbank below the aqueduct |
| Mathoor Walkway | The upper pedestrian path beside the water channel |
| Thiruparappu Falls | Cascades, rocks and a shallow pool |
| Pechiparai Dam | Approach over the spillways and reservoir overlook |
| Cape Comorin, Nagercoil, Vattakottai, Muppandal and Colachel | Sea bridge, city streets, fort, wind farm and harbour |

The district is compressed to fit a short round. The terrain uses a resampled elevation grid with an original coastline, road layout, buildings and landmark models. Landmark proportions and locations are approximate. There is no satellite imagery or navigational map. The offshore book and quill are original artwork.

### Terrain and lettering credits

[Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) by Mapzen was accessed on 31 December 2026 via AWS Open Data. Global SRTM and GMTED2010 terrain data courtesy of the U.S. Geological Survey. Global ETOPO1 terrain data from the U.S. National Oceanic and Atmospheric Administration. See [Tilezen source credits](https://github.com/tilezen/joerd/blob/master/docs/attribution.md). The [district handbook](https://cdn.s3waas.gov.in/s38fe0093bb30d6f8c31474bd0764e6ac0/uploads/2026/01/17677062261340.pdf) informed the district outline.

To rebuild the bundled relief grid, download [N08E077.hgt.gz](https://s3.amazonaws.com/elevation-tiles-prod/skadi/N08/N08E077.hgt.gz) and run `python3 tools/build-relief.py N08E077.hgt.gz`. The game does not contact a map service.

Route signs use a subset of Noto Sans Tamil Bold under the [SIL Open Font License](dist/noto-tamil-LICENSE.txt).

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
| Trade primary gun | G | Tap Swap near a gun |
| Change weapon | Q, 1 or 2 | Ammo panel |
| Full map | M | Minimap |
| Pause | P or Esc | Pause button |

## Weapons and supplies

Gun caches appear on the map in mint. Use Swap to take a gun and leave your current primary with its remaining rounds. The pistol stays with you and has unlimited reserve ammo. Defeated opponents drop their primary. Find two different new guns during a battle to earn 60 extra XP. Gold diamonds signal three waves of Monsoon drops. The first wave lands 24 seconds into the storm clock.

| Weapon | Type | Magazine | Close body damage | Full damage through |
| --- | --- | ---: | ---: | ---: |
| AR-7 | Rifle | 30 | 22 | 65 m |
| Kestrel | Pistol | 12 | 18 | 30 m |
| Torrent | SMG | 36 | 16 | 24 m |
| Breaker | Shotgun | 6 | 7 × 9 | 12 m |
| Osprey | DMR | 12 | 41 | 97 m |
| Monsoon | LMG | 65 | 24 | 72 m |

Every player and bot starts at 200 HP. After the effective range, damage falls to a minimum of 38%. Critical hits apply a 1.4× multiplier. Shotgun pellets have separate trajectories and count separately for accuracy. Supply crates collect automatically. Blue provides 100 armor, green gives a medkit that restores up to 80 HP, gold gives 45 primary rounds and purple adds 10% primary damage. Armor absorbs 70% of weapon damage until it runs out. Storm damage bypasses armor.

## Development

Run `npm test` to check gameplay, the match outcome, asset loading, scene geometry and software rendering in portrait and landscape. The static files in `dist/` are the editable source.

| Module | Purpose |
| --- | --- |
| `district.js`, `relief.js`, `landmarks.js` | Elevations, site footprints, water and landmark geometry |
| `island.js` | Terrain, buildings, collisions, sight lines and route planning |
| `arsenal.js`, `cape.js` | Weapon balance, supply caches and coastal landmarks |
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
