# Vinay Singh — Open-World 3D Game Portfolio (v2 Modular)

An interactive, modular **Three.js (r128)** open-world 3D developer portfolio designed for **zero-build instant deployment on Vercel**. Every `git push` triggers Vercel to deploy automatically—no local bundler or heavy GPU build needed.

## What Was Upgraded

- **Clean ES-Module Architecture** — separated into `config/`, `utils/`, `audio/`, `engine/`, and `ui/` modules with hand-crafted CSS (no Tailwind CDN runtime overhead).
- **Accurate Dual Cannon Beams** — laser origins transform with the mech's actual facing (`localToWorld`), firing cleanly from the shoulder cannons in any 360° direction.
- **Live 3D Theme Sync** — changing colors in the Admin CMS immediately updates both the HUD CSS variables *and* the 3D scene (`background`, `fog`, lights, grid, roads, mech visor, thruster ring, and starfield).
- **XSS-Safe Rendering** — all profile, skills, projects, timeline, and contact fields pass through strict HTML/attribute escaping and URL sanitization (`http:`, `https:`, `mailto:`).
- **Performance & Memory Safety** — shared geometries/materials for debris, enemy projectiles, and shockwaves; explicit `.dispose()` on per-shot laser buffers; persistent threat indicator DOM nodes (zero per-frame `innerHTML` churn); resize-cached 3D artifact viewer.
- **Rock-Solid State & Controls** — cancellable wave respawn timer, `pointerlockchange` sync, `blur`/`visibilitychange` input reset, deep-merged `localStorage` persistence, and graceful WebGL fallback.
- **New Features** — full CRUD Admin CMS (add/edit/delete projects, timeline items, skills, and stats + Inbox tab for contact messages), JSON file download/upload & Clipboard API export, mobile virtual joystick, auto-regenerating shield, walk-over loot collection, skyscraper procedural window lighting, mech hover/tilt physics, and `1–6` quick-district hotkeys.

## Controls

| Action | Keys / Input |
| --- | --- |
| Move | `WASD` (hold `Shift` to boost, `Space` to jump) / Mobile joystick |
| Rotate 360° | Edge-pan, `←`/`→`, `J`/`L`, `,`/`.`, Right/Middle-drag, `Alt`+Move, HUD buttons |
| Quick-Turn 180° | `R` |
| Free 360° Mouse-Look | `V` |
| Fire / Open Landmark | Left Click, Hold, or `F` |
| Nova Shockwave | `Q` |
| Inspect Nearby District | `E` (or press `1–6` to jump directly) |
| Map / Fast Travel | `M` |
| Admin CMS | Top-right `ADMIN` button |

## Auto-Deploy to Vercel via Git

1. Create a new repository on GitHub (empty, no README needed).
2. From this folder, push to GitHub:
   ```powershell
   git remote add origin https://github.com/<YOUR_USERNAME>/<YOUR_REPO>.git
   git branch -M main
   git push -u origin main
   ```
3. Go to [vercel.com/new](https://vercel.com/new), import the GitHub repository, and keep the defaults (`vercel.json` already sets `framework: null` and `outputDirectory: "."`).
4. Click **Deploy**. Every future `git push` to `main` automatically builds and deploys a live preview/production URL on Vercel.

## Project Layout

```text
vinay-3d-portfolio/
├── index.html
├── vercel.json
├── .gitignore
├── README.md
└── src/
    ├── styles.css
    ├── main.js
    ├── config/
    │   └── defaultData.js
    ├── utils/
    │   ├── dom.js
    │   └── storage.js
    ├── audio/
    │   └── sfx.js
    ├── engine/
    │   ├── world.js
    │   ├── combat.js
    │   └── artifactViewer.js
    └── ui/
        ├── hud.js
        ├── inspectModal.js
        └── adminPanel.js
```
