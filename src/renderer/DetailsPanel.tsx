import { RELATION_DIRECTIONS, RELATION_TYPES, SYSTEM_TYPES, type RelationDirection, type RelationType, type SystemType } from '../shared/domain';
import { resolveSystemName } from '../shared/system-service';
import { relationTypeLabels, systemTypeLabels } from './graph-utils';
import { useAppStore } from './store';

function DraftConnectionInspector() {
  const draft = useAppStore((state) => state.connectionDraft);
  const cancelConnectionDraft = useAppStore((state) => state.cancelConnectionDraft);

  if (!draft) {
    return null;
  }

  return (
    <section className="details-block details-block--soft">
      <div className="eyebrow">Создание связи</div>
      <h3>Выберите цель на canvas</h3>
      <div className="kv-list">
        <div>
          <span>Источник</span>
          <strong>{draft.sourceSystemName}</strong>
        </div>
      </div>
      <div className="details-actions">
        <button type="button" className="ghost" onClick={cancelConnectionDraft}>
          Отменить
        </button>
      </div>
    </section>
  );
}

function MultiSelectionInspector() {
  const project = useAppStore((state) => state.currentProject);
  const selectedSystemIds = useAppStore((state) => state.selectedSystemIds);
  const selectSystem = useAppStore((state) => state.selectSystem);

  if (selectedSystemIds.length < 2 || !project) {
    return null;
  }

  const selectedSystems = project.systems.filter((system) => selectedSystemIds.includes(system.id));

  return (
    <section className="details-block details-block--soft">
      <div className="eyebrow">Множественный выбор</div>
      <h3>Выбрано {selectedSystemIds.length} систем</h3>
      <div className="kv-list">
        <div>
          <span>Системы</span>
          <strong>{selectedSystems.slice(0, 3).map((system) => system.name).join(', ')}</strong>
        </div>
      </div>
      <div className="details-actions">
        <button type="button" className="ghost" onClick={() => selectSystem(selectedSystemIds[0] ?? null)}>
          Оставить только первую
        </button>
        <button type="button" className="ghost" onClick={() => selectSystem(null)}>
          Снять выбор
        </button>
      </div>
    </section>
  );
}

function EmptyInspector() {
  return (
    <div className="empty-state">
      <strong>Ничего не выбрано</strong>
      <span>Выберите систему или связь на canvas. Для действий используйте ПКМ по элементу или по пустому месту.</span>
    </div>
  );
}

function SystemInspector() {
  const project = useAppStore((state) => state.currentProject);
  const selectedSystemId = useAppStore((state) => state.selectedSystemId);
  const editSystem = useAppStore((state) => state.editSystem);
  const removeSystem = useAppStore((state) => state.removeSystem);
  const openSystemTab = useAppStore((state) => state.openSystemTab);
  const beginConnectionFromSelection = useAppStore((state) => state.beginConnectionFromSelection);
  const selectSystem = useAppStore((state) => state.selectSystem);

  const system = project?.systems.find((item) => item.id === selectedSystemId) ?? null;

  if (!system) {
    return null;
  }

  return (
    <>
      <section className="details-block">
        <div className="details-header">
          <div>
            <div className="eyebrow">Система</div>
            <h3>{system.name}</h3>
          </div>
          <div className="details-actions details-actions--stacked">
            <button
              type="button"
              className="ghost"
              onClick={() => {
                selectSystem(system.id);
                beginConnectionFromSelection(system.id);
              }}
            >
              Создать связь
            </button>
            <button type="button" className="ghost" onClick={() => openSystemTab(system.id)}>
              Открыть паспорт
            </button>
            <button type="button" className="ghost" onClick={() => openSystemTab(system.id, 'docs')}>
              Документы
            </button>
            <button
              type="button"
              className="danger"
              onClick={() => {
                if (window.confirm(`Удалить систему "${system.name}"?`)) {
                  removeSystem(system.id);
                }
              }}
            >
              Удалить систему
            </button>
          </div>
        </div>

        <label htmlFor="system-name">Название</label>
        <input id="system-name" type="text" value={system.name} onChange={(event) => editSystem(system.id, { name: event.target.value })} />

        <label htmlFor="system-description">Описание</label>
        <textarea
          id="system-description"
          value={system.description}
          onChange={(event) => editSystem(system.id, { description: event.target.value })}
          rows={4}
        />

        <label htmlFor="system-type">Тип</label>
        <select id="system-type" value={system.type} onChange={(event) => editSystem(system.id, { type: event.target.value as SystemType })}>
          {SYSTEM_TYPES.map((type) => (
            <option key={type} value={type}>
              {systemTypeLabels[type]}
            </option>
          ))}
        </select>

        <label htmlFor="system-tags">Теги</label>
        <input
          id="system-tags"
          type="text"
          value={system.tags.join(', ')}
          onChange={(event) =>
            editSystem(system.id, {
              tags: event.target.value
                .split(',')
                .map((tag) => tag.trim())
                .filter(Boolean),
            })
          }
          placeholder="backend, платежи, legacy"
        />
      </section>
    </>
  );
}

