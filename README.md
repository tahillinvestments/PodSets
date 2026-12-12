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
- **Interactive 3D Producer Avatars (`HV` & `AC`)**: Exclusive single-character switcher lets you toggle between **HV** (backwards dark fitted cap, champagne-gold & smoked teardrop **aviator fashion sunglasses**, dark charcoal urban streetwear outfit, layered silver chains & iced square pendant, left watch, iced bracelet, tapered cuffs, and black/white Nike Air Max sneakers with translucent heel Air windows) and **AC** (dreadlocks, wayfarer glasses, beard, black t-shirt, silver `'AC'` chain necklace, left-wrist watch, dark urban jeans, and Jordan high-tops), plus dual-state studio headphones and vocal-reactive animation. Walk freely (`WASD`/Arrows or click floor with 2D A* obstacle-avoiding pathfinding & wall-slide collision) without walking through furniture or glass, **Lounge** on the sectional, **Perform** inside the vocal booth (with automatic swinging acoustic door), or sit at the **Console & Activate It**.
- **Real-Music Reactive Console & Gear (`You-Mix Beats`, `HV Catalog`, & `My Takes`)**: Activating the console defaults to **You-Mix Beats** (YouTube instrumental beats by genre & 10-BPM step within ±5 BPM with memorized `You-Mix Queue` and **Clear Queue**) alongside **HV Catalog** (45-track Web Audio FFT) and **My Takes** (listen to recorded booth vocals outside the booth with your latest Booth Polish EQ/compression/plate/limiter, Vocal/Beat mix levels, Snap-to-Beat, and micro-nudge settings). Real audio and vocal playback drive the ultrawide DAW timeline, 24-ch meter bridge, dual EQ analyzers, 32-pad matrix, 12 analog outboard VU meters, motorized faders, monitor woofer cones, studio LEDs, and lounge turntable.
- **Simplified Vocal Booth Mic Recorder & Bluetooth-Safe Routing**: Entering the booth opens the streamlined booth HUD with one-tap `Record` (automatically arms and disarms mic cleanly when done while keeping pro `Settings` & `Mix & Sync` drawers one click away). Powered by **YOUMix Beat-Sync DSP** (adaptive leading-silence trim & energy-flux vocal onset detection, auto-gain staging, multi-sample median dual-clock beat anchor, `Snap to Beat`, ±5/25ms & ±300ms micro-nudge, 250ms drift guard, `Studio Polish`) and **mobile recording best practices** (synchronous `AudioContext` unlock, native sample rate, `AudioWorklet` + `ScriptProcessor` capture, iOS `audioSession` routing, `Headphones · Best` vs `Phone Speakers`, automatic capture-context teardown and **output/Bluetooth playback routing restoration** when disarming or leaving the booth, direct monitor off by default, `Screen Wake Lock`, 1-bar count-in, `From Start` / `Punch-In`, `.wav` export).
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
        └── musicStudio/                # STUDIO 05 modules (main, room, character, consoleAndGear, lounge, musicEngine, vocalBooth, hvCatalog, lighting, textures)
```

## Build

```bash
npm install
npm run build
```
