# Commands

## Install
```bash
npm install
```

## Dev
Запуск renderer, TypeScript watch для main/preload/shared и Electron shell:
```bash
npm run dev
```

Алиас для desktop-режима:
```bash
npm run desktop
```

Скрипт автоматически выбирает свободный dev-порт, если `5173` уже занят.

Отдельно:
```bash
npm run dev:renderer
npm run dev:node
npm run electron:dev
```

## Build
Полная сборка:
```bash
npm run build
```

Только Electron/Node слои:
```bash
npm run build:node
```

Только renderer:
```bash
npm run build:renderer
```

## Typecheck
```bash
npm run typecheck
```

## Test
Тест критичной логики формата проекта:
```bash
npm test
```

`npm test` включает:
- format и project-tree tests;
- application command dispatcher tests;
- internal MCP adapter tests.

## Output
- `dist/electron` — compiled Electron/main/preload/shared output
- `dist/renderer` — Vite renderer build
