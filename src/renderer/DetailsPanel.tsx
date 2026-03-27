import { useEffect, useMemo, useState } from 'react';
import { RELATION_DIRECTIONS, RELATION_TYPES, SYSTEM_TYPES } from '../shared/domain';
import { systemTypeLabels, relationTypeLabels } from './graph-utils';
import { useAppStore } from './store';

function SystemDetailsSection() {
  const project = useAppStore((state) => state.currentProject);
  const selectedSystemId = useAppStore((state) => state.selectedSystemId);
  const editSystem = useAppStore((state) => state.editSystem);
  const removeSystem = useAppStore((state) => state.removeSystem);
  const [tagsText, setTagsText] = useState('');

  const selectedSystem = project?.systems.find((system) => system.id === selectedSystemId) ?? null;

  useEffect(() => {
    setTagsText(selectedSystem?.tags.join(', ') ?? '');
  }, [selectedSystem?.id, selectedSystem?.tags]);

  if (!selectedSystem) {
    return null;
  }

  return (
    <>
      <h3>{selectedSystem.name}</h3>
      <div className="details-actions">
        <button
          type="button"
          className="danger"
          onClick={() => {
            if (window.confirm(`Удалить систему "${selectedSystem.name}"?`)) {
              removeSystem(selectedSystem.id);
            }
          }}
        >
          Удалить систему
        </button>
      </div>
      <div className="kv-list">
        <div>
          <span>Идентификатор</span>
          <strong>{selectedSystem.id}</strong>
        </div>
        <div>
          <span>Создана</span>
          <strong>{new Date(selectedSystem.createdAt).toLocaleString()}</strong>
        </div>
        <div>
          <span>Обновлена</span>
          <strong>{new Date(selectedSystem.updatedAt).toLocaleString()}</strong>
        </div>
        <div>
          <span>Позиция</span>
          <strong>
            {Math.round(selectedSystem.position.x)}, {Math.round(selectedSystem.position.y)}
          </strong>
        </div>
      </div>

      <label htmlFor="system-name">Название</label>
      <input
        id="system-name"
        type="text"
        value={selectedSystem.name}
        onChange={(event) => editSystem(selectedSystem.id, { name: event.target.value })}
      />

      <label htmlFor="system-description">Описание</label>
      <textarea
        id="system-description"
        value={selectedSystem.description}
        onChange={(event) => editSystem(selectedSystem.id, { description: event.target.value })}
        rows={5}
      />

      <label htmlFor="system-type">Тип</label>
      <select
        id="system-type"
        value={selectedSystem.type}
        onChange={(event) => editSystem(selectedSystem.id, { type: event.target.value as (typeof SYSTEM_TYPES)[number] })}
      >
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
        value={tagsText}
        onChange={(event) => {
          const value = event.target.value;
          setTagsText(value);
          editSystem(selectedSystem.id, {
            tags: value
              .split(',')
              .map((tag) => tag.trim())
              .filter(Boolean),
          });
        }}
        placeholder="backend, платежи, legacy"
      />
    </>
  );
}

