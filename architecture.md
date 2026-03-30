# Architecture

## Current Direction
Phase 4 - MCP-compatible Command Layer.

The product is now centered on four flows:
- manual modeling in the UI;
- analyst workspace for project notes and business processes;
- external AI analysis of repositories through GitHub MCP and Context7 MCP;
- controlled mutation of the desktop project through typed commands and an internal MCP-like adapter.

The landscape editor is now canvas-first:
- the canvas is the primary interaction surface;
- the right panel is a state-driven inspector;
- there is a single persistent interaction mode;
- actions are exposed through mouse interaction and context menus;
- relation creation is driven from canvas interaction instead of a permanent form.

## Layering

### Main Process
Responsibilities:
- window lifecycle;
- IPC handlers for file dialogs and persistence;
- safe filesystem access;
- project repository loading and saving.

Main process does not own UI state and does not talk to React directly.

### Preload
Responsibilities:
- expose a narrow `window.archkit` bridge;
- keep renderer isolated from direct `fs` access;
- provide project/load/save and dialog APIs only.

### Shared Application Layer
Responsibilities:
- domain entities and Zod schemas;
- project factory and repository logic;
- system/relation services;
- application command definitions and dispatcher;
- MCP adapter registry and executor;
- reusable tree/navigation helpers.

This layer must stay renderer-agnostic and Electron-agnostic where possible.

The tree/navigation helper now exposes a system-centric project tree view model:
- the domain project remains flat and `systemId`-based;
- the renderer composes a hierarchical tree for browsing and search;
- top-level groups are `Системы`, `Процессы`, and `Общие заметки`;
- each system lazily exposes `Обзор`, `Бэкенд`, `API`, `Базы данных`, `Процедуры`, `Интеграции`, `Джобы`, `Конфиги`, `Документы`, and `Заметки`.

### Renderer
Responsibilities:
- shell layout;
- sidebar tree explorer;
- landscape canvas;
- canvas interaction and context menus;
- selection-aware inspector panel;
- system details tabs;
- local UI session state;
- command dispatch for user actions.

Renderer never mutates persisted domain state directly when a command path exists.

## Execution Flow

Two equivalent entry points feed the same dispatcher:

- UI action -> application command -> dispatcher / service layer -> state patch -> persistence;
- MCP adapter tool -> application command or query -> dispatcher / service layer -> structured result.

This keeps UI and automation behavior aligned.

## Command Model

Commands are typed and validated with Zod before execution.

Current command groups:
- project commands;
- system CRUD commands;
- relation CRUD commands;
- navigation commands;
- project note and business process commands;
- system passport commands for docs, configs, jobs, integrations, databases, procedures, and API endpoints.

Commands return a normalized `CommandResult` that can carry state patches and entity refs.

## Query Model

Read-only operations are separated from mutations in the MCP adapter.

Supported read queries include:
- project summary;
- project workspace summary;
- project notes;
- business processes;
- list systems;
- get system by id;
- get system by name;
- list relations;
- list open tabs;
- get system details.

## MCP Adapter Layer

The internal adapter is a future-facing surface for automation:
- tool registry holds tool name, description, schema, mapped command, and read-only flag;
- executor validates inputs and routes to either the dispatcher or query handlers;
- results are structured and safe to hand back to an external agent.

This is not a transport server yet. The next step can be wrapped as:
- IPC-exposed command surface;
- local automation bridge;
- future MCP tool server wrapper.

## Navigation Architecture

Navigation is IDE-like:
- left sidebar tree is the main explorer;
- top tabs hold landscape and system views;
- a dedicated project analysis tab holds analyst workspace content;
- system details tabs live inside a system tab;
- selection, active tab, and open tabs stay synchronized through the renderer session state.

Within the landscape editor:
- selection is the default interaction state;
- panning is handled directly on the canvas with the mouse;
- multi-selection is handled in renderer interaction state with `Control` as the additive key;
- the inspector reacts to the current selection or draft relation state;
- context menus expose system, relation, and empty-canvas actions;
- the canvas keeps transient layout state for node positions so selection and menus do not reset movement;
- future diagram item types can be introduced without turning the inspector back into a long CRUD form.
- analyst-only process diagrams are rendered in a dedicated project workspace with text blocks, links, and project notes.

The sidebar tree explorer is now system-centric:
- project content is grouped by system first, not by entity kind;
- each system node expands into overview and internal sections;
- section nodes load their children lazily in the renderer;
- top-level process and global note groups remain outside systems.

The project file does not store UI navigation state.

## Persistence

Project storage is a versioned `.archkit` JSON format.

Rules:
- schema versioning stays backward-compatible where practical;
- manual diagnostics should remain possible by reading the file;
- UI state and domain state remain separate.

## Non-Goals For This Phase

- external MCP transport;
- network API;
- websocket or HTTP automation;
- local repository ingestion flow;
- mass auto-generated changesets;
- heavy dependency analysis engine.
