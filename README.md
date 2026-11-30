# Arc Street Racing

A fast 3D arcade street racer for phones and desktop. Race a sunset highway and an alpine pass against the clock, dodge traffic, drift through bends, grab nitro and upgrade your car in the Garage. It runs fully in the browser with no wallet or payments.

Built with [Arc Studio](https://studio.arc.io)

## Features

- Third-person chase camera, landscape or portrait
- Two roads: Arc City Run (neon city boulevard) and Mountain Highway
- Checkpoints that add time, a finish line, win and lose screens
- Tilt steering with the phone's motion sensors, adjustable sensitivity and a calibration option (on-screen buttons and keyboard as fallback)
- Collectible USDC-style coins along the road (in-game collectibles only, no real value) with a coin counter
- Nitro boost, nitro pickups, drifting and near-miss bonuses
- Garage with three cars, eight paint colors and upgrades for Speed, Handling, Acceleration and Nitro
- Settings for sound, vibration, graphics quality and speed unit
- Progress (credits, upgrades, best times) saved on the device

## Controls

- Phone: tilt left and right to steer, on-screen brake and nitro buttons (steering buttons appear if no motion sensor is available)
- Keyboard: arrow keys or A / D to steer, S or Down to brake, Space for nitro, Esc or P to pause
- Hold brake while steering at speed to drift

## Tech stack

React, TypeScript, Vite, Tailwind CSS, three.js

## Development

Prerequisites: [Bun](https://bun.sh)

```bash
bun install
bun run dev        # start the dev server
bunx vite build    # production build
bun run check      # lint and typecheck
bun run test:sim   # headless race simulation smoke test
```

### Environment variables

None.
