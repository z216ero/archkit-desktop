# Domain Model

## Current Phase
Phase 1 - Systems Landscape.

На этом этапе основной доменной фокус:
- Project
- System
- Relation
- Note
- Tag

Модель должна оставаться расширяемой, но не перегружаться сущностями будущих фаз раньше времени.

## Project
Корневая сущность хранилища проекта.

Поля:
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

Правила:
- проект является корнем `.archkit` файла;
- формат хранится как versioned JSON container;
- ручные данные пользователя не должны затираться без явного действия;
- проект должен оставаться совместимым с будущими фазами через `formatVersion`.

## System
Сущность, представляющая внутреннюю или внешнюю систему.

Поля:
- `id`
- `name`
- `description`
- `metadata`
- `createdAt`
- `updatedAt`
- `type`
- `tags`
- `position`

`type`:
- `backend`
- `frontend`
- `database`
- `external`
- `job`
- `file-storage`

`position`:
- `x`
- `y`

Правила:
- system является базовым узлом graph view;
- позиции узлов сохраняются в проекте;
- `tags` используются для быстрого редактирования и будущих фильтров;
- double click по системе переводит в системный detail flow;
- визуальный тип системы должен отражаться в карте.

## Relation
Связь между двумя системами.

Поля:
- `id`
- `name`
- `description`
- `metadata`
- `createdAt`
- `updatedAt`
- `sourceSystemId`
- `targetSystemId`
- `type`
- `direction`
- `kind` (legacy alias)

`type`:
- `http`
- `db`
- `file`
- `queue`
- `config`
- `stored-proc`
- `manual`

`direction`:
- `forward`
- `bidirectional`

Правила:
- связь всегда ссылается на существующие `System`;
- graph view отображает направленные edges;
- `type` используется как пользовательский классификатор;
- `direction` задает семантику стрелки;
- `kind` оставлен как backward-compatible alias для старых файлов.

## Note
Заметка или текстовое пояснение к проекту.

Поля:
- `id`
- `name`
- `description`
- `metadata`
- `createdAt`
- `updatedAt`

Правила:
- note хранит свободный текст;
- на текущем этапе не обязана быть жестко связана с другими сущностями.

## Tag
Легковесная метка для группировки и фильтрации.

Поля:
- `id`
- `name`
- `description`
- `metadata`
- `createdAt`
- `updatedAt`
- `color` optional

Правила:
- теги остаются простыми и переиспользуемыми;
- система может хранить список строковых тегов для быстрого редактирования;
- отдельные сценарии управления каталогом тегов можно расширять позже.

## File Format
Формат проекта: `.archkit`

Текущая JSON-структура:
```json
{
  "formatVersion": 2,
  "project": {
    "...": "..."
  }
}
```

Правила:
- `formatVersion` обязателен;
- новые файлы сохраняются как `formatVersion: 2`;
- загрузка старых файлов `formatVersion: 1` поддерживается через defaults;
- формат должен оставаться вручную диагностируемым;
- backward-compatible migration path должен использоваться там, где это разумно.

## Future Expansion
Следующие сущности остаются зарезервированными для поздних фаз:
- `ApiEndpoint`
- `Database`
- `StoredProcedure`
- `Job`
- `ConfigEntry`
- `ExternalDependency`
- `FileLocation`
- `Owner`
- `Risk`
- `EnvironmentInfo`

Эти сущности не должны усложнять Phase 1 domain model без необходимости.
