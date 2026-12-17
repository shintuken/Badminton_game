# SHUTTLE LEGENDS — V3.0a

Original fantasy arcade badminton game for the web, built with Three.js / WebGL and a Canvas fallback.

## Run locally

No dependency installation is necessary for the game itself. Start a static server from the repository root:

```sh
python3 -m http.server 8000 --directory dist
```

Open http://localhost:8000/ in a browser. Open http://localhost:8000/?art-review=1 to inspect character models and animations. Use the in-game controls guide for local PvP, AI, or training.

## Tests

```sh
node test.mjs
```

## Current version

- Best-of-three sets, first to eight points.
- Five original fantasy champions; Lyra and Kael have experimental articulated chibi meshes.
- Local two-player mode, AI and training, stamina, three dash charges, rage and ultimates.
- Three.js renderer, Canvas fallback, original game audio, splash art, arena art, and alternate sprite assets.

The chibi models are procedural 3D prototypes, not final sculpted GLB characters. Automated gameplay and rig tests pass. Browser inspection used the Canvas fallback; WebGL device performance still requires verification.

The Three.js license is included in `dist/THREE-LICENSE`. The game is a standalone static site; no backend or secret credentials are required.
