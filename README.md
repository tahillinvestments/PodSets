# PodSets — STUDIO 04

Interactive **Three.js 3D architectural render** of a modern masculine urban minimalistic podcast studio (**Studio 04**).

## Highlights

- **Architectural Loft Shell**: Board-formed Tadao Ando concrete monolith with tie-rod dimples, cantilevered light cove, recessed warm shadow-gap LEDs, quadratic acoustic diffusion relief, vertical smoked-walnut acoustic slat wings, blackened-steel shelving niche, honed microcement floor, and a floor-to-ceiling steel-mullioned Crittall industrial window overlooking a 3D night skyline.
- **Hero Podcast Set**: Smoked American walnut table on fluted blackened-steel plinths, cognac full-grain leather architectural chairs, dual Shure SM7B-style broadcast microphones on low-profile boom arms, CNC-milled billet aluminum audio console with live animated OLED waveform/VU meters, cinema B/C cameras on tripods, smoked crystal glassware, espresso mug, laptop show-notes, and reference headphones.
- **Zero-CDN Self-Contained Build**: Procedural PBR CanvasTextures (diffuse, roughness, bump) and `three` bundled cleanly into a single standalone HTML file (`dist/podcast_studio.html`) with no external network dependencies.

## Controls

- **Orbit & Zoom**: Drag to orbit inside the studio, scroll to zoom
- **Camera Presets (`1`–`5`)**: `Wide`, `Host POV`, `Guest POV`, `Console`, `Rig`
- **Lighting Moods**: `Late Night`, `Golden Hour`, `Noir`, `Daylight`
- **Studio Toggles**: `ON AIR` (`Space`), `Haze` (volumetric light shafts & dust motes), `Drift` (gentle camera breathing), `Hide HUD` (`H`)

## Project Structure

```
├── build.mjs                 # Zero-CDN single-file HTML bundler (esbuild)
├── package.json
├── vercel.json               # Vercel static build configuration (dist/)
├── dist/
│   ├── index.html            # Root entry build for static hosting (Vercel, etc.)
│   └── podcast_studio.html   # Self-contained standalone Three.js build
└── src/
    ├── main.js               # Renderer, EffectComposer/Bloom, OrbitControls, camera presets & HUD
    └── scene/
        ├── environment.js    # Custom dark-studio PMREM environment & 3D urban skyline
        ├── heroSet.js        # Walnut table, leather chairs, SM7B mics, CNC console, props & cinema rigs
        ├── lighting.js       # Physical lights, volumetric beams, dust motes & 4 mood presets
        ├── room.js           # Loft concrete/walnut architecture, Crittall window, credenza & rigging
        └── textures.js       # Procedural PBR textures & live animated console/laptop/monitor screens
```

## Build

```bash
npm install
npm run build
```

This generates `dist/index.html` and `dist/podcast_studio.html`, which can be served statically or opened directly in any modern WebGL browser.
