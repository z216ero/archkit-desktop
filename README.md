# ArchKit Desktop

Desktop knowledge map / architecture explorer for modeling internal systems, dependencies, configs, jobs, APIs, databases, and integrations.

Current direction:
- manual architecture modeling and system passports;
- external repository analysis through GitHub MCP / Context7 MCP;
- controlled mutations through typed commands and the internal adapter layer.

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
- persistence abstraction and foundation services for command-driven automation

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
The next product focus is the command / adapter layer and navigation polish for the explorer and system details views.
