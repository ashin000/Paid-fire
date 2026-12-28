# Last Shore

A third-person island game for mobile and desktop browsers. All gameplay runs on the device.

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

The **Android APK** workflow runs on relevant pushes to `main` and supports **Run workflow**. It checks the game, packages the assets in an offline WebView, verifies the signature, and tests the packaged JavaScript in a simulated touch environment. Successful builds include a `LastShore-Android` artifact. The publish job also attaches `LastShore.apk` and its SHA-256 checksum to a GitHub prerelease for direct download.

**Last Shore Preview** requires Android 8 or newer with a current Android System WebView. It uses a separate application ID from Last Shore and requests no Android permissions. Each run uses a new temporary signing key. To replace a previous Preview build, you must remove that Preview first, which clears its local progress. The original Last Shore installation and its data are separate.

To build locally on Linux, install Node.js 22, JDK 17 or 21, OpenSSL, zip, unzip, and Android SDK Platform 35 with Build Tools 35.0.0. Set `ANDROID_HOME` to the SDK folder and run these commands from the project root.

```sh
npm test
npm ci --prefix android
bash android/build.sh
```

The verified APK is written to `build/LastShore.apk`.

## Modes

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
| `scenery.js`, `view.js` | Island meshes, shaders, rigged characters, animations and effects |
| `software.js` | Automatic CPU rendering when the browser cannot create a WebGL context |
| `app.js`, `graphics.js` | Controls, sound effects, profile, lobby, compass and map |

The fallback draws the same world at a lower resolution with simpler water and sky. For slower devices, choose **Settings → Resolution → Performance**. This release supports local single-player matches. Online multiplayer is outside this release.

## Credits

- Three.js r160, distributed under the [MIT license](dist/three-LICENSE.txt).
- [Anton](dist/anton-LICENSE.txt), [Barlow](dist/barlow-LICENSE.txt) and [Barlow Condensed](dist/barlow-condensed-LICENSE.txt), distributed under the SIL Open Font License.
- The lobby uses an original AI-generated illustration. The 3D landscape, characters, items, symbols and sound effects are generated in code.