function RelationDetailsSection() {
  const project = useAppStore((state) => state.currentProject);
  const selectedRelationId = useAppStore((state) => state.selectedRelationId);
  const editRelation = useAppStore((state) => state.editRelation);
  const removeRelation = useAppStore((state) => state.removeRelation);

  const selectedRelation = project?.relations.find((relation) => relation.id === selectedRelationId) ?? null;

  const systems = project?.systems ?? [];
  const systemOptions = useMemo(
    () =>
      systems.map((system) => ({
        id: system.id,
        label: system.name,
      })),
    [systems],
  );

  if (!selectedRelation || !project) {
    return null;
  }

  return (
    <>
      <h3>{selectedRelation.name}</h3>
      <div className="details-actions">
        <button
          type="button"
          className="danger"
          onClick={() => {
            if (window.confirm(`Удалить связь "${selectedRelation.name}"?`)) {
              removeRelation(selectedRelation.id);
            }
          }}
        >
          Удалить связь
        </button>
      </div>
      <div className="kv-list">
        <div>
          <span>Идентификатор</span>
          <strong>{selectedRelation.id}</strong>
        </div>
        <div>
          <span>Тип</span>
          <strong>{relationTypeLabels[selectedRelation.type]}</strong>
        </div>
        <div>
          <span>Направление</span>
          <strong>{selectedRelation.direction === 'bidirectional' ? 'Двунаправленное' : 'От источника к цели'}</strong>
        </div>
        <div>
          <span>Источник</span>
          <strong>{selectedRelation.sourceSystemId}</strong>
        </div>
        <div>
          <span>Цель</span>
          <strong>{selectedRelation.targetSystemId}</strong>
        </div>
      </div>

      <label htmlFor="relation-name">Подпись</label>
      <input
        id="relation-name"
        type="text"
        value={selectedRelation.name}
        onChange={(event) => editRelation(selectedRelation.id, { name: event.target.value })}
      />

      <label htmlFor="relation-description">Описание</label>
      <textarea
        id="relation-description"
        value={selectedRelation.description}
        onChange={(event) => editRelation(selectedRelation.id, { description: event.target.value })}
        rows={4}
      />

      <label htmlFor="relation-type">Тип связи</label>
      <select
        id="relation-type"
        value={selectedRelation.type}
        onChange={(event) => editRelation(selectedRelation.id, { type: event.target.value as (typeof RELATION_TYPES)[number] })}
      >
        {RELATION_TYPES.map((type) => (
          <option key={type} value={type}>
            {relationTypeLabels[type]}
          </option>
        ))}
      </select>

      <label htmlFor="relation-direction">Направление</label>
      <select
        id="relation-direction"
        value={selectedRelation.direction}
        onChange={(event) =>
          editRelation(selectedRelation.id, { direction: event.target.value as (typeof RELATION_DIRECTIONS)[number] })
        }
      >
        <option value="forward">От источника к цели</option>
        <option value="bidirectional">Двунаправленное</option>
      </select>

      <label htmlFor="relation-source">Источник</label>
      <select
        id="relation-source"
        value={selectedRelation.sourceSystemId}
        onChange={(event) => editRelation(selectedRelation.id, { sourceSystemId: event.target.value })}
      >
        {systemOptions.map((option) => (
          <option key={option.id} value={option.id}>
            {option.label}
          </option>
        ))}
      </select>

      <label htmlFor="relation-target">Цель</label>
      <select
        id="relation-target"
        value={selectedRelation.targetSystemId}
        onChange={(event) => editRelation(selectedRelation.id, { targetSystemId: event.target.value })}
      >
        {systemOptions.map((option) => (
          <option key={option.id} value={option.id}>
            {option.label}
          </option>
        ))}
      </select>
    </>
  );
}

function ProjectDetailsSection() {
  const project = useAppStore((state) => state.currentProject);

  if (!project) {
    return null;
  }

  return (
    <>
      <h3>Метаданные проекта</h3>
      <div className="kv-list">
        <div>
          <span>Идентификатор</span>
          <strong>{project.id}</strong>
        </div>
        <div>
          <span>Создан</span>
          <strong>{new Date(project.createdAt).toLocaleString()}</strong>
        </div>
        <div>
          <span>Обновлён</span>
          <strong>{new Date(project.updatedAt).toLocaleString()}</strong>
        </div>
        <div>
          <span>Систем</span>
          <strong>{project.systems.length}</strong>
        </div>
        <div>
          <span>Связей</span>
          <strong>{project.relations.length}</strong>
        </div>
      </div>
      <p className="subtle">
        Формат `.archkit` уже хранит позиции систем и готов к добавлению фильтров, доменов и дополнительных представлений.
      </p>
    </>
  );
}

