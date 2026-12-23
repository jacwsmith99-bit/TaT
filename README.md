# Travel a Trip

A mobile-first, single-player travel game for the browser. Start in Portland or pick a different starting region from the menu before your first trip. Pick one of the three walking routes and tap **Start Trip**. Your character travels automatically. Every career journey takes **at least two minutes**, even with maximum speed upgrades.

- **Trips** shows reachable routes for your current vehicle. A star indicates extra pay. The refresh button has a 10-second cooldown.
- **Upgrades** lets you spend earnings between trips. The first bicycle costs $160 at level 3.
- **Vehicles → Try** runs an accelerated preview without affecting your career. Try a train to Seattle, a ferry to Victoria or a flight to Tokyo.
- **Atlas** shows your discoveries, recent trips and milestones. Drag or pinch the map, use the globe to switch views and tap the crosshair to reset.
- **Menu** includes backup export and import. Saves stay in this browser on this device. Only your current trip can finish while away.

## Hosting

This is a static project with relative URLs and no build step or external runtime dependencies. For GitHub Pages use **Settings → Pages → Deploy from a branch → main → / (root)**. The project URL after deployment is https://jacwsmith99-bit.github.io/TaT/.

For local development serve the repository root over HTTP with `python3 -m http.server 8000`. Open http://localhost:8000/. Run `node --test` with Node 20 or later for route, timing and progression tests.

## World and routing

The prototype connects 40 real cities across six continents. The local map is a seeded schematic district, with fictional stops, trails and streets. Regional service corridors and terminals are gameplay abstractions. They do not reproduce actual timetables, station locations or street layouts.

Walking and cycling use paths or roads. Scooters use local roads. Cars can also use intercity road connections. If your traveler starts on a hiking trail, they must walk to a road before getting in a car. A train requires a rail link and stations, a ship requires ports and a sea route, and a plane requires airports. Transfers are included in the quote. Canceling returns you to the last reached stop. Changing the camera never changes your position.

- `src/network.mjs` defines the fixed hubs, corridors, deterministic district graphs, shortest paths and transfer rules.
- `src/game.mjs` calculates offers, movement, progression and arrival rewards.
- `src/map.mjs` and `src/art.mjs` draw the map and original pixel sprites.
- `src/app.mjs` handles the UI, local storage and test rides.

The country outlines in `src/earth.json` are simplified exterior rings from [Natural Earth 1:110m Admin 0 Countries](https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_110m_admin_0_countries.geojson), in hundredths of degrees using signed delta encoding. Natural Earth data is public domain. Small islands and narrow waterways may be absent at this scale.

This first build has no audio, multiplayer or prestige system. Audio is reserved for the Roblox version.
