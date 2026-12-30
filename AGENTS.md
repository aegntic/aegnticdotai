# AGENTS.md

This repository contains a Vite + React + TypeScript codebase, plus two related
reference implementations in `aegnticdotai-home/` and `blog-entry-extracted/`.
Use this file as the canonical guidance for agentic changes in this repo.

## Quick Orientation

- Production homepage: `index.html` (handcrafted static page with the GSAP scroll journey)
- Global navigation: `public/premium-nav.js` + `public/premium-nav.css`
- Shared typography and interaction baseline: `public/design-system.css`
- Primary catalogue pages: `public/{systems,agents,plugins,products}/`
- React reference implementation: `src/` (not currently mounted by the root `index.html`)
- Reference React apps: `aegnticdotai-home/`, `blog-entry-extracted/`
- Homepage styling and animations: inline CSS and GSAP in `index.html`
- React reference styling: Tailwind v4 with custom CSS in `src/styles/`
- Icons: `lucide-react` + `Icon3D` component
- Data viz: `recharts` (used in research templates)

## Build / Dev / Preview Commands

Run commands from the directory that contains the relevant `package.json`.

### Production site (repository root)

- Install: `npm install`
- Dev server: `npm run dev`
- Production build: `npm run build`
- Preview build: `npm run preview`

### Reference app: `aegnticdotai-home/`

- Install: `npm install`
- Dev server: `npm run dev`
- Production build: `npm run build`
- Preview build: `npm run preview`

### Reference app: `blog-entry-extracted/`

- Install: `npm install`
- Dev server: `npm run dev`
- Production build: `npm run build`
- Preview build: `npm run preview`

## Linting / Formatting

- No ESLint/Prettier configs are present in the repo.
- Do not introduce new linters/formatters unless explicitly requested.
- Preserve the existing formatting style (see Code Style Guidelines).

## Testing

- Root tests use Node's built-in test runner (`node:test`) in `tests/*.test.mjs`.
- CI (`.github/workflows/ci.yml`) uses Node 26, `npm ci`, and `node --test tests/`.
- Run the complete suite from the repository root: `node --test tests/*.test.mjs`.
  This explicit file glob also works on Node 24. There is no `npm test` script.
- Run the existing tests before and after changes; add scoped regression coverage
  when needed using the existing runner rather than introducing a new framework.

### Running a Single Test

- From the repository root: `node --test tests/blog-dates.test.mjs`.
- Substitute the relevant test file under `tests/` for other suites.

## Environment Notes

- Vite environment variables are accessed via `import.meta.env`.
- `aegnticdotai-home/` and `blog-entry-extracted/` inject `GEMINI_API_KEY` via
  `vite.config.ts` as `process.env.GEMINI_API_KEY` and `process.env.API_KEY`.

## Code Style Guidelines

### General

- Language: TypeScript + React (functional components).
- Indentation: 4 spaces in TS/TSX, 2 spaces in JSON.
- Semicolons are used consistently; keep them.
- String quotes: prefer single quotes in TS/TSX.
- Prefer explicit, descriptive names over abbreviations.

### Imports

1. React and hooks first.
2. Third-party libraries next (e.g., `lucide-react`, `framer-motion`).
3. Local imports last, relative paths.
4. Keep imports grouped with a blank line between groups.

Example ordering:

- `import React, { useState } from 'react';`
- `import { Menu } from 'lucide-react';`
- `import Icon3D from './Icon3D';`

### Components

- Use `const ComponentName: React.FC<Props> = () => { ... }`.
- Export the component as default at the end of the file.
- Keep component files focused; extract helpers when logic grows.
- Prefer early returns for invalid states.

### Types and Interfaces

- Use `interface` for component props and shared shapes.
- Keep prop interfaces near the component definition.
- Use union types for controlled values (e.g., `'large' | 'small'`).
- Avoid `any`; if unavoidable, isolate it and explain via naming.

### State and Effects

- Prefer `useState` for local UI state.
- Use `useEffect` only when interacting with DOM, timers, or storage.
- Clean up global listeners in `useEffect` return functions.
- Avoid mutating state directly; always use setters with functional updates.

### Error Handling

- Use `try/catch` around `localStorage`, clipboard, and JSON parsing.
- Log actionable errors with context (component or feature prefix).
- Keep user-facing behavior graceful (no hard crashes in UI).

### Styling

- Tailwind classes live inline in JSX; keep class lists readable.
- Prefer semantic utility ordering: layout → spacing → typography → color → effects.
- Shared production styles belong in `public/design-system.css`; primary catalogue
  layout belongs in `public/catalog.css`. React reference styles remain in
  `src/styles/global.css` or `wireframe.css`.
- Use design tokens in `@theme` where possible.

### Naming Conventions

- Components: `PascalCase`.
- Hooks: `useCamelCase`.
- Files: `PascalCase.tsx` for components, `camelCase.ts` for utilities.
- CSS classes: `kebab-case` or Tailwind utilities.

### DOM and Accessibility

- Use `aria-hidden`, `aria-label`, and semantic tags when needed.
- Prefer button elements for actions, anchor tags for navigation.

## Repo-Specific Patterns

- The production scroll effects live in `index.html`; preserve their section IDs
  and script hooks when changing content.
- The global menu is injected on every public page by `public/premium-nav.js`.
  Keep the six primary headings `/home`, `/systems`, `/agents`, `/plugins`,
  `/products`, and `/contact` aligned with `SITEMAP.md`.
- Preserve the landing hero, robot-arm entrance, robot cohort, imagery, and overall
  rhythm unless a change is explicitly requested.
- Inter body copy and Space Grotesk display type are self-hosted from
  `public/fonts/`; do not reintroduce a runtime Google Fonts dependency.
- The React reference implementation has its own navigation and custom keyframes in `src/styles/global.css`.
- Dev tools allow inline editing in dev mode; keep their state stable.

## What Not To Do

- Do not add new tooling configs (ESLint/Prettier/Testing) without request.
- Do not change formatting style or indentation width.
- Do not introduce new dependencies unless requested.
- Do not remove or rename sections in `App.tsx` without alignment.

## Cursor / Copilot Rules

- No `.cursor/rules/`, `.cursorrules`, or `.github/copilot-instructions.md`
  files exist in this repository at the time of writing.
- If added later, update this file to include their guidance.
