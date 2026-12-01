# [App Name]

> Built with Arc Studio - money-powered apps in minutes

This is the **project memory** - what Arc Studio remembers about building this app. It helps future agents (or humans) understand and extend the project.

---

## What This App Does

[Brief description of what the app does and its primary use case]

## Tech Stack

- Frontend: React 18, Vite, TypeScript, Tailwind CSS
- Web3: wagmi v2, viem v2, ConnectKit
- Contracts: Solidity 0.8.28 + Foundry. Sources in `contracts/`, unit tests in `contracts/test/*.t.sol`. Build with `bun run contracts:build` (`forge build`), test with `bun run contracts:test` (`forge test`).
- Wallet: injected (MetaMask, etc.)
- Chain: Arc Testnet (Chain ID: 5042002, imported from `viem/chains`)
- Token: USDC (6 decimals) (Address: 0x3600000000000000000000000000000000000000, Chain: Arc Testnet)
- Toasts: Sonner

## Key Files

- `src/App.tsx` - Main application logic
- `src/components/` - UI components
- `src/config.ts` - wagmi config (chains, connectors, transports)

## Share links

- Starter apps already ship `getShareBase`, `buildShareLink` and `installShareSync` in `src/lib/share.ts`; import them instead of rewriting them.
- Keep shareable state in the URL path or query, not in the `#fragment`.
- Never put a secret (private key, claim secret, seed phrase, session token, API key) in the URL path or query, encoded or not: every in-app path and query is mirrored to the visitor's studio.arc.io address bar and browser history and reaches servers. A bearer claim secret goes only in the `#fragment` appended to the share link (`` `${await buildShareLink('/claim')}#${secret}` ``) and is read from `location.hash` on load. A link to the app's own share URL shown inside the app must be copy-only or open in a new tab with `target="_blank" rel="noopener noreferrer"`.
- Build every link a user copies or sends with `buildShareLink()` from `src/lib/share.ts`.
- Keep the `installShareSync()` call in `src/main.tsx` when editing it; it keeps the Studio address bar in step with in-app navigation.
- Navigate inside the app with relative links.

## To Run

```bash
bun install
bun run dev
```

## Arc Street Racing (game notes)

- Game code lives in `src/game/` (engine, physics, world, traffic, cars) and UI in `src/components/`.
- `src/game/engine.ts` owns the renderer; React talks to it through `src/game/useGame.ts`.
- Everything is placed in track coordinates (distance `s` along the road, lateral offset `d`). See `src/game/track.ts`.
- No wallet, no payments, no contracts. Wallet providers were removed from `src/main.tsx` on purpose.
- Arc branding: billboards, gantry signs, gates and truck trailers use the stylised mark drawn in `src/game/textures.ts`. Swap in the official logo asset there if available.
- `bun run test:sim` runs a headless bot through both roads.
- Tilt steering: `src/game/gyro.ts` (roll relative to the screen, so landscape and portrait both work). iOS needs the motion permission requested inside a tap (`enableTilt` is called when a race starts and from Settings). Calibration and sensitivity live in `Settings`.
- USDC coins: `src/game/coins.ts` (instanced, decorative only, never implies real value). Coin art is drawn in `src/game/textures.ts` and `UsdcCoin` in `src/components/ui.tsx`.
- Levels: `LEVEL_LIST` in `src/game/data.ts` (8 levels built by `makeLevel`; env = highway | city | mountain, plus a theme for sky/lighting). Progress is `SaveData.levels` (best time, score, stars, coins); a level unlocks when the previous one is completed (`isLevelUnlocked`). Save key is `arc-street-racing:v2` (v1 is migrated for cars, colors, upgrades, credits and settings).
- Driving: `src/game/physics.ts` (steering servo with rate limit, eased accel/brake/boost, barrier guidance, `kick` for collision slides). Tilt: `src/game/gyro.ts` (time-based filter, dead zone, response curve). Collisions and obstacles: `src/game/traffic.ts`.
- Only the menu backdrop level and the level being played stay loaded (see `Engine.ensureSession`). The engine lowers render resolution automatically when frames run long.
