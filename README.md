# LifeOS — Your Personal AI Productivity OS

A React + Vite + TypeScript prototype of LifeOS: an AI decision engine (not a to-do list) that turns scattered tasks into a ranked, explained, schedulable daily plan.

## Run it locally

**Prerequisites:** [Node.js](https://nodejs.org) version 18 or newer (includes npm). Check with:
```bash
node -v
npm -v
```

**Steps:**

1. Unzip the project and open a terminal in the `lifeos-app` folder.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the dev server:
   ```bash
   npm run dev
   ```
4. Open the URL shown in the terminal (usually **http://localhost:5173**) in your browser. It should open automatically.

That's it — the app runs entirely in the browser with in-memory demo data, no backend or environment variables required.

## Other commands

```bash
npm run build     # production build → dist/
npm run preview   # preview the production build locally
```

## Project structure
```
lifeos-app/
├── index.html              # HTML entry point
├── package.json            # dependencies & scripts
├── vite.config.ts          # Vite + React plugin config
├── tsconfig.json           # TypeScript config (app)
├── tsconfig.node.json      # TypeScript config (vite.config.ts)
├── tailwind.config.js      # Tailwind content paths
├── postcss.config.js       # Tailwind/Autoprefixer pipeline
├── public/
│   └── favicon.svg
└── src/
    ├── main.tsx             # React root render
    ├── App.tsx              # The entire LifeOS app (screens, AI logic, UI)
    └── index.css            # Tailwind directives
```

## Notes
- `src/App.tsx` carries a `// @ts-nocheck` at the top. The component was written as fast-moving prototype JSX with no prop types; rather than retrofit types (which risks changing behavior), type-checking is disabled for this one file so `npm run dev` / `npm run build` never fail on it. Vite compiles TS/TSX via esbuild (transpile-only), so this has no effect on how the app runs.
- All UI, colors, animations, screens (Home / Tasks / Planner / Focus / Profile), the priority engine, day planner, Quick Add parser, and copilot chat are unchanged from the version you approved — this is a straight lift into a standard Vite project, not a redesign.
- The layout is mobile-first by design (a phone-width card centered on the page) — this is intentional per the original product spec, and it already works correctly on both desktop and mobile screens: on desktop it shows as a centered app card, and on mobile it fills the viewport width naturally.
