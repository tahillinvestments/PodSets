# PodSets — 3D Studio Architecture Collection

Interactive **Three.js 3D architectural renders** of modern urban studio spaces, bundled as zero-CDN self-contained HTML experiences.

## Collection Models

### 1. STUDIO 04 — Urban Loft Podcast Set (`dist/podcast_studio.html`)
- **Architectural Loft Shell**: Board-formed concrete monolith, cantilevered light cove, warm shadow-gap LEDs, quadratic acoustic diffusers, smoked-walnut acoustic slats, microcement floor, and a floor-to-ceiling Crittall window overlooking a 3D night skyline.
- **Hero Podcast Set**: Smoked American walnut table, cognac leather broadcast chairs, dual Shure SM7B-style microphones on boom arms, CNC billet aluminum audio console with live animated OLED waveform/VU meters, and cinema B/C camera rigs.
- **Controls**: 5 camera presets (`1`–`5`), 4 lighting moods (`Late Night`, `Golden Hour`, `Noir`, `Daylight`), `ON AIR` (`Space`), `Haze`, `Drift`, `Hide HUD` (`H`).

### 2. STUDIO 05 — Modern Urban Music & Recording Studio (`dist/music_studio.html`)
- **Architecture & Captivating Digital LEDs**: Board-formed concrete loft, vertical smoked-walnut acoustic slats, floating acoustic ceiling cloud, Crittall skyline window, and animated geometric digital LED light lines running across the walls, ceiling, console, and booth perimeter.
- **State-of-the-Art Mixing & Mastering Command Center**: Monolithic blackened-steel & walnut studio desk with glowing digital contour lines, 24-channel motorized fader console with live animated digital meter bridge & FFT spectrum, triple studio displays (live scrolling ultrawide DAW + dual parametric EQ analyzers), dual angled 19" outboard mastering racks (tube compressors with warm VU meters & digital EQs), 49-key synth & animated 32-pad beat controller, copper-cone nearfield & soffit main monitors, and cognac-leather producer chair.
- **Large Glass-Walled Recording Booth**: Floor-to-ceiling studio observation glass with blackened-steel mullions, acoustic glass door with glowing `RECORDING` sign, floating smoked-oak isolation floor, corner bass traps, suspended large-diaphragm tube condenser mic with shockmount & pop filter, music stand, 88-key stage piano, wall-mounted electric guitars, and tube amp cabinet.
- **Cozy Urban Lounge Space**: Oversized textured wool rug, deep L-shaped cognac full-grain leather modular sectional with charcoal wool throw pillows, honed dark travertine coffee table with warm under-glow LED plinth, walnut accent armchair, sculptural brass arc floor lamp, smoked-walnut listening credenza with hi-fi turntable & vinyl library, and indoor olive/ficus tree.
- **Interactive 3D Producer Avatar**: Custom 3D character modeled with dreadlocks, glasses, beard, black t-shirt, shiny silver `'AC'` chain necklace, shiny silver left-wrist watch, dark urban jeans, Jordan high-tops, and dual-state studio headphones (around neck normally, over ears in Perform mode). Walk freely (`WASD`/Arrows or click floor), **Lounge** on the sectional, **Perform** at the booth mic (with automatic swinging acoustic door), or sit at the **Console & Activate It**.
- **Real-Music Reactive Console & Gear**: Activating the console drives the ultrawide DAW timeline, 24-ch meter bridge, dual EQ analyzers, 32-pad matrix, 12 analog outboard VU meters, motorized faders, monitor woofer cones, studio LEDs, and lounge turntable from real audio (`HV Catalog` 45-track Web Audio FFT or simplified `You-Mix` YouTube instrumental beats by genre & 10-BPM step within ±5 BPM with memorized session history).
- **Controls**: 7 camera presets (`1`–`7`: `Wide`, `Console`, `Lounge`, `Booth`, `Rack & Gear`, `Overview`, `Follow`), 4 lighting moods (`Midnight Session`, `Amber Analog`, `Cyber Noir`, `Golden Dusk`), `WASD`/Click-to-walk, `E` Activate Console, `RECORDING` (`Space`), `Haze`, `Drift`, `Hide HUD` (`H`).

## Project Structure

```
├── build.mjs                           # Multi-model zero-CDN HTML bundler (esbuild)
├── package.json
├── vercel.json                         # Vercel static build configuration (dist/)
├── dist/
│   ├── index.html                      # PodSets Collection Gallery landing page
│   ├── podcast_studio.html             # STUDIO 04 standalone 3D build
│   └── music_studio.html               # STUDIO 05 standalone 3D build
└── src/
    ├── main.js                         # STUDIO 04 entrypoint
    ├── scene/                          # Shared PBR textures, PMREM/skyline & STUDIO 04 modules
    └── studios/
        └── musicStudio/                # STUDIO 05 modules (main, room, consoleAndGear, lounge, lighting, textures)
```

## Build

```bash
npm install
npm run build
```
