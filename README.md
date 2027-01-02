# Nya Hovås Life

A 3D game set in Nya Hovås, a real neighbourhood south of Göteborg, Sweden. Drive around it, get out of the car and find ten lost cats. It runs in the browser on computers and phones.

**[Play in the browser](https://sebastianstrus.com/nya-hovas-life/)**

![Driving on Hovås Allé](docs/driving.jpg)

## Features

- **A real place:** streets, buildings, trees and hills come from open map, aerial and height data; landmarks were modelled after photographs
- **A square map, 4.2 by 4.2 kilometres:** beyond the middle of Nya Hovås the streets go on to Hovås, the golf course, Skintebo, Billdal, the islands and the woods in the east, with about 2,300 more houses where they stand in reality
- **Driving:** free roaming or a timed lap, with traffic, buses, crash damage to fences and signs, day and night. Seven motorbikes stand outside the gym, in front of the pizzeria and at Klåvavägen 70: they do wheelies, and a hard crash throws you off. Three horses graze behind the pizzeria for anybody to ride
- **On foot:** walk, run, jump and dance, talk to neighbours and bring ten lost cats home
- **Your own character:** name, hair, clothes, accessories and the colour of your car
- **Billdals park:** Billdalsvägen leads south to the park with its avenue, brook, playground, manor and riding stables, where you can ride
- **Oxsjön:** the lake in the wood to the east, at its real place, height and shape: a path all the way round, a tarn, a footbridge, jetties, a grill place in the north and an archery ground on the east side. Walk there from the car park on Hovås Oxsjöväg. A rowing boat lies by the grill place: one button for each oar, and one oar alone only turns it round in circles
- **Missions:** more than twenty, from hot pizzas and a lost dog to a bus that needs fuel, a forest fire for the helicopter, two people stranded on an island and a rocket that runs on maths
- **Playing together:** tag, football, snowballs and high fives with everyone online or just your friends (see [Multiplayer](#multiplayer))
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
| Space | Drift; on a motorbike a wheelie | Jump |
| B, held | Look behind, also on the jet ski and in the helicopter | Scooter |
| Shift | | Run |
| F | Get out | Get in the car |
| E | | Pet, talk, use |
| Q / J | | Call the cats / the cats on the page of progress |
| X / T / B | | Push / snowball / scooter |
| 1–9, 0 | | Moves; on horseback 1–9 are moves of the horse |
| P / O | | Friends / my character |
| H | Horn | |
| C, N, M | Camera, night, sound | |
| R | Back to the road | |

On a touch screen, use the on-screen buttons. For a full screen on an iPhone, open the game in Safari and choose Share, then Add to Home Screen.

## Multiplayer

Everyone who opens the game meets the others who are playing, up to 12 in one game; when it is full, the next one opens. Everybody sees the name the others have chosen; rude words and long numbers are left out. The table of records uses made-up names. **Play with everyone** in the Friends panel switches it off.

Players in one game share one world: the same cars and buses, the same passers-by, and a fence somebody knocks over is down for everyone. Things nobody is near are mended after three minutes. Day and night follow the sun over Nya Hovås; playing alone, you switch them yourself. The cats you look for and the stars you collect are your own.

The start page has two ways in: **Play** is the public game with everyone, and **Private room** makes a room with a code of six characters. **Copy invite** copies a link that holds the code; a friend can open the link or type the code. Only people with the code can join, and a badge at the top of the game says where you are: *Public* or *Room: ABC123*. There is no chat and no account, and nothing about a room is stored.

Light, season and weather follow Nya Hovås. The server asks [Open-Meteo](https://open-meteo.com/) (CC BY 4.0), or [MET Norway](https://api.met.no/) (CC BY 4.0) when that one refuses, every ten minutes. How cloudy it is comes from what is seen at the airfield Säve (METAR from [NOAA](https://aviationweather.gov/)), so players' browsers never contact it themselves. Players on their own can also choose time and weather.

The table of **Records** (fastest lap, highest trampoline jump, longest drift) is shared by everybody on the website. For each result the server keeps the number, the day and a code made from a random key in the player's browser; the list shows an animal name that belongs to the code. No typed names are sent for it.

A small relay in `server/` passes each player's position and moves on to the others. It runs on Cloudflare Workers, and the free plan is enough for a small number of players. To set it up:

```bash
cd server
npm install
npx wrangler login
npx wrangler deploy
```

On a Mac you can double-click `server/deploy.command` instead: it does all of this and the next step too.

The relay also counts visits. The page `/stats` at the relay's address shows how many play now, today and this week, at which hours and for how long. It opens with a password that `deploy.command` asks for (by hand: `npx wrangler secret put STATS_KEY`). It holds only sums, no names or addresses.

Put the address that `deploy` prints into `ROOM_SERVER` in `js/online.js`, starting with `wss://` instead of `https://`. While it is empty, the game is single player and hides private rooms. Pages that may connect are listed in `ALLOWED_ORIGINS` in `server/wrangler.jsonc`.

To try it on your own computer, run `npm run dev` in `server/`, serve the game on port 8000 and open <http://localhost:8000/?server=ws://localhost:8787>.

The [version on claude.ai](https://claude.ai/artifact/9uzhyDK3MuVV2rga2rE2EE) uses the room built into that platform instead, for signed-in players the owner has invited. Private rooms work there too: players only see those with the same code.

## Code

| Path | Contents |
|---|---|
| `js/game.js` | World building, driving, cameras, menus and the main loop |
| `js/traffic.js`, `js/cars.js`, `js/bus.js` | Traffic routes and vehicles |
| `js/breakables.js` | Fences, hedges and signs that can be knocked over |
| `js/south.js` | South of the main map: Ugglebergsstigen, Billdalsvägen with its crossing, Tuvlyckevägen |
| `js/park.js`, `js/horse.js` | Billdals park with its streets, paths, brook, manor and stables, and the horses (the body in `assets/horse.json` is made by `tools/horse/gen.py`) |
| `js/infart.js` | The junction by Billdals park: car park, islands, bridge, the turning to Askims ishall and the preschool behind its fence |
| `js/lake.js`, `js/row.js` | Oxsjön: shores, paths, wood, grill place, archery ground; the rowing boat and its mission |
| `js/outer.js` | Everything between the older parts and the edge of the square: ground, streets, houses, bridges and jetties, from `assets/outer.json` |
| `js/skall.js` | Hovåsmotet with its four slip roads and the bridge, and the houses on Skalldalsvägen |
| `js/skallrow.js` | The long black row on Skalldalsvägen: garage and balconies in front, twelve front doors at the back |
| `js/airfield.js`, `js/plane.js` | Nya Hovås flygplats in the wood south of Oxsjön, and its five aeroplanes: how they look, fly and sound (`js/heli.js` keeps all flying machines) |
| `js/skog.js`, `js/quad.js`, `js/quadway.js`, `js/mire.js`, `js/ridequad.js` | Hovås Quadpark north of Oxsjön: the track of 4.2 km with everything that stands along it, the five quads (driven by `js/moto.js`), arrows that show which way to ride, puddles, the forest tarn and wheel prints, and Freja's lap |
| `js/crossing.js` | Where people cross: the zebras, the signalled junction by ICA, when a walker may step off the kerb and when a car has to stop |
| `js/bassas.js` | The two bus stops called Bassås on Billdalsvägen |
| `js/krog.js` | The upper end of Krogabäcksvägen: kerbs, footway and parking along the street |
| `js/thrift.js` | Phones: smaller pictures and shapes, nothing kept twice, so that the browser does not close the page |
| `js/jump.js` | Carl's jump from the third helicopter at the airfield: the way up, the free fall, the parachute and the cross |
| `js/missions.js`, `js/jobs.js`, `js/errands.js`, `js/outdoor.js`, `js/parcel.js`, `js/treasure.js`, `js/workout.js` | The missions, their prizes and the progress page |
| `js/places.js`, `js/civic.js`, `js/school.js` | Landmark buildings, schools and preschools |
| `js/street.js`, `js/interior.js`, `js/balcony.js` | Shopfronts, shop interiors, street furniture and balconies |
| `js/flora.js`, `js/grass.js` | Trees, rocks and moving grass |
| `js/walk.js`, `js/folk.js`, `js/party.js` | Walking, cats, people and playing together |
| `js/map.js` | The big map with all the stars that are left |
| `js/klava.js` | Klåvavägen 70 and 72: the houses, the pavement and the parking bay |
| `js/moto.js` | The motorbikes: model, wheelie, fall |
| `js/jet.js`, `js/ocean.js`, `js/cliffs.js`, `js/fall.js`, `js/brook.js`, `js/wade.js` | Brooks, wading, jet ski, the open sea with waves and wake, cliffs and the waterfall |
| `js/trail.js` | Arrows on the water that show the way in the sea slalom |
| `js/shared.js` | Keeps traffic, broken things and passers-by the same for everyone |
| `js/sound.js` | Brings the sound back after another app, another tab or a call |
| `js/records.js` | The table of records, shown on the page of progress |
| `js/online.js` | Rooms, invitation links and the connection to the relay |
| `js/weather.js` | Sun, seasons, rain, snow and thunder; follows the real weather in Nya Hovås |
| `js/tiny.js` | Leaves out what is too far away to be seen, or behind a hill |
| `js/fx.js` | Lighting effects and colour |
| `assets/` | Map, terrain, houses, trees, textures and the car model |
| `server/` | Multiplayer relay and the table of records, for Cloudflare Workers |
| `tests/` | Browser tests |
| `tools/convert-car.mjs` | Converts the original car model to `assets/hero.json` |

## Tests

```bash
pip install playwright && playwright install chromium
python3 tests/test_solid.py        # cars stop at playgrounds, horse obstacles and low walls
python3 tests/test_horse.py        # gaits, planted hooves, grazing, jumping and the seat of the rider
python3 tests/test_deck.py         # terraces and front steps: cars stop, walkers go up
python3 tests/test_rooms.py        # private rooms inside claude.ai, the start page and the badge
python3 tests/test_zoom.py         # a phone never zooms the page, whatever the thumbs do
python3 tests/test_buttons.py      # every button and key on foot, phone and desktop
python3 tests/test_two_players.py  # two players in a simulated room
python3 tests/test_together.py     # a friend's bus, a pushed parked car, fallen lamps and posters, weather when a friend leaves
python3 tests/test_traffic.py      # the traffic keeps right and never drives into anything
python3 tests/test_brook.py        # the brook in Billdals park answers boots, hooves and wheels
python3 tests/test_online.py       # real browsers through the real relay (needs Node.js)
python3 tests/test_shared_world.py # two players see the same world
python3 tests/test_park.py         # Billdals park: streets, paths and edges, driven and ridden
python3 tests/test_lake.py         # Oxsjön: walked all the way round, waded, driven, and where it meets the old map
python3 tests/test_outer.py        # the square map: houses, streets, bridges and where new land meets old, streets that meet, no trees on them, the slip roads
python3 tests/test_row.py          # two oars, circles with one, and the parents brought home from the island
python3 tests/test_folk_drive.py   # people on foot stay in the street while I drive, ride or fly
python3 tests/test_parcel.py       # Klåvavägen 70, its motorbike and the very important parcel
python3 tests/test_plane.py        # the airfield, its five aeroplanes and Einar's thirty rings
python3 tests/test_cross.py        # passers-by, zebras and the lights by ICA
python3 tests/test_krog.py         # Krogabäcksvägen up to Uggleberget
python3 tests/test_memory.py       # how much memory the game takes on a phone
python3 tests/test_jump.py         # Carl's helicopter and the parachute jump
python3 tests/test_quad.py         # the quad park, its track, its five quads and Freja's lap
python3 tests/test_outdoor.py      # the two missions there: sausages and archery
python3 tests/test_errands.py      # the seven missions from the ride to the maths rocket, and greetings by time of day
python3 tests/test_ears_air.py     # cat ears for all to see, helicopters that cannot fly through each other
python3 tests/test_cat_hunt.py     # finds all ten cats, then looks for gaps in walls
python3 tests/test_live_loop.py    # the game starts and keeps running
```

They need no graphics card, so they take a few minutes. `test_buttons.py`, `test_shared_world.py` and `test_online.py` count failures; the others print what happened. Screenshots go to `tests/out/`.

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
