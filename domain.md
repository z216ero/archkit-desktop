# Domain Model

## Current Scope
Phase 4 focuses on architectural modeling and system passports. Repository-analysis review entities are no longer part of the active product direction.

## Boundaries

- Tabs, active tab, and other navigation state belong to renderer UI state only.
- `.archkit` stores domain data, not UI state.
- Automation and future MCP tooling must go through commands and shared services, not direct Zustand mutation.
- Canvas tools, draft connections, hovered state, and inspector mode belong to the renderer interaction model.
- Future analytical diagram items such as notes, groups, and process steps are reserved as UI/editor extensions first, not as hard requirements in the current project schema.

## Core Entities

### Project
Root aggregate for the `.archkit` file.

Fields:
- `id`
- `name`
- `description`
- `metadata`
- `createdAt`
- `updatedAt`
- `systems`
- `relations`
- `notes`
- `tags`

### System
Aggregate root for a system passport.

Fields:
- `id`
- `name`
- `description`
- `metadata`
- `createdAt`
- `updatedAt`
- `type`
- `tags`
- `position`
- `owners`
- `environments`
- `repository`
- `runtime`
- `deployment`
- `criticality`
- `status`
- `lastUpdatedAt`
- `docs`
- `backendInfo`
- `apiEndpoints`
- `databases`
- `procedures`
- `jobs`
- `configs`
- `integrations`
- `notes`

### Relation
Landscape relation between two systems.

Fields:
- `id`
- `name`
- `description`
- `metadata`
- `createdAt`
- `updatedAt`
- `sourceSystemId`
- `targetSystemId`
- `sourceHandleId` optional canvas anchor used for the relation start point
- `targetHandleId` optional canvas anchor used for the relation end point
- `type`
- `direction`
- `kind`

Relation creation defaults in the canvas-first editor:
- source and target are chosen visually on the canvas;
- the canvas stores relation anchor sides when they are available;
- a new relation defaults to `name = "Новая связь"`;
- `type = manual`;
- `direction = forward`;
- `description = ""`.

### Note
Generic note attached to a project or system.

Fields:
- `id`
- `name`
- `description`
- `metadata`
- `createdAt`
- `updatedAt`
- `tags`

### Tag
Reusable label entity.

Fields:
- `id`
- `name`
- `description`
- `metadata`
- `createdAt`
- `updatedAt`
- `color`

## System Passport Sub-Entities

### SystemDoc
- `id`
- `createdAt`
- `updatedAt`
- `title`
- `content`

### BackendInfo
- `solutionPath`
- `projectPaths`
- `techStack`
- `entryPoints`
- `backgroundServices`
- `comments`

### ApiEndpoint
- `id`
- `createdAt`
- `updatedAt`
- `name`
- `method`
- `route`
- `description`
- `requestSummary`
- `responseSummary`
- `authRequired`
- `tags`

### DatabaseInfo
- `id`
- `createdAt`
- `updatedAt`
- `name`
- `engine`
- `description`
- `hostOrServer`
- `databaseName`
- `schemas`
- `connectionConfigId`
- `connectionConfigKey`
- `purpose`
- `environment`
- `owner`
- `backupNotes`
- `accessNotes`
- `notes`

### StoredProcedureInfo
- `id`
- `createdAt`
- `updatedAt`
- `name`
- `linkedDatabaseId`
- `linkedDatabaseName`
- `description`
- `parametersSummary`
- `resultSummary`
- `usageType`
- `calledBy`
- `riskLevel`
- `notes`

### JobInfo
- `id`
- `createdAt`
- `updatedAt`
- `name`
- `type`
- `schedule`
- `description`
- `criticality`
- `status`
- `runsOn`
- `triggerType`
- `relatedSystems`
- `relatedDatabases`
- `relatedProcedures`
- `relatedConfigs`
- `failureImpact`
- `recoveryNotes`
- `loggingNotes`
- `owner`
- `notes`

### ConfigEntry
- `id`
- `createdAt`
- `updatedAt`
- `key`
- `description`
- `environment`
- `required`
- `secret`
- `sampleValue`
- `source`
- `category`
- `usedBy`
- `formatHint`
- `defaultValueExample`
- `notes`

### IntegrationInfo
- `id`
- `createdAt`
- `updatedAt`
- `name`
- `targetSystemId`
- `targetDisplayName`
- `protocol`
- `direction`
- `endpointOrPath`
- `operationName`
- `description`
- `payloadSummary`
- `authType`
- `relatedConfigs`
- `relatedApis`
- `failureImpact`
- `retryBehavior`
- `timeoutNotes`
- `criticality`
- `notes`

## File Format

`.archkit` remains a versioned JSON document with `formatVersion`.

Rules:
- the file should remain human-readable;
- version upgrades should be backward-compatible where practical;
- manual diagnostics must remain possible;
- UI-specific navigation state must not be persisted in the file.