function RelationInspector() {
  const project = useAppStore((state) => state.currentProject);
  const selectedRelationId = useAppStore((state) => state.selectedRelationId);
  const editRelation = useAppStore((state) => state.editRelation);
  const removeRelation = useAppStore((state) => state.removeRelation);

  const relation = project?.relations.find((item) => item.id === selectedRelationId) ?? null;
  if (!relation || !project) {
    return null;
  }

  const sourceSystemName = resolveSystemName(project, relation.sourceSystemId) || relation.sourceSystemId;
  const targetSystemName = resolveSystemName(project, relation.targetSystemId) || relation.targetSystemId;

  return (
    <>
      <section className="details-block">
        <div className="details-header">
          <div>
            <div className="eyebrow">Связь</div>
            <h3>{relation.name}</h3>
          </div>
          <div className="details-actions details-actions--stacked">
            <button
              type="button"
              className="ghost"
              onClick={() =>
                editRelation(relation.id, {
                  direction: relation.direction === 'forward' ? 'bidirectional' : 'forward',
                })
              }
            >
              Сменить направление
            </button>
            <button
              type="button"
              className="danger"
              onClick={() => {
                if (window.confirm(`Удалить связь "${relation.name}"?`)) {
                  removeRelation(relation.id);
                }
              }}
            >
              Удалить связь
            </button>
          </div>
        </div>

        <label htmlFor="relation-name">Подпись</label>
        <input id="relation-name" type="text" value={relation.name} onChange={(event) => editRelation(relation.id, { name: event.target.value })} />

        <label htmlFor="relation-description">Описание</label>
        <textarea
          id="relation-description"
          value={relation.description}
          onChange={(event) => editRelation(relation.id, { description: event.target.value })}
          rows={3}
        />

        <label htmlFor="relation-type">Тип связи</label>
        <select id="relation-type" value={relation.type} onChange={(event) => editRelation(relation.id, { type: event.target.value as RelationType })}>
          {RELATION_TYPES.map((type) => (
            <option key={type} value={type}>
              {relationTypeLabels[type]}
            </option>
          ))}
        </select>

        <label htmlFor="relation-direction">Направление</label>
        <select
          id="relation-direction"
          value={relation.direction}
          onChange={(event) => editRelation(relation.id, { direction: event.target.value as RelationDirection })}
        >
          {RELATION_DIRECTIONS.map((direction) => (
            <option key={direction} value={direction}>
              {direction === 'bidirectional' ? 'Двунаправленное' : 'От источника к цели'}
            </option>
          ))}
        </select>
      </section>

      <section className="details-block details-block--soft">
        <div className="eyebrow">Связанные системы</div>
        <div className="kv-list">
          <div>
            <span>Источник</span>
            <strong>{sourceSystemName}</strong>
          </div>
          <div>
            <span>Цель</span>
            <strong>{targetSystemName}</strong>
          </div>
        </div>
      </section>
    </>
  );
}

export function DetailsPanel() {
  const draft = useAppStore((state) => state.connectionDraft);
  const selectedSystemId = useAppStore((state) => state.selectedSystemId);
  const selectedSystemIds = useAppStore((state) => state.selectedSystemIds);
  const selectedRelationId = useAppStore((state) => state.selectedRelationId);
  const hasMultiSelection = selectedSystemIds.length > 1;

  return (
    <aside className="details-panel">
      <div className="list-header">
        <h2>Инспектор</h2>
        <span className="subtle">{draft ? 'Создание связи' : hasMultiSelection ? `Выбрано ${selectedSystemIds.length} систем` : selectedSystemId ? 'Система' : selectedRelationId ? 'Связь' : 'Свойства'}</span>
      </div>
      {draft ? <DraftConnectionInspector /> : null}
      {hasMultiSelection ? <MultiSelectionInspector /> : null}
      {!hasMultiSelection && selectedSystemId ? <SystemInspector /> : null}
      {selectedRelationId ? <RelationInspector /> : null}
      {!draft && !hasMultiSelection && !selectedSystemId && !selectedRelationId ? <EmptyInspector /> : null}
    </aside>
  );
}
