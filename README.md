# VTT_Test_Babylon

A **Virtual Tabletop (VTT)** built one-shot with **BabylonJS** — pure HTML/CSS/JS, no build step, loads from CDN.

## Features

- **3D battle map** with procedural stone texture and grid overlay (16×16 cells)
- **Orbit camera** — scroll to zoom, right-drag to pan, left-drag to orbit
- **Draggable tokens** with snap-to-grid animation, selection halo, emissive glow rings
- **Soft shadows** (blur exponential shadow map, 2048px)
- **Fog of war** — dynamic reveal around tokens, manual reveal/hide all
- **3D dice rolling** — d20 icosahedron tumbles and lands with floating result
- **Atmospheric effects** — HDR environment lighting, volumetric fog, dust particles
- **Post-processing** — bloom, FXAA, ACES tone mapping, vignette
- **Token roster GUI** — add tokens, delete selected, reset camera, roll dice
- **Keyboard shortcuts** — `R` roll d20, `F` reveal fog, `H` hide fog, `Esc` deselect

## Run

No dependencies, no build. Just serve the directory:

```bash
# Python
python3 -m http.server 8080

# Or any static server
npx serve .
```

Then open `http://localhost:8080`.

## Tech

- BabylonJS core + GUI (UMD CDN)
- Procedural `DynamicTexture` for grid, fog-of-war, and dice result billboards
- `PointerDragBehavior` for token dragging
- `ShadowGenerator` with blur exponential shadow maps
- `DefaultRenderingPipeline` for bloom/FXAA/vignette/ACES
- `GlowLayer` for emissive token rings
- `ParticleSystem` for atmospheric dust

## File structure

```
index.html          — entry point, loads CDN + scripts
css/style.css       — loading screen, hint badge
js/config.js        — grid/token/fog configuration + token presets
js/environment.js   — skybox, HDR env, lights, shadows, walls, pillar, post-processing, dust
js/grid.js          — procedural grid texture, fog-of-war texture, snap helper
js/token.js         — token mesh (cylinder + ring + cap + halo), drag behavior, selection
js/dice.js          — 3D d20 rolling animation with floating result billboard
js/gui.js           — Babylon GUI sidebar (roster, dice, fog, camera controls)
js/main.js          — engine, scene, camera, module wiring, initial token placement
```

## License

MIT