# Arc Street Racing

A fast 3D arcade street racer for phones and desktop. Race a sunset highway and an alpine pass against the clock, dodge traffic, drift through bends, grab nitro and upgrade your car in the Garage. It runs fully in the browser with no wallet or payments.

Built with [Arc Studio](https://studio.arc.io)

## Features

- Third-person chase camera, landscape or portrait
- Eight levels with a progression system: later levels unlock after you finish the previous one, with more traffic, road works (cones, barriers, broken-down cars), tighter roads, sharper turns and higher speeds. Completed levels show stars, best time and best score, and can be replayed
- Checkpoints that add time, a finish line, win and lose screens
- On-screen racing steering wheel: drag it left or right, steering is proportional to the wheel angle, and it springs back to centre when released. Adjustable steering sensitivity in Settings
- Collectible USDC-style coins along the road (in-game collectibles only, no real value) with a coin counter
- Nitro boost, nitro pickups, drifting and near-miss bonuses
- Garage with three cars, eight paint colors and upgrades for Speed, Handling, Acceleration and Nitro
- Settings for sound, vibration, graphics quality and speed unit
- Progress (credits, upgrades, best times) saved on the device

## Controls

- Phone: drag the steering wheel at the bottom centre, with Brake at the lower left and Nitro at the lower right
- Desktop: drag the wheel with the mouse, or use the keyboard: arrow keys or A / D to steer, S or Down to brake, Space for nitro, Esc or P to pause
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
bun run test:sim   # headless simulation: steering, barrier recovery, all 8 levels, unlock rules
```

### Environment variables

None.