function CreateRelationSection() {
  const project = useAppStore((state) => state.currentProject);
  const selectedSystemId = useAppStore((state) => state.selectedSystemId);
  const createRelation = useAppStore((state) => state.createRelation);
  const systems = project?.systems ?? [];
  const [name, setName] = useState('Новая связь');
  const [description, setDescription] = useState('');
  const [type, setType] = useState<(typeof RELATION_TYPES)[number]>('manual');
  const [direction, setDirection] = useState<(typeof RELATION_DIRECTIONS)[number]>('forward');
  const [sourceSystemId, setSourceSystemId] = useState('');
  const [targetSystemId, setTargetSystemId] = useState('');

  useEffect(() => {
    if (systems.length < 2) {
      return;
    }

    const source = selectedSystemId && systems.some((system) => system.id === selectedSystemId)
      ? selectedSystemId
      : systems[0].id;
    const target = systems.find((system) => system.id !== source)?.id ?? systems[1].id;

    setSourceSystemId(source);
    setTargetSystemId(target);
  }, [project?.systems, selectedSystemId]);

  if (!project) {
    return null;
  }

  return (
    <>
      <h3>Создание связи</h3>
      <label htmlFor="relation-create-source">Источник</label>
      <select
        id="relation-create-source"
        value={sourceSystemId}
        onChange={(event) => setSourceSystemId(event.target.value)}
        disabled={systems.length < 2}
      >
        {systems.map((system) => (
          <option key={system.id} value={system.id}>
            {system.name}
          </option>
        ))}
      </select>

      <label htmlFor="relation-create-target">Цель</label>
      <select
        id="relation-create-target"
        value={targetSystemId}
        onChange={(event) => setTargetSystemId(event.target.value)}
        disabled={systems.length < 2}
      >
        {systems.map((system) => (
          <option key={system.id} value={system.id}>
            {system.name}
          </option>
        ))}
      </select>

      <label htmlFor="relation-create-name">Подпись</label>
      <input id="relation-create-name" type="text" value={name} onChange={(event) => setName(event.target.value)} />

      <label htmlFor="relation-create-type">Тип связи</label>
      <select id="relation-create-type" value={type} onChange={(event) => setType(event.target.value as (typeof RELATION_TYPES)[number])}>
        {RELATION_TYPES.map((relationType) => (
          <option key={relationType} value={relationType}>
            {relationTypeLabels[relationType]}
          </option>
        ))}
      </select>

      <label htmlFor="relation-create-direction">Направление</label>
      <select
        id="relation-create-direction"
        value={direction}
        onChange={(event) => setDirection(event.target.value as (typeof RELATION_DIRECTIONS)[number])}
      >
        <option value="forward">От источника к цели</option>
        <option value="bidirectional">Двунаправленное</option>
      </select>

      <label htmlFor="relation-create-description">Описание</label>
      <textarea
        id="relation-create-description"
        value={description}
        onChange={(event) => setDescription(event.target.value)}
        rows={4}
      />

      <button
        type="button"
        onClick={() => {
          if (!sourceSystemId || !targetSystemId || sourceSystemId === targetSystemId) {
            return;
          }

          createRelation({
            name,
            description,
            type,
            direction,
            sourceSystemId,
            targetSystemId,
          });
          setName('Новая связь');
          setDescription('');
          setType('manual');
          setDirection('forward');
        }}
        disabled={!project || systems.length < 2}
      >
        Создать связь
      </button>
    </>
  );
}

export function DetailsPanel() {
  const project = useAppStore((state) => state.currentProject);
  const selectedSystemId = useAppStore((state) => state.selectedSystemId);
  const selectedRelationId = useAppStore((state) => state.selectedRelationId);
  const updateProjectName = useAppStore((state) => state.updateProjectName);
  const updateProjectDescription = useAppStore((state) => state.updateProjectDescription);
  const createRelation = useAppStore((state) => state.createRelation);

  const selectedSystem = project?.systems.find((system) => system.id === selectedSystemId) ?? null;
  const selectedRelation = project?.relations.find((relation) => relation.id === selectedRelationId) ?? null;

  return (
    <aside className="details-panel">
      <div className="list-header">
        <h2>Детали</h2>
        <span className="subtle">{selectedSystem ? 'Система' : selectedRelation ? 'Связь' : 'Проект'}</span>
      </div>

      <section className="details-block">
        <label htmlFor="project-name">Название проекта</label>
        <input
          id="project-name"
          type="text"
          value={project?.name ?? ''}
          onChange={(event) => updateProjectName(event.target.value)}
          placeholder="Безымянный проект"
        />

        <label htmlFor="project-description">Описание проекта</label>
        <textarea
          id="project-description"
          value={project?.description ?? ''}
          onChange={(event) => updateProjectDescription(event.target.value)}
          placeholder="Опишите карту архитектуры, область применения или ответственность команды."
          rows={6}
        />
      </section>

      <section className="details-block">
        {selectedSystem ? (
          <SystemDetailsSection />
        ) : selectedRelation ? (
          <RelationDetailsSection />
        ) : (
          <ProjectDetailsSection />
        )}
      </section>

      <section className="details-block">
        <CreateRelationSection />
      </section>
    </aside>
  );
}
