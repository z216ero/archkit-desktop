import { useMemo, useState } from 'react';
import { useAppStore } from './store';
import { systemTypeLabels } from './graph-utils';

function formatCount(count: number) {
  return `${count}`;
}

export function Sidebar() {
  const project = useAppStore((state) => state.currentProject);
  const selectedSystemId = useAppStore((state) => state.selectedSystemId);
  const selectSystem = useAppStore((state) => state.selectSystem);
  const setActiveView = useAppStore((state) => state.setActiveView);
  const newProject = useAppStore((state) => state.newProject);
  const openProject = useAppStore((state) => state.openProject);
  const saveProject = useAppStore((state) => state.saveProject);
  const createSystem = useAppStore((state) => state.createSystem);
  const prepareRelationCreation = useAppStore((state) => state.prepareRelationCreation);
  const seedDemoSystem = useAppStore((state) => state.seedDemoSystem);
  const [query, setQuery] = useState('');

  const filteredSystems = useMemo(() => {
    const systems = project?.systems ?? [];
    const normalizedQuery = query.trim().toLowerCase();

    if (!normalizedQuery) {
      return systems;
    }

    return systems.filter((system) => {
      const haystack = [system.name, system.description, system.type, system.tags.join(' ')]
        .join(' ')
        .toLowerCase();

      return haystack.includes(normalizedQuery);
    });
  }, [project?.systems, query]);

  const canCreateRelation = (project?.systems.length ?? 0) >= 2;

  return (
    <aside className="sidebar">
      <div className="brand-block">
        <div>
          <div className="eyebrow">ArchKit Desktop</div>
          <h1>Карта систем</h1>
        </div>
        <p>
          Основной экран для визуального моделирования систем, связей и будущих слоёв анализа.
        </p>
      </div>

      <div className="action-row">
        <button type="button" className="primary" onClick={newProject}>
          Новый проект
        </button>
        <button type="button" onClick={() => void openProject()}>
          Открыть
        </button>
        <button type="button" onClick={() => void saveProject()}>
          Сохранить
        </button>
      </div>

      <div className="action-row action-row-wrap">
        <button type="button" className="primary" onClick={() => createSystem()}>
          Добавить систему
        </button>
        <button type="button" onClick={prepareRelationCreation} disabled={!canCreateRelation}>
          Добавить связь
        </button>
      </div>

      <p className="subtle sidebar-hint">
        Связь создается через форму справа: сначала выбираем источник и цель, затем тип, подпись и описание.
      </p>

      <div className="action-row action-row-wrap">
        <button type="button" className="pill active" onClick={() => setActiveView('landscape')}>
          Карта
        </button>
        <button type="button" className="pill" onClick={() => setActiveView('system-details')}>
          Детали системы
        </button>
        <button type="button" className="ghost" onClick={seedDemoSystem}>
          Вставить демо
        </button>
      </div>

      <div className="summary-card">
        <div className="summary-grid">
          <div>
            <span>Системы</span>
            <strong>{project ? formatCount(project.systems.length) : '0'}</strong>
          </div>
          <div>
            <span>Связи</span>
            <strong>{project ? formatCount(project.relations.length) : '0'}</strong>
          </div>
          <div>
            <span>Заметки</span>
            <strong>{project ? formatCount(project.notes.length) : '0'}</strong>
          </div>
          <div>
            <span>Теги</span>
            <strong>{project ? formatCount(project.tags.length) : '0'}</strong>
          </div>
        </div>
      </div>

      <div className="list-header">
        <h2>Системы</h2>
        <span className="subtle">{project?.systems.length ? 'Поиск и выбор' : 'Пока пусто'}</span>
      </div>

      <label className="sidebar-search">
        <span className="sr-only">Поиск по системам</span>
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Поиск по системам, типам и тегам"
        />
      </label>

      <div className="system-list">
        {filteredSystems.length > 0 ? (
          filteredSystems.map((system) => (
            <button
              key={system.id}
              type="button"
              className={selectedSystemId === system.id ? 'system-item active' : 'system-item'}
              onClick={() => selectSystem(system.id)}
              onDoubleClick={() => {
                selectSystem(system.id);
                setActiveView('system-details');
              }}
            >
              <strong>{system.name}</strong>
              <span>
                {systemTypeLabels[system.type]} · {system.tags.length > 0 ? system.tags.join(', ') : 'без тегов'}
              </span>
            </button>
          ))
        ) : (
          <div className="empty-state compact">
            <strong>Пустой проект</strong>
            <span>Создайте систему или откройте `.archkit`, чтобы увидеть карту.</span>
          </div>
        )}
      </div>
    </aside>
  );
}
