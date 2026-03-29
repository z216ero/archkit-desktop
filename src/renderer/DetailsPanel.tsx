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
      <div className="eyebrow">РЎРѕР·РґР°РЅРёРµ СЃРІСЏР·Рё</div>
      <h3>Р’С‹Р±РµСЂРёС‚Рµ С†РµР»СЊ РЅР° canvas</h3>
      <div className="kv-list">
        <div>
          <span>РСЃС‚РѕС‡РЅРёРє</span>
          <strong>{draft.sourceSystemName}</strong>
        </div>
      </div>
      <div className="details-actions">
        <button type="button" className="ghost" onClick={cancelConnectionDraft}>
          РћС‚РјРµРЅРёС‚СЊ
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
      <div className="eyebrow">РњРЅРѕР¶РµСЃС‚РІРµРЅРЅС‹Р№ РІС‹Р±РѕСЂ</div>
      <h3>Р’С‹Р±СЂР°РЅРѕ {selectedSystemIds.length} СЃРёСЃС‚РµРј</h3>
      <div className="kv-list">
        <div>
          <span>РЎРёСЃС‚РµРјС‹</span>
          <strong>{selectedSystems.slice(0, 3).map((system) => system.name).join(', ')}</strong>
        </div>
      </div>
      <div className="details-actions">
        <button type="button" className="ghost" onClick={() => selectSystem(selectedSystemIds[0] ?? null)}>
          РћСЃС‚Р°РІРёС‚СЊ С‚РѕР»СЊРєРѕ РїРµСЂРІСѓСЋ
        </button>
        <button type="button" className="ghost" onClick={() => selectSystem(null)}>
          РЎРЅСЏС‚СЊ РІС‹Р±РѕСЂ
        </button>
      </div>
    </section>
  );
}

function EmptyInspector() {
  return (
    <div className="empty-state">
      <strong>РќРёС‡РµРіРѕ РЅРµ РІС‹Р±СЂР°РЅРѕ</strong>
      <span>Р’С‹Р±РµСЂРёС‚Рµ СЃРёСЃС‚РµРјСѓ РёР»Рё СЃРІСЏР·СЊ РЅР° canvas. Р”Р»СЏ РґРµР№СЃС‚РІРёР№ РёСЃРїРѕР»СЊР·СѓР№С‚Рµ РџРљРњ РїРѕ СЌР»РµРјРµРЅС‚Сѓ РёР»Рё РїРѕ РїСѓСЃС‚РѕРјСѓ РјРµСЃС‚Сѓ.</span>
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
            <div className="eyebrow">РЎРёСЃС‚РµРјР°</div>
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
              РЎРѕР·РґР°С‚СЊ СЃРІСЏР·СЊ
            </button>
            <button type="button" className="ghost" onClick={() => openSystemTab(system.id)}>
              РћС‚РєСЂС‹С‚СЊ РїР°СЃРїРѕСЂС‚
            </button>
            <button type="button" className="ghost" onClick={() => openSystemTab(system.id, 'docs')}>
              Р”РѕРєСѓРјРµРЅС‚С‹
            </button>
            <button
              type="button"
              className="danger"
              onClick={() => {
                if (window.confirm(`РЈРґР°Р»РёС‚СЊ СЃРёСЃС‚РµРјСѓ "${system.name}"?`)) {
                  removeSystem(system.id);
                }
              }}
            >
              РЈРґР°Р»РёС‚СЊ СЃРёСЃС‚РµРјСѓ
            </button>
          </div>
        </div>

        <label htmlFor="system-name">РќР°Р·РІР°РЅРёРµ</label>
        <input id="system-name" type="text" value={system.name} onChange={(event) => editSystem(system.id, { name: event.target.value })} />

        <label htmlFor="system-description">РћРїРёСЃР°РЅРёРµ</label>
        <textarea
          id="system-description"
          value={system.description}
          onChange={(event) => editSystem(system.id, { description: event.target.value })}
          rows={4}
        />

        <label htmlFor="system-type">РўРёРї</label>
        <select id="system-type" value={system.type} onChange={(event) => editSystem(system.id, { type: event.target.value as SystemType })}>
          {SYSTEM_TYPES.map((type) => (
            <option key={type} value={type}>
              {systemTypeLabels[type]}
            </option>
          ))}
        </select>

        <label htmlFor="system-tags">РўРµРіРё</label>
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
          placeholder="backend, РїР»Р°С‚РµР¶Рё, legacy"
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
            <div className="eyebrow">РЎРІСЏР·СЊ</div>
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
              РЎРјРµРЅРёС‚СЊ РЅР°РїСЂР°РІР»РµРЅРёРµ
            </button>
            <button
              type="button"
              className="danger"
              onClick={() => {
                if (window.confirm(`РЈРґР°Р»РёС‚СЊ СЃРІСЏР·СЊ "${relation.name}"?`)) {
                  removeRelation(relation.id);
                }
              }}
            >
              РЈРґР°Р»РёС‚СЊ СЃРІСЏР·СЊ
            </button>
          </div>
        </div>

        <label htmlFor="relation-name">РџРѕРґРїРёСЃСЊ</label>
        <input id="relation-name" type="text" value={relation.name} onChange={(event) => editRelation(relation.id, { name: event.target.value })} />

        <label htmlFor="relation-description">РћРїРёСЃР°РЅРёРµ</label>
        <textarea
          id="relation-description"
          value={relation.description}
          onChange={(event) => editRelation(relation.id, { description: event.target.value })}
          rows={3}
        />

        <label htmlFor="relation-type">РўРёРї СЃРІСЏР·Рё</label>
        <select id="relation-type" value={relation.type} onChange={(event) => editRelation(relation.id, { type: event.target.value as RelationType })}>
          {RELATION_TYPES.map((type) => (
            <option key={type} value={type}>
              {relationTypeLabels[type]}
            </option>
          ))}
        </select>

        <label htmlFor="relation-direction">РќР°РїСЂР°РІР»РµРЅРёРµ</label>
        <select
          id="relation-direction"
          value={relation.direction}
          onChange={(event) => editRelation(relation.id, { direction: event.target.value as RelationDirection })}
        >
          {RELATION_DIRECTIONS.map((direction) => (
            <option key={direction} value={direction}>
              {direction === 'bidirectional' ? 'Р”РІСѓРЅР°РїСЂР°РІР»РµРЅРЅРѕРµ' : 'РћС‚ РёСЃС‚РѕС‡РЅРёРєР° Рє С†РµР»Рё'}
            </option>
          ))}
        </select>
      </section>

      <section className="details-block details-block--soft">
        <div className="eyebrow">РЎРІСЏР·Р°РЅРЅС‹Рµ СЃРёСЃС‚РµРјС‹</div>
        <div className="kv-list">
          <div>
            <span>РСЃС‚РѕС‡РЅРёРє</span>
            <strong>{sourceSystemName}</strong>
          </div>
          <div>
            <span>Р¦РµР»СЊ</span>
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
