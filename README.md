# Nya Hovås Life

A 3D game set in Nya Hovås, a real neighbourhood south of Göteborg, Sweden. Drive around it, get out of the car and find ten lost cats. It runs in the browser on computers and phones.

**[Play in the browser](https://sebastianstrus.com/nya-hovas-life/)** (single player) or **[play the claude.ai version](https://claude.ai/artifact/9uzhyDK3MuVV2rga2rE2EE)** (multiplayer for invited friends)

![Driving on Hovås Allé](docs/driving.jpg)

## Features

- **A real place:** streets, buildings, trees and hills come from open map, aerial and height data; landmarks were modelled after photographs
- **Driving:** free roaming or a timed lap, with traffic, buses, crash damage to fences and signs, day and night
- **On foot:** walk, run, jump and dance, talk to neighbours and bring ten lost cats home
- **Your own character:** name, hair, clothes and accessories
- **Playing together:** tag, football, snowballs and high fives with friends (see [Multiplayer](#multiplayer))
- **English and Swedish**, switched on the start screen

| On foot | Meadow by Klåvavägen |
|---|---|
| ![On foot by Åsarnas Torg](docs/on-foot.jpg) | ![Meadow by Klåvavägen](docs/meadow.jpg) |

## Run locally

There is nothing to install or build. The game uses ES modules, so it needs a local web server:

```bash
python3 -m http.server 8000
```

Then open <http://localhost:8000>. An internet connection is needed, because three.js and the font load from a CDN.

## Controls

| Key | In the car | On foot |
|---|---|---|
| Arrow keys or WASD | Drive | Walk |
| Space | Drift | Jump |
| Shift | | Run |
| F | Get out | Get in the car |
| E | | Pet, talk, use |
| Q / J | | Call the cats / cat journal |
| X / T / B | | Push / snowball / scooter |
| 1–8 | | Moves |
| P / O | | Friends / my character |
| H | Horn | |
| C, N, M | Camera, night, sound | |
| R | Back to the road | |

On a touch screen, use the on-screen buttons.

## Multiplayer

Players see each other through the `room` service of claude.ai, so it works only in the [version published there](https://claude.ai/artifact/9uzhyDK3MuVV2rga2rE2EE), for signed-in players the owner has invited. Anywhere else, including GitHub Pages and your own computer, the game runs in single player.

To host multiplayer yourself, replace `connect()` in `js/party.js` with a client for your own server, for example over WebSocket. It returns `{ send(state) }`, and calls `onPeers(list, me)` and `onState(connected)`. The rest of the game stays unchanged.

## Code

| Path | Contents |
|---|---|
| `js/game.js` | World building, driving, cameras, menus and the main loop |
| `js/traffic.js`, `js/cars.js`, `js/bus.js` | Traffic routes and vehicles |
| `js/breakables.js` | Fences, hedges and signs that can be knocked over |
| `js/places.js`, `js/civic.js`, `js/school.js` | Landmark buildings, schools and preschools |
| `js/street.js`, `js/interior.js`, `js/balcony.js` | Shopfronts, shop interiors, street furniture and balconies |
| `js/flora.js`, `js/grass.js` | Trees, rocks and moving grass |
| `js/walk.js`, `js/folk.js`, `js/party.js` | Walking, cats, people and playing together |
| `js/fx.js` | Lighting effects and colour |
| `assets/` | Map, terrain, houses, trees, textures and the car model |
| `tests/` | Browser tests |
| `tools/convert-car.mjs` | Converts the original car model to `assets/hero.json` |

## Tests

```bash
pip install playwright && playwright install chromium
python3 tests/test_buttons.py      # every button and key on foot, phone and desktop
python3 tests/test_two_players.py  # two players in a simulated room
python3 tests/test_cat_hunt.py     # finds all ten cats, then looks for gaps in walls
python3 tests/test_live_loop.py    # the game starts and keeps running
```

They need no graphics card, so they take a few minutes. Only `test_buttons.py` counts failures; the others print what happened. Screenshots go to `tests/out/`.

## Credits

- Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL
- Terrain © Lantmäteriet (lidar), tiles © [Mapterhorn](https://mapterhorn.com/attribution)
- Aerial photo: Göteborgs Stad, CC0
- Player's car: "Car Concept" by Eric Chadwick, © Darmstadt Graphics Group, from [glTF Sample Assets](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CarConcept), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), simplified and recoloured, logos removed
- [three.js](https://threejs.org), MIT

Façades and shop positions are approximate. A hobby project, not affiliated with any business shown.

## License

Copyright (c) 2026 Sebastian Strus. All rights reserved.

The code is public for viewing only. You may not use, copy, modify or distribute it without written permission. Map data, terrain, the aerial photo and the car model keep their own licenses. See [LICENSE](LICENSE).
