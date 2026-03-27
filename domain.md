# Domain Model

## Phase 0 Scope
На Phase 0 проект хранит только базовый каркас knowledge map:
- Project
- System
- Relation
- Note
- Tag

Сущности должны быть расширяемыми через `metadata` и версионированный формат `.archkit`.

## Project
Корневая сущность хранения.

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
- проект является корнем всего файла;
- данные сохраняются в JSON-контейнере с `formatVersion`;
- пользовательские данные не должны затираться без явного действия;
- модель должна оставаться совместимой с будущими фазами.

## System
Сущность, представляющая одну внутреннюю или внешнюю систему.

Поля:
- `id`
- `name`
- `description`
- `metadata`
- `createdAt`
- `updatedAt`

Правила:
- system — базовый узел архитектурной карты;
- система может быть открыта в system details;
- в будущем к системе будут подключаться docs, API, DB, jobs, configs и integrations.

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
- `kind`

Правила:
- связь всегда ссылается на существующие `System`;
- `kind` используется как простой тип связи на ранних этапах;
- более сложные семантики появятся позже.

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
- note хранит свободный текст и аналитические замечания;
- на раннем этапе заметки не связаны с отдельными сущностями жестко.

## Tag
Метка для группировки и фильтрации сущностей.

Поля:
- `id`
- `name`
- `description`
- `metadata`
- `createdAt`
- `updatedAt`
- `color` (optional)

Правила:
- теги остаются легковесными;
- связь тега с сущностями на Phase 0 может храниться через `metadata` или позже через явные references.

## File Format
Формат проекта: `.archkit`

JSON-структура Phase 0:
```json
{
  "formatVersion": 1,
  "project": { "...": "..." }
}
```

Правила:
- `formatVersion` обязателен;
- формат должен быть диагностируемым вручную;
- будущие версии должны учитывать backward-compatible migration path, если это разумно.

## Future Expansion
На следующих фазах модель расширится сущностями:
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

Эти сущности не должны появляться в Phase 0 UI и не должны усложнять базовый формат раньше необходимости.

