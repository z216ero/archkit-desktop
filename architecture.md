# Architecture

## Current Phase
Phase 1 - Systems Landscape.

На этом этапе архитектура должна поддерживать:
- Electron shell;
- React renderer;
- безопасный preload bridge;
- shared domain/model layer;
- persistence layer для `.archkit`;
- Zustand state;
- graph layer на React Flow;
- отдельные CRUD services для систем и связей.

## Layers

### Main Process
Отвечает за:
- создание окна;
- регистрацию IPC handlers;
- доступ к файловой системе;
- native dialogs;
- persistence repository.

Main process не должен содержать UI state или React-логику.

### Preload
Отвечает за:
- безопасный bridge между renderer и main;
- ограниченное API в `window.archkit`;
- изоляцию renderer от прямого доступа к `fs`.

Preload не должен содержать доменную бизнес-логику.

### Renderer
Отвечает за:
- shell интерфейса;
- graph canvas;
- sidebar navigation;
- details panel;
- вызовы bridge API для загрузки и сохранения;
- пользовательское редактирование систем и связей.

Renderer не должен читать и писать файлы напрямую.

### Shared
Содержит:
- доменные типы;
- Zod schemas;
- factory helpers;
- project persistence helpers;
- SystemService и RelationService;
- bridge types;
- будущие scanner/AI interfaces.

Shared не должен смешивать domain logic и Electron-specific детали.

## Persistence
Формат проекта:
- `.archkit`
- JSON-based
- versioned through `formatVersion`

Persistence layer:
- validates through Zod;
- loads project from file;
- saves project back to file;
- supports backward-compatible load for older format versions where possible.

`ProjectRepository` остается отдельной абстракцией, чтобы:
- не связывать storage с UI;
- сохранить путь для migration logic;
- оставить место для scanner / AI tooling.

## State Management
Используется Zustand.

Состояние приложения включает:
- `currentProject`
- `currentProjectPath`
- `systems`
- `relations`
- `selectedSystemId`
- `selectedRelationId`
- `activeView`
- UI flags для панелей
- status/error indicators

Изменения доменной модели проходят через shared services, а не через прямую мутацию в компонентах.

## Graph Layer
Graph layer реализует основной screen Phase 1.

Состоит из:
- React Flow canvas;
- node renderer для систем;
- directed edges для связей;
- сохраненных координат `system.position`;
- selection sync со Zustand.

Правила:
- nodes соответствуют `System`;
- edges соответствуют `Relation`;
- drag изменяет только позицию системы;
- позиция сохраняется в проекте;
- selection отображается в details panel;
- double click по системе переводит в system details flow;
- graph layer должен оставаться независимым от persistence implementation.

## Services

### SystemService
Отвечает за:
- создание системы;
- обновление системы;
- удаление системы;
- обновление позиции после drag.

### RelationService
Отвечает за:
- создание связи;
- обновление связи;
- удаление связи;
- проверку существования source/target систем.

Services должны быть чистыми и не зависеть от UI.

## Navigation
На Phase 1 доступны:
- `Landscape`
- `System Details`

Пока это shell navigation и selection-driven details flow, без отдельного deep routing.

## Future Views
Будущие представления должны строиться поверх той же domain model:
- grouping by domain;
- filters by type and tags;
- dependency views;
- impact analysis;
- analysis warnings.

## Design Notes
- UI shell intentionally focuses on editing first.
- graph canvas is the primary workspace.
- persistence format already stores enough data for Phase 1 graph editing.
