# 🥚 NibbleNest — Cozy Creature Haven

A kid-friendly (age 9), 100% offline creature-raising & snack-mixing PWA built with Vite + TypeScript.

## Features
- **3 Hatchable Eggs**: Pick *Coral Swirl*, *Mint Meadow*, or *Sky Starlight*, tap to crack and hatch a baby creature, and give it a name.
- **Zero-Stress Care**: 4 friendly meters (**Hunger**, **Energy**, **Fun**, **Clean**) drain slowly *only while the game is open*. Creatures never die, get sick, or run away.
- **Snack Kitchen (`src/data/recipes.ts`)**: Feed 6 base snacks or combine any 2 snacks in the Kitchen to discover **21 homemade treat recipes** that guide how your creature evolves.
- **37 Creatures & 24 Adult Evolutions (`src/data/creatures.ts`)**: Grow from **Baby → Kid → Teen → Adult** across 5 branches (**Water**, **Forest**, **Fire**, **Cuddly**, and rare **Rainbow** for balanced care), drawn procedurally with animated SVG/CSS.
- **4 No-Lose Mini-Games**: *Garden Catch* (drag/tilt/keys), *Ocean Bubble Pop* (color order), *Memory Match* (4×3 cards), and *Sunbeam Race* (tap-to-run with saved best time).
- **Creature & Recipe Book, Cozy Shop, and Friends Room**: Collect all 37 creatures and 21 recipes, buy wearable accessories and room decor with coins, and save up to **6 creatures**.
- **Offline-First Android PWA**: Zero CDNs or runtime network calls, deterministic `sw.js` precaching, `navigator.storage.persist()` on first launch, and responsive layouts tailored for Android phones in both **portrait** and **landscape**.

## Development
```bash
npm install
npm run dev      # Start local dev server
npm test         # Run Vitest suite (combine logic & save migration)
npm run build    # Type-check + build production offline PWA into dist/
npm run preview  # Preview built production PWA
```
