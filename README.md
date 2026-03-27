# ArchKit Desktop

Desktop knowledge map / architecture explorer for modeling internal systems, dependencies, configs, jobs, APIs, databases, and integrations.

## Current Status
Phase 0 - Foundation.

Implemented:
- Electron + React + TypeScript shell
- safe preload bridge
- shared domain model and Zod validation
- versioned `.archkit` JSON project format
- create / open / save project flow
- minimal landscape vs system details navigation shell
- placeholder UI layout with sidebar, canvas, and details panel
- persistence abstraction and foundation services for future scanner / AI modules

## Install
```bash
npm install
```

## Run
```bash
npm run dev
```

Если нужен явный desktop-алиас:
```bash
npm run desktop
```

## Build
```bash
npm run build
```

## Test
```bash
npm test
```

## Project Format
Projects are stored as `.archkit` JSON documents with `formatVersion` for future migrations.

## Next Step
Phase 1 will introduce the real systems landscape: create/edit systems, create/edit relations, and deeper navigation into system details.
