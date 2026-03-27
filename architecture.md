# Architecture

## Phase 0 Scope
На Phase 0 архитектура должна дать:
- Electron shell;
- React renderer;
- безопасный preload bridge;
- shared domain/model layer;
- persistence abstraction для `.archkit`;
- базовое state management через Zustand;
- задел под scanner и AI modules.

## Layers

### Main Process
Ответственен за:
- создание окна;
- регистрацию IPC handlers;
- доступ к файловой системе;
- открытие/сохранение файлов через native dialogs;
- исполнение persistence repository.

Main process не должен содержать UI state и React-логику.

### Preload
Ответственен за:
- безопасный bridge между renderer и main;
- экспозицию ограниченного API в `window.archkit`;
- изоляцию renderer от прямого доступа к `fs`.

Preload не должен содержать бизнес-логику домена.

### Renderer
Ответственен за:
- layout shell;
- взаимодействие пользователя;
- состояние UI;
- вызов bridge API для загрузки/сохранения проекта.

Renderer не должен читать/писать файлы напрямую.

### Shared
Содержит:
- доменные типы;
- Zod-схемы;
- factory helpers;
- pure project editing services;
- интерфейсы будущих scanner/AI modules;
- bridge types.

Shared не должен смешивать UI и Electron-specific детали.

## Persistence
Формат проекта:
- `.archkit`
- JSON-based
- versioned by `formatVersion`

Persistence слой:
- валидирует данные через Zod;
- загружает проект из файла;
- сериализует проект обратно в файл;
- возвращает понятные ошибки для invalid file scenario.

`ProjectRepository` является абстракцией, чтобы:
- не связывать storage с UI;
- дать future scanner/AI/tooling возможность работать через тот же слой;
- сохранить возможность миграций формата.

## State Management
Используется Zustand.

Состояние приложения разделяется на:
- `currentProject`
- `selectedSystemId`
- `selectedRelationId`
- `activeView`
- UI flags для панелей
- status/error indicators

Изменения доменной модели должны идти через shared services, а не через прямое редактирование в компонентах.

## Navigation
На Phase 0 доступны:
- `Landscape`
- `System Details`

Пока это переключение состояния и shell поведения. Полная graph navigation появится позже.

## Future Scanner Module
Будущий модуль должен быть вынесен в отдельный интерфейс `ProjectScanner`.

Требования:
- не изменять проект silently;
- собирать кандидатов;
- сохранять source/confidence;
- отдавать результат на review.

## Future AI / MCP Module
Будущий модуль должен быть представлен через `AnalysisProvider`.

Требования:
- изолировать AI-интеграции от UI;
- поддерживать external control / agent-driven workflow;
- возвращать reviewable suggestions, а не писать в проект автоматически.

## Design Notes
- UI shell intentionally light.
- The canvas is a placeholder for Phase 1+ graph work.
- The architecture should stay stable while feature layers expand.

