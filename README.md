# Vinay Singh — Open-World 3D Driving Portfolio

A playful, **Bruno Simon–inspired** low-poly interactive 3D driving portfolio built with **Three.js (r128)** and pure zero-build ES modules—designed for instant automatic deployment on **Vercel** on every `git push`.

> The previous hover-mech cyber-shooter build is preserved safely in Git history under tag `v1-cyber-mech`.

## Features

- **Sunlit Low-Poly Toy Diorama Island** — lush island plateau, sandy beach rim, turquoise ocean, floating clouds, pine trees, cobblestone roads, stunt ramps, and warm **Day / Sunset / Night** lighting presets (with real car headlights at night!).
- **Custom Arcade RC-Car Physics (Zero External Physics CDN Risk)** — front-wheel steering, acceleration/reverse/braking, drifting, suspension pitch & roll, swaying RC antenna, jump/hop (`Space`), ramp launches, **Shift Turbo Boost** flames, and soft grounded shadows.
- **Physical Knockable Props** — smash through giant `VINAY SINGH` wooden/painted welcome blocks, knock down the 10-pin **Bowling Alley** (with strike detection!), bounce the giant soccer/beach ball, topple colorful brick pyramids & traffic cones, and reset everything anytime with `Reset Props`.
- **Interactive Districts & Project Billboards** — drive onto glowing ground trigger pads (or click billboards / press `1–5`) to explore **About Garage**, **Projects Deck** (all 4 real projects with live 3D holographic previews), **Skills & Bowling**, **Timeline Tower**, and **Contact Lighthouse** (saved local Inbox + `mailto:` fallback).
- **Hidden Collectible Stars** — hunt all 6 golden stars scattered around the island and off the stunt ramps!
- **Multi-Input Support** — Keyboard (`WASD`/Arrows, `Shift`, `Space`, `H` horn, `R` respawn, `1–5` teleport, `M` map), **Mobile Touch Joystick + Buttons**, and **Gamepad API** (Xbox/PlayStation controllers).
- **Live Admin CMS** — full CRUD editor persisted in `localStorage` (edit car paint/accent theme, profile, stats, skills, projects, timeline, contact links, read Contact Inbox, download/upload/copy JSON), all XSS-escaped.
- **Zero-Build Vercel Deployment** — `vercel.json` serves static ES modules directly; no local bundler or GPU build needed.

## Controls

| Action | Input |
| --- | --- |
| Drive & Steer | `WASD` or `Arrow Keys` / Touch Joystick / Gamepad Left Stick |
| Turbo Boost | `Shift` / `B` button |
| Jump / Hop | `Space` / `A` button |
| Car Horn | `H` |
| Open Active District | `E` / `Enter` or tap the prompt pill / click any billboard |
| Respawn Car | `R` |
| Reset Knockable Props | `X` or `PROPS` button |
| Quick Travel to District | `1–5` or `M` (Map) |

## Live Deployment

- Production: **https://vinay-3d-portfolio-bay.vercel.app**
- Auto-deploy: every `git push` to `main` triggers an instant Vercel production deployment.
