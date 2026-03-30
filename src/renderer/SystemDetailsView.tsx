import { useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  CONFIG_CATEGORIES,
  HTTP_METHODS,
  INTEGRATION_DIRECTIONS,
  INTEGRATION_PROTOCOLS,
  JOB_TRIGGER_TYPES,
  JOB_TYPES,
  PROCEDURE_USAGE_TYPES,
  SYSTEM_CRITICALITIES,
  SYSTEM_STATUSES,
  SYSTEM_TYPES,
  type ApiEndpoint,
  type ConfigEntry,
  type DatabaseInfo,
  type IntegrationInfo,
  type JobInfo,
  type Note,
  type StoredProcedureInfo,
  type System,
  type SystemDoc,
} from '../shared/domain';
import { getSystemDetailsTabIconName } from '../shared/icon-ids';
import {
  resolveApiName,
  resolveConfigKey,
  resolveDatabaseName,
  resolveProcedureName,
  resolveSystemName,
} from '../shared/system-service';
import { relationTypeLabels, systemTypeLabels } from './graph-utils';
import { Icon } from './icons';
import { useAppStore, type SystemDetailsTab } from './store';

const TAB_ITEMS: Array<{ id: SystemDetailsTab; label: string }> = [
  { id: 'overview', label: 'Обзор' },
  { id: 'docs', label: 'Документы' },
  { id: 'backend', label: 'Бэкенд' },
  { id: 'api', label: 'API' },
  { id: 'database', label: 'Базы данных' },
  { id: 'procedures', label: 'Процедуры' },
  { id: 'jobs', label: 'Джобы' },
  { id: 'configs', label: 'Конфиги' },
  { id: 'integrations', label: 'Интеграции' },
  { id: 'notes', label: 'Заметки' },
];

const criticalityLabels: Record<System['criticality'], string> = {
  low: 'Низкая',
  medium: 'Средняя',
  high: 'Высокая',
  critical: 'Критическая',
};

const statusLabels: Record<System['status'], string> = {
  draft: 'Черновик',
  active: 'Активна',
  maintenance: 'Поддержка',
  deprecated: 'Устаревает',
};

const procedureUsageLabels: Record<StoredProcedureInfo['usageType'], string> = {
  read: 'Чтение',
  write: 'Запись',
  mixed: 'Смешанный',
  unknown: 'Неизвестно',
};

const jobTypeLabels: Record<JobInfo['type'], string> = {
  'sql-agent': 'SQL Agent',
  'windows-task': 'Windows Task',
  hangfire: 'Hangfire',
  quartz: 'Quartz',
  service: 'Service',
  cron: 'Cron',
  custom: 'Custom',
};

const jobTriggerLabels: Record<JobInfo['triggerType'], string> = {
  scheduled: 'По расписанию',
  manual: 'Ручной',
  'event-based': 'По событию',
  startup: 'При старте',
  unknown: 'Неизвестно',
};

const configCategoryLabels: Record<ConfigEntry['category'], string> = {
  database: 'База данных',
  api: 'API',
  auth: 'Авторизация',
  'file-path': 'Путь к файлам',
  scheduler: 'Планировщик',
  'feature-flag': 'Feature flag',
  messaging: 'Messaging',
  other: 'Другое',
};

const integrationProtocolLabels: Record<IntegrationInfo['protocol'], string> = {
  http: 'HTTP',
  https: 'HTTPS',
  db: 'БД',
  file: 'Файл',
  ftp: 'FTP',
  sftp: 'SFTP',
  queue: 'Очередь',
  email: 'Email',
  manual: 'Ручной обмен',
  other: 'Другое',
};

const integrationDirectionLabels: Record<IntegrationInfo['direction'], string> = {
  inbound: 'Входящая',
  outbound: 'Исходящая',
  bidirectional: 'Двунаправленная',
};

type Option = {
  value: string;
  label: string;
};

function parseList(value: string) {
  return value
    .split(/\r?\n|,/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function formatList(items: string[]) {
  return items.join('\n');
}

function joinSummary(parts: Array<string | undefined | null>) {
  return parts.filter(Boolean).join(' · ');
}

function formatInputDate(value: string) {
  if (!value) {
    return '';
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return '';
  }

  const localTime = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return localTime.toISOString().slice(0, 16);
}

function parseInputDate(value: string) {
  if (!value) {
    return '';
  }

  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? '' : parsed.toISOString();
}

function StatCard(props: { label: string; value: string | number }) {
  return (
    <div className="system-details-stat">
      <span>{props.label}</span>
      <strong>{props.value}</strong>
    </div>
  );
}

function SummaryBadges(props: { items: string[] }) {
  if (props.items.length === 0) {
    return null;
  }

  return (
    <div className="summary-badges">
      {props.items.map((item) => (
        <span key={item} className="summary-badge">
          {item}
        </span>
      ))}
    </div>
  );
}

function TextListEditor(props: {
  label: string;
  value: string[];
  placeholder?: string;
  hint?: string;
  onChange: (items: string[]) => void;
}) {
  return (
    <label className="field-block">
      <span>{props.label}</span>
      <textarea
        rows={4}
        value={formatList(props.value)}
        placeholder={props.placeholder}
        onChange={(event) => props.onChange(parseList(event.target.value))}
      />
      {props.hint ? <small className="field-hint">{props.hint}</small> : null}
    </label>
  );
}

function ReferenceSelect(props: {
  label: string;
  value: string;
  options: Option[];
  placeholder: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="field-block">
      <span>{props.label}</span>
      <select value={props.value} onChange={(event) => props.onChange(event.target.value)}>
        <option value="">{props.placeholder}</option>
        {props.options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function ReferenceChecklist(props: {
  label: string;
  options: Option[];
  selectedIds: string[];
  emptyHint: string;
  onChange: (ids: string[]) => void;
}) {
  const selected = new Set(props.selectedIds);

  return (
    <div className="field-block field-block--full">
      <span>{props.label}</span>
      {props.options.length > 0 ? (
        <div className="reference-checklist">
          {props.options.map((option) => (
            <label key={option.value} className="reference-checklist__item">
              <input
                type="checkbox"
                checked={selected.has(option.value)}
                onChange={(event) => {
                  const next = event.target.checked
                    ? [...props.selectedIds, option.value]
                    : props.selectedIds.filter((id) => id !== option.value);
                  props.onChange(next);
                }}
              />
              <span>{option.label}</span>
            </label>
          ))}
        </div>
      ) : (
        <div className="empty-state compact">
          <span>{props.emptyHint}</span>
        </div>
      )}
    </div>
  );
}

function useSelectedItemId<T extends { id: string }>(items: T[], systemId: string, tab: SystemDetailsTab) {
  const focusedId = useAppStore((state) => state.systemEntityFocus[systemId]?.[tab] ?? null);
  const consumeSystemEntityFocus = useAppStore((state) => state.consumeSystemEntityFocus);
  const [selectedId, setSelectedId] = useState<string | null>(items[0]?.id ?? null);

  useEffect(() => {
    if (items.length === 0) {
      setSelectedId(null);
      if (focusedId) {
        consumeSystemEntityFocus(systemId, tab);
      }
      return;
    }

    if (focusedId && items.some((item) => item.id === focusedId)) {
      if (selectedId !== focusedId) {
        setSelectedId(focusedId);
      }
      consumeSystemEntityFocus(systemId, tab);
      return;
    }

    if (!selectedId || !items.some((item) => item.id === selectedId)) {
      setSelectedId(items[0].id);
    }
  }, [consumeSystemEntityFocus, focusedId, items, selectedId, systemId, tab]);

  return [selectedId, setSelectedId] as const;
}

function CollectionEditor<T extends { id: string }>(props: {
  title: string;
  description: string;
  items: T[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onCreate: () => void;
  onDelete: (id: string) => void;
  getLabel: (item: T) => string;
  getMeta?: (item: T) => string;
  getBadges?: (item: T) => string[];
  emptyTitle: string;
  emptyHint: string;
  children: ReactNode;
}) {
  const selectedItem = props.items.find((item) => item.id === props.selectedId) ?? null;

  return (
    <div className="system-editor-layout">
      <section className="system-editor-card">
        <div className="system-editor-card__header">
          <div>
            <div className="eyebrow">Список</div>
            <h3>{props.title}</h3>
            <p className="subtle">{props.description}</p>
          </div>
          <button type="button" className="primary" onClick={props.onCreate}>
            Добавить
          </button>
        </div>

        <div className="entity-list">
          {props.items.length > 0 ? (
            props.items.map((item) => (
              <button
                key={item.id}
                type="button"
                className={props.selectedId === item.id ? 'entity-list-item active' : 'entity-list-item'}
                onClick={() => props.onSelect(item.id)}
              >
                <strong>{props.getLabel(item)}</strong>
                {props.getMeta ? <span>{props.getMeta(item)}</span> : null}
                {props.getBadges ? <SummaryBadges items={props.getBadges(item)} /> : null}
              </button>
            ))
          ) : (
            <div className="empty-state">
              <strong>{props.emptyTitle}</strong>
              <span>{props.emptyHint}</span>
            </div>
          )}
        </div>
      </section>

      <section className="system-editor-card">
        {selectedItem ? (
          <>
            <div className="system-editor-card__header">
              <div>
                <div className="eyebrow">Редактор</div>
                <h3>{props.getLabel(selectedItem)}</h3>
                {props.getBadges ? <SummaryBadges items={props.getBadges(selectedItem)} /> : null}
              </div>
              <button type="button" className="danger" onClick={() => props.onDelete(selectedItem.id)}>
                Удалить
              </button>
            </div>
            <div className="field-grid">{props.children}</div>
          </>
        ) : (
          <div className="empty-state">
            <strong>Нечего редактировать</strong>
            <span>Выберите элемент слева или создайте новый.</span>
          </div>
        )}
      </section>
    </div>
  );
}

function OverviewTab({ system }: { system: System }) {
  const editSystem = useAppStore((state) => state.editSystem);

  return (
    <div className="field-grid">
      <label className="field-block">
        <span>Название</span>
        <input type="text" value={system.name} onChange={(event) => editSystem(system.id, { name: event.target.value })} />
      </label>

      <label className="field-block">
        <span>Тип</span>
        <select value={system.type} onChange={(event) => editSystem(system.id, { type: event.target.value as System['type'] })}>
          {SYSTEM_TYPES.map((type) => (
            <option key={type} value={type}>
              {systemTypeLabels[type]}
            </option>
          ))}
        </select>
      </label>

      <label className="field-block field-block--full">
        <span>Описание</span>
        <textarea rows={5} value={system.description} onChange={(event) => editSystem(system.id, { description: event.target.value })} />
      </label>

      <TextListEditor label="Теги" value={system.tags} placeholder={'backend\nплатежи\nlegacy'} onChange={(items) => editSystem(system.id, { tags: items })} />
      <TextListEditor label="Владельцы" value={system.owners} placeholder={'Команда платформы\nИван Иванов'} onChange={(items) => editSystem(system.id, { owners: items })} />
      <TextListEditor label="Окружения" value={system.environments} placeholder={'dev\ntest\nprod'} onChange={(items) => editSystem(system.id, { environments: items })} />

      <label className="field-block">
        <span>URL или путь репозитория</span>
        <input type="text" value={system.repository.url} onChange={(event) => editSystem(system.id, { repository: { url: event.target.value } })} />
      </label>
      <label className="field-block">
        <span>Ветка</span>
        <input type="text" value={system.repository.branch} onChange={(event) => editSystem(system.id, { repository: { branch: event.target.value } })} />
      </label>

      <label className="field-block">
        <span>Платформа</span>
        <input type="text" value={system.runtime.platform} onChange={(event) => editSystem(system.id, { runtime: { platform: event.target.value } })} />
      </label>
      <label className="field-block">
        <span>Фреймворк</span>
        <input type="text" value={system.runtime.framework} onChange={(event) => editSystem(system.id, { runtime: { framework: event.target.value } })} />
      </label>
      <label className="field-block">
        <span>Хостинг</span>
        <input type="text" value={system.runtime.hosting} onChange={(event) => editSystem(system.id, { runtime: { hosting: event.target.value } })} />
      </label>

      <label className="field-block">
        <span>Сервер</span>
        <input type="text" value={system.deployment.server} onChange={(event) => editSystem(system.id, { deployment: { server: event.target.value } })} />
      </label>
      <label className="field-block">
        <span>Путь</span>
        <input type="text" value={system.deployment.path} onChange={(event) => editSystem(system.id, { deployment: { path: event.target.value } })} />
      </label>
      <label className="field-block">
        <span>Сайт</span>
        <input type="text" value={system.deployment.site} onChange={(event) => editSystem(system.id, { deployment: { site: event.target.value } })} />
      </label>
      <label className="field-block">
        <span>AppPool</span>
        <input type="text" value={system.deployment.appPool} onChange={(event) => editSystem(system.id, { deployment: { appPool: event.target.value } })} />
      </label>

      <label className="field-block">
        <span>Критичность</span>
        <select value={system.criticality} onChange={(event) => editSystem(system.id, { criticality: event.target.value as System['criticality'] })}>
          {SYSTEM_CRITICALITIES.map((item) => (
            <option key={item} value={item}>
              {criticalityLabels[item]}
            </option>
          ))}
        </select>
      </label>
      <label className="field-block">
        <span>Статус</span>
        <select value={system.status} onChange={(event) => editSystem(system.id, { status: event.target.value as System['status'] })}>
          {SYSTEM_STATUSES.map((item) => (
            <option key={item} value={item}>
              {statusLabels[item]}
            </option>
          ))}
        </select>
      </label>
      <label className="field-block">
        <span>Последнее обновление</span>
        <input type="datetime-local" value={formatInputDate(system.lastUpdatedAt)} onChange={(event) => editSystem(system.id, { lastUpdatedAt: parseInputDate(event.target.value) })} />
      </label>
    </div>
  );
}

function DocsTab({ system }: { system: System }) {
  const createSystemDoc = useAppStore((state) => state.createSystemDoc);
  const editSystemDoc = useAppStore((state) => state.editSystemDoc);
  const removeSystemDoc = useAppStore((state) => state.removeSystemDoc);
  const [selectedId, setSelectedId] = useSelectedItemId(system.docs, system.id, 'docs');
  const selectedDoc = system.docs.find((item) => item.id === selectedId) ?? null;

  return (
    <CollectionEditor<SystemDoc>
      title="Документы"
      description="Markdown-документы, которые хранятся прямо внутри проекта."
      items={system.docs}
      selectedId={selectedId}
      onSelect={setSelectedId}
      onCreate={() => {
        void createSystemDoc(system.id).then((id) => {
          if (id) {
            setSelectedId(id);
          }
        });
      }}
      onDelete={(id) => {
        if (window.confirm('Удалить документ?')) {
          removeSystemDoc(system.id, id);
        }
      }}
      getLabel={(item) => item.title}
      getMeta={(item) => new Date(item.updatedAt).toLocaleString()}
      emptyTitle="Документов пока нет"
      emptyHint="Добавьте README, runbook или локальную аналитическую заметку."
    >
      {selectedDoc ? (
        <>
          <label className="field-block">
            <span>Заголовок</span>
            <input type="text" value={selectedDoc.title} onChange={(event) => editSystemDoc(system.id, selectedDoc.id, { title: event.target.value })} />
          </label>
          <label className="field-block field-block--full">
            <span>Markdown-содержимое</span>
            <textarea rows={18} value={selectedDoc.content} onChange={(event) => editSystemDoc(system.id, selectedDoc.id, { content: event.target.value })} />
          </label>
        </>
      ) : null}
    </CollectionEditor>
  );
}

function BackendTab({ system }: { system: System }) {
  const updateSystemBackendInfo = useAppStore((state) => state.updateSystemBackendInfo);
  const info = system.backendInfo;

  return (
    <div className="system-editor-card">
      <div className="system-editor-card__header">
        <div>
          <div className="eyebrow">Backend</div>
          <h3>Структурированное описание backend-части</h3>
        </div>
      </div>
      <div className="field-grid">
        <label className="field-block field-block--full">
          <span>Путь к solution</span>
          <input type="text" value={info.solutionPath} onChange={(event) => updateSystemBackendInfo(system.id, { solutionPath: event.target.value })} />
        </label>
        <TextListEditor label="Project paths" value={info.projectPaths} placeholder={'src/Payments.Api\nsrc/Payments.Worker'} onChange={(items) => updateSystemBackendInfo(system.id, { projectPaths: items })} />
        <TextListEditor label="Tech stack" value={info.techStack} placeholder={'.NET 8\nASP.NET Core\nSQL Server'} onChange={(items) => updateSystemBackendInfo(system.id, { techStack: items })} />
        <TextListEditor label="Entry points" value={info.entryPoints} placeholder={'Program.cs\nPaymentsController'} onChange={(items) => updateSystemBackendInfo(system.id, { entryPoints: items })} />
        <TextListEditor label="Background services" value={info.backgroundServices} placeholder={'Outbox processor\nCache warmer'} onChange={(items) => updateSystemBackendInfo(system.id, { backgroundServices: items })} />
        <label className="field-block field-block--full">
          <span>Комментарии</span>
          <textarea rows={8} value={info.comments} onChange={(event) => updateSystemBackendInfo(system.id, { comments: event.target.value })} />
        </label>
      </div>
    </div>
  );
}

function ApiTab({ system }: { system: System }) {
  const createApiEndpoint = useAppStore((state) => state.createApiEndpoint);
  const editApiEndpoint = useAppStore((state) => state.editApiEndpoint);
  const removeApiEndpoint = useAppStore((state) => state.removeApiEndpoint);
  const [selectedId, setSelectedId] = useSelectedItemId(system.apiEndpoints, system.id, 'api');
  const selectedItem = system.apiEndpoints.find((item) => item.id === selectedId) ?? null;

  return (
    <CollectionEditor<ApiEndpoint>
      title="API endpoints"
      description="Ручной каталог ручек без OpenAPI и автоанализа."
      items={system.apiEndpoints}
      selectedId={selectedId}
      onSelect={setSelectedId}
      onCreate={() => {
        void createApiEndpoint(system.id).then((id) => {
          if (id) {
            setSelectedId(id);
          }
        });
      }}
      onDelete={(id) => {
        if (window.confirm('Удалить endpoint?')) {
          removeApiEndpoint(system.id, id);
        }
      }}
      getLabel={(item) => `${item.method} ${item.route || item.name}`}
      getMeta={(item) => item.description || 'Без описания'}
      emptyTitle="Endpoints пока нет"
      emptyHint="Добавьте API, которые входят в контракт системы."
    >
      {selectedItem ? (
        <>
          <label className="field-block">
            <span>Имя</span>
            <input type="text" value={selectedItem.name} onChange={(event) => editApiEndpoint(system.id, selectedItem.id, { name: event.target.value })} />
          </label>
          <label className="field-block">
            <span>Метод</span>
            <select value={selectedItem.method} onChange={(event) => editApiEndpoint(system.id, selectedItem.id, { method: event.target.value as ApiEndpoint['method'] })}>
              {HTTP_METHODS.map((method) => (
                <option key={method} value={method}>
                  {method}
                </option>
              ))}
            </select>
          </label>
          <label className="field-block field-block--full">
            <span>Маршрут</span>
            <input type="text" value={selectedItem.route} onChange={(event) => editApiEndpoint(system.id, selectedItem.id, { route: event.target.value })} />
          </label>
          <label className="field-block field-block--full">
            <span>Описание</span>
            <textarea rows={4} value={selectedItem.description} onChange={(event) => editApiEndpoint(system.id, selectedItem.id, { description: event.target.value })} />
          </label>
          <label className="field-block field-block--full">
            <span>Сводка запроса</span>
            <textarea rows={4} value={selectedItem.requestSummary} onChange={(event) => editApiEndpoint(system.id, selectedItem.id, { requestSummary: event.target.value })} />
          </label>
          <label className="field-block field-block--full">
            <span>Сводка ответа</span>
            <textarea rows={4} value={selectedItem.responseSummary} onChange={(event) => editApiEndpoint(system.id, selectedItem.id, { responseSummary: event.target.value })} />
          </label>
          <TextListEditor label="Теги" value={selectedItem.tags} onChange={(items) => editApiEndpoint(system.id, selectedItem.id, { tags: items })} />
          <label className="field-block field-block--checkbox">
            <input type="checkbox" checked={selectedItem.authRequired} onChange={(event) => editApiEndpoint(system.id, selectedItem.id, { authRequired: event.target.checked })} />
            <span>Требует авторизацию</span>
          </label>
        </>
      ) : null}
    </CollectionEditor>
  );
}

function DatabaseTab({ system }: { system: System }) {
  const createDatabase = useAppStore((state) => state.createDatabase);
  const editDatabase = useAppStore((state) => state.editDatabase);
  const removeDatabase = useAppStore((state) => state.removeDatabase);
  const [selectedId, setSelectedId] = useSelectedItemId(system.databases, system.id, 'database');
  const selectedItem = system.databases.find((item) => item.id === selectedId) ?? null;
  const configOptions = system.configs.map((config) => ({ value: config.id, label: `${config.key}${config.environment ? ` · ${config.environment}` : ''}` }));

  return (
    <CollectionEditor<DatabaseInfo>
      title="Базы данных"
      description="Operational-карта БД: назначение, сервер, окружение, владелец и связь с конфигами подключения."
      items={system.databases}
      selectedId={selectedId}
      onSelect={setSelectedId}
      onCreate={() => {
        void createDatabase(system.id).then((id) => {
          if (id) {
            setSelectedId(id);
          }
        });
      }}
      onDelete={(id) => {
        if (window.confirm('Удалить базу данных?')) {
          removeDatabase(system.id, id);
        }
      }}
      getLabel={(item) => item.name}
      getMeta={(item) => joinSummary([item.engine || 'Движок не указан', item.environment || 'Среда не указана', item.owner || 'Владелец не указан'])}
      getBadges={(item) => [item.databaseName ? `DB: ${item.databaseName}` : '', item.connectionConfigId ? 'Есть ref на конфиг' : item.connectionConfigKey ? 'Есть ключ подключения' : ''].filter(Boolean)}
      emptyTitle="Баз данных пока нет"
      emptyHint="Добавьте runtime-хранилища, с которыми работает система."
    >
      {selectedItem ? (
        <>
          <label className="field-block">
            <span>Название в паспорте</span>
            <input type="text" value={selectedItem.name} onChange={(event) => editDatabase(system.id, selectedItem.id, { name: event.target.value })} />
          </label>
          <label className="field-block">
            <span>Движок</span>
            <input type="text" value={selectedItem.engine} onChange={(event) => editDatabase(system.id, selectedItem.id, { engine: event.target.value })} />
          </label>
          <label className="field-block">
            <span>Сервер / instance / alias</span>
            <input type="text" value={selectedItem.hostOrServer} onChange={(event) => editDatabase(system.id, selectedItem.id, { hostOrServer: event.target.value })} />
          </label>
          <label className="field-block">
            <span>Database name</span>
            <input type="text" value={selectedItem.databaseName} onChange={(event) => editDatabase(system.id, selectedItem.id, { databaseName: event.target.value })} />
          </label>
          <label className="field-block">
            <span>Окружение</span>
            <input type="text" value={selectedItem.environment} onChange={(event) => editDatabase(system.id, selectedItem.id, { environment: event.target.value })} />
          </label>
          <label className="field-block">
            <span>Владелец</span>
            <input type="text" value={selectedItem.owner} onChange={(event) => editDatabase(system.id, selectedItem.id, { owner: event.target.value })} />
          </label>
          <ReferenceSelect
            label="Config entry для подключения"
            value={selectedItem.connectionConfigId}
            options={configOptions}
            placeholder="Не связано с config entry"
            onChange={(value) =>
              editDatabase(system.id, selectedItem.id, {
                connectionConfigId: value,
                connectionConfigKey: value ? resolveConfigKey(system, value) : selectedItem.connectionConfigKey,
              })
            }
          />
          <label className="field-block">
            <span>Ключ подключения / fallback text</span>
            <input type="text" value={selectedItem.connectionConfigKey} onChange={(event) => editDatabase(system.id, selectedItem.id, { connectionConfigKey: event.target.value })} />
            <small className="field-hint">Секреты не хранить. Здесь только alias, key или placeholder.</small>
          </label>
          <TextListEditor label="Schemas" value={selectedItem.schemas} placeholder={'dbo\nreporting'} onChange={(items) => editDatabase(system.id, selectedItem.id, { schemas: items })} />
          <label className="field-block">
            <span>Назначение</span>
            <textarea rows={4} value={selectedItem.purpose} onChange={(event) => editDatabase(system.id, selectedItem.id, { purpose: event.target.value })} />
          </label>
          <label className="field-block field-block--full">
            <span>Описание</span>
            <textarea rows={4} value={selectedItem.description} onChange={(event) => editDatabase(system.id, selectedItem.id, { description: event.target.value })} />
          </label>
          <label className="field-block field-block--full">
            <span>Backup notes</span>
            <textarea rows={4} value={selectedItem.backupNotes} onChange={(event) => editDatabase(system.id, selectedItem.id, { backupNotes: event.target.value })} />
          </label>
          <label className="field-block field-block--full">
            <span>Access notes</span>
            <textarea rows={4} value={selectedItem.accessNotes} onChange={(event) => editDatabase(system.id, selectedItem.id, { accessNotes: event.target.value })} />
          </label>
          <label className="field-block field-block--full">
            <span>Заметки</span>
            <textarea rows={5} value={selectedItem.notes} onChange={(event) => editDatabase(system.id, selectedItem.id, { notes: event.target.value })} />
          </label>
        </>
      ) : null}
    </CollectionEditor>
  );
}

function ProceduresTab({ system }: { system: System }) {
  const createProcedure = useAppStore((state) => state.createProcedure);
  const editProcedure = useAppStore((state) => state.editProcedure);
  const removeProcedure = useAppStore((state) => state.removeProcedure);
  const [selectedId, setSelectedId] = useSelectedItemId(system.procedures, system.id, 'procedures');
  const selectedItem = system.procedures.find((item) => item.id === selectedId) ?? null;
  const databaseOptions = system.databases.map((database) => ({ value: database.id, label: `${database.name}${database.engine ? ` · ${database.engine}` : ''}` }));
  const jobOptions = system.jobs.map((job) => ({ value: job.id, label: job.name }));
  const integrationOptions = system.integrations.map((integration) => ({ value: integration.id, label: integration.name }));

  return (
    <CollectionEditor<StoredProcedureInfo>
      title="Процедуры"
      description="Реестр хранимых процедур с привязкой к БД, usage type, рисками и вызывающими сущностями."
      items={system.procedures}
      selectedId={selectedId}
      onSelect={setSelectedId}
      onCreate={() => {
        void createProcedure(system.id).then((id) => {
          if (id) {
            setSelectedId(id);
          }
        });
      }}
      onDelete={(id) => {
        if (window.confirm('Удалить процедуру?')) {
          removeProcedure(system.id, id);
        }
      }}
      getLabel={(item) => item.name}
      getMeta={(item) => joinSummary([item.linkedDatabaseName || resolveDatabaseName(system, item.linkedDatabaseId) || 'БД не указана', procedureUsageLabels[item.usageType], criticalityLabels[item.riskLevel]])}
      getBadges={(item) => [item.calledBy.jobIds.length > 0 ? `Jobs: ${item.calledBy.jobIds.length}` : '', item.calledBy.integrationIds.length > 0 ? `Интеграции: ${item.calledBy.integrationIds.length}` : ''].filter(Boolean)}
      emptyTitle="Процедур пока нет"
      emptyHint="Добавьте хранимые процедуры, на которые опирается система."
    >
      {selectedItem ? (
        <>
          <label className="field-block">
            <span>Имя</span>
            <input type="text" value={selectedItem.name} onChange={(event) => editProcedure(system.id, selectedItem.id, { name: event.target.value })} />
          </label>
          <ReferenceSelect
            label="Связанная база данных"
            value={selectedItem.linkedDatabaseId}
            options={databaseOptions}
            placeholder="Не связано с БД"
            onChange={(value) =>
              editProcedure(system.id, selectedItem.id, {
                linkedDatabaseId: value,
                linkedDatabaseName: value ? resolveDatabaseName(system, value) : selectedItem.linkedDatabaseName,
              })
            }
          />
          <label className="field-block">
            <span>Fallback имя БД</span>
            <input type="text" value={selectedItem.linkedDatabaseName} onChange={(event) => editProcedure(system.id, selectedItem.id, { linkedDatabaseName: event.target.value })} />
          </label>
          <label className="field-block">
            <span>Usage type</span>
            <select value={selectedItem.usageType} onChange={(event) => editProcedure(system.id, selectedItem.id, { usageType: event.target.value as StoredProcedureInfo['usageType'] })}>
              {PROCEDURE_USAGE_TYPES.map((item) => (
                <option key={item} value={item}>
                  {procedureUsageLabels[item]}
                </option>
              ))}
            </select>
          </label>
          <label className="field-block">
            <span>Risk level</span>
            <select value={selectedItem.riskLevel} onChange={(event) => editProcedure(system.id, selectedItem.id, { riskLevel: event.target.value as StoredProcedureInfo['riskLevel'] })}>
              {SYSTEM_CRITICALITIES.map((item) => (
                <option key={item} value={item}>
                  {criticalityLabels[item]}
                </option>
              ))}
            </select>
          </label>
          <label className="field-block field-block--full">
            <span>Описание</span>
            <textarea rows={4} value={selectedItem.description} onChange={(event) => editProcedure(system.id, selectedItem.id, { description: event.target.value })} />
          </label>
          <label className="field-block field-block--full">
            <span>Сводка параметров</span>
            <textarea rows={4} value={selectedItem.parametersSummary} onChange={(event) => editProcedure(system.id, selectedItem.id, { parametersSummary: event.target.value })} />
          </label>
          <label className="field-block field-block--full">
            <span>Сводка результата</span>
            <textarea rows={4} value={selectedItem.resultSummary} onChange={(event) => editProcedure(system.id, selectedItem.id, { resultSummary: event.target.value })} />
          </label>
          <ReferenceChecklist label="Вызывается джобами" options={jobOptions} selectedIds={selectedItem.calledBy.jobIds} emptyHint="Сначала добавьте джобы." onChange={(ids) => editProcedure(system.id, selectedItem.id, { calledBy: { ...selectedItem.calledBy, jobIds: ids } })} />
          <ReferenceChecklist label="Вызывается интеграциями" options={integrationOptions} selectedIds={selectedItem.calledBy.integrationIds} emptyHint="Сначала добавьте интеграции." onChange={(ids) => editProcedure(system.id, selectedItem.id, { calledBy: { ...selectedItem.calledBy, integrationIds: ids } })} />
          <TextListEditor label="Backend entry points" value={selectedItem.calledBy.backendRefs} placeholder={'PaymentsController/Create\nBackgroundWorker/OutboxDispatch'} onChange={(items) => editProcedure(system.id, selectedItem.id, { calledBy: { ...selectedItem.calledBy, backendRefs: items } })} />
          <label className="field-block field-block--full">
            <span>Заметки</span>
            <textarea rows={5} value={selectedItem.notes} onChange={(event) => editProcedure(system.id, selectedItem.id, { notes: event.target.value })} />
          </label>
        </>
      ) : null}
    </CollectionEditor>
  );
}

function JobsTab({ system }: { system: System }) {
  const project = useAppStore((state) => state.currentProject);
  const createJob = useAppStore((state) => state.createJob);
  const editJob = useAppStore((state) => state.editJob);
  const removeJob = useAppStore((state) => state.removeJob);
  const [selectedId, setSelectedId] = useSelectedItemId(system.jobs, system.id, 'jobs');
  const selectedItem = system.jobs.find((item) => item.id === selectedId) ?? null;
  const systemOptions = (project?.systems ?? []).filter((item) => item.id !== system.id).map((item) => ({ value: item.id, label: item.name }));
  const databaseOptions = system.databases.map((database) => ({ value: database.id, label: database.name }));
  const procedureOptions = system.procedures.map((procedure) => ({ value: procedure.id, label: procedure.name }));
  const configOptions = system.configs.map((config) => ({ value: config.id, label: config.key }));

  return (
    <CollectionEditor<JobInfo>
      title="Джобы"
      description="Расписания, исполнители и связанные сущности, которые важны для эксплуатации и сопровождения."
      items={system.jobs}
      selectedId={selectedId}
      onSelect={setSelectedId}
      onCreate={() => {
        void createJob(system.id).then((id) => {
          if (id) {
            setSelectedId(id);
          }
        });
      }}
      onDelete={(id) => {
        if (window.confirm('Удалить job?')) {
          removeJob(system.id, id);
        }
      }}
      getLabel={(item) => item.name}
      getMeta={(item) => joinSummary([jobTypeLabels[item.type], item.schedule || 'Без расписания', criticalityLabels[item.criticality]])}
      getBadges={(item) => [item.relatedDatabases.length > 0 ? `БД: ${item.relatedDatabases.length}` : '', item.relatedProcedures.length > 0 ? `Процедуры: ${item.relatedProcedures.length}` : '', item.relatedConfigs.length > 0 ? `Конфиги: ${item.relatedConfigs.length}` : ''].filter(Boolean)}
      emptyTitle="Джоб пока нет"
      emptyHint="Добавьте регламентные процессы, batch-задачи и фоновые сервисы."
    >
      {selectedItem ? (
        <>
          <label className="field-block">
            <span>Имя</span>
            <input type="text" value={selectedItem.name} onChange={(event) => editJob(system.id, selectedItem.id, { name: event.target.value })} />
          </label>
          <label className="field-block">
            <span>Тип</span>
            <select value={selectedItem.type} onChange={(event) => editJob(system.id, selectedItem.id, { type: event.target.value as JobInfo['type'] })}>
              {JOB_TYPES.map((item) => (
                <option key={item} value={item}>
                  {jobTypeLabels[item]}
                </option>
              ))}
            </select>
          </label>
          <label className="field-block">
            <span>Расписание</span>
            <input type="text" value={selectedItem.schedule} onChange={(event) => editJob(system.id, selectedItem.id, { schedule: event.target.value })} />
          </label>
          <label className="field-block">
            <span>Trigger type</span>
            <select value={selectedItem.triggerType} onChange={(event) => editJob(system.id, selectedItem.id, { triggerType: event.target.value as JobInfo['triggerType'] })}>
              {JOB_TRIGGER_TYPES.map((item) => (
                <option key={item} value={item}>
                  {jobTriggerLabels[item]}
                </option>
              ))}
            </select>
          </label>
          <label className="field-block">
            <span>Критичность</span>
            <select value={selectedItem.criticality} onChange={(event) => editJob(system.id, selectedItem.id, { criticality: event.target.value as JobInfo['criticality'] })}>
              {SYSTEM_CRITICALITIES.map((item) => (
                <option key={item} value={item}>
                  {criticalityLabels[item]}
                </option>
              ))}
            </select>
          </label>
          <label className="field-block">
            <span>Статус</span>
            <input type="text" value={selectedItem.status} onChange={(event) => editJob(system.id, selectedItem.id, { status: event.target.value })} />
          </label>
          <label className="field-block">
            <span>Где выполняется</span>
            <input type="text" value={selectedItem.runsOn} onChange={(event) => editJob(system.id, selectedItem.id, { runsOn: event.target.value })} />
          </label>
          <label className="field-block">
            <span>Владелец</span>
            <input type="text" value={selectedItem.owner} onChange={(event) => editJob(system.id, selectedItem.id, { owner: event.target.value })} />
          </label>
          <label className="field-block field-block--full">
            <span>Описание</span>
            <textarea rows={4} value={selectedItem.description} onChange={(event) => editJob(system.id, selectedItem.id, { description: event.target.value })} />
          </label>
          <ReferenceChecklist label="Связанные системы" options={systemOptions} selectedIds={selectedItem.relatedSystems} emptyHint="В проекте пока нет других систем." onChange={(ids) => editJob(system.id, selectedItem.id, { relatedSystems: ids })} />
          <ReferenceChecklist label="Связанные базы данных" options={databaseOptions} selectedIds={selectedItem.relatedDatabases} emptyHint="Сначала добавьте базы данных." onChange={(ids) => editJob(system.id, selectedItem.id, { relatedDatabases: ids })} />
          <ReferenceChecklist label="Связанные процедуры" options={procedureOptions} selectedIds={selectedItem.relatedProcedures} emptyHint="Сначала добавьте процедуры." onChange={(ids) => editJob(system.id, selectedItem.id, { relatedProcedures: ids })} />
          <ReferenceChecklist label="Связанные конфиги" options={configOptions} selectedIds={selectedItem.relatedConfigs} emptyHint="Сначала добавьте config entries." onChange={(ids) => editJob(system.id, selectedItem.id, { relatedConfigs: ids })} />
          <label className="field-block field-block--full">
            <span>Failure impact</span>
            <textarea rows={4} value={selectedItem.failureImpact} onChange={(event) => editJob(system.id, selectedItem.id, { failureImpact: event.target.value })} />
          </label>
          <label className="field-block field-block--full">
            <span>Recovery notes</span>
            <textarea rows={4} value={selectedItem.recoveryNotes} onChange={(event) => editJob(system.id, selectedItem.id, { recoveryNotes: event.target.value })} />
          </label>
          <label className="field-block field-block--full">
            <span>Logging notes</span>
            <textarea rows={4} value={selectedItem.loggingNotes} onChange={(event) => editJob(system.id, selectedItem.id, { loggingNotes: event.target.value })} />
          </label>
          <label className="field-block field-block--full">
            <span>Заметки</span>
            <textarea rows={5} value={selectedItem.notes} onChange={(event) => editJob(system.id, selectedItem.id, { notes: event.target.value })} />
          </label>
        </>
      ) : null}
    </CollectionEditor>
  );
}

function ConfigsTab({ system }: { system: System }) {
  const createConfigEntry = useAppStore((state) => state.createConfigEntry);
  const editConfigEntry = useAppStore((state) => state.editConfigEntry);
  const removeConfigEntry = useAppStore((state) => state.removeConfigEntry);
  const [selectedId, setSelectedId] = useSelectedItemId(system.configs, system.id, 'configs');
  const selectedItem = system.configs.find((item) => item.id === selectedId) ?? null;
  const databaseOptions = system.databases.map((database) => ({ value: database.id, label: database.name }));
  const integrationOptions = system.integrations.map((integration) => ({ value: integration.id, label: integration.name }));
  const jobOptions = system.jobs.map((job) => ({ value: job.id, label: job.name }));

  return (
    <CollectionEditor<ConfigEntry>
      title="Конфиги"
      description="Ключи конфигурации без реальных секретов, но с окружением, категорией и практичными ссылками на использование."
      items={system.configs}
      selectedId={selectedId}
      onSelect={setSelectedId}
      onCreate={() => {
        void createConfigEntry(system.id).then((id) => {
          if (id) {
            setSelectedId(id);
          }
        });
      }}
      onDelete={(id) => {
        if (window.confirm('Удалить config entry?')) {
          removeConfigEntry(system.id, id);
        }
      }}
      getLabel={(item) => item.key}
      getMeta={(item) => joinSummary([configCategoryLabels[item.category], item.environment || 'Среда не указана'])}
      getBadges={(item) => [item.required ? 'Required' : '', item.secret ? 'Secret' : ''].filter(Boolean)}
      emptyTitle="Конфигов пока нет"
      emptyHint="Добавьте конфигурационные ключи, которые важны для запуска и эксплуатации."
    >
      {selectedItem ? (
        <>
          <label className="field-block">
            <span>Key</span>
            <input type="text" value={selectedItem.key} onChange={(event) => editConfigEntry(system.id, selectedItem.id, { key: event.target.value })} />
          </label>
          <label className="field-block">
            <span>Категория</span>
            <select value={selectedItem.category} onChange={(event) => editConfigEntry(system.id, selectedItem.id, { category: event.target.value as ConfigEntry['category'] })}>
              {CONFIG_CATEGORIES.map((item) => (
                <option key={item} value={item}>
                  {configCategoryLabels[item]}
                </option>
              ))}
            </select>
          </label>
          <label className="field-block">
            <span>Окружение</span>
            <input type="text" value={selectedItem.environment} onChange={(event) => editConfigEntry(system.id, selectedItem.id, { environment: event.target.value })} />
          </label>
          <label className="field-block">
            <span>Источник</span>
            <input type="text" value={selectedItem.source} onChange={(event) => editConfigEntry(system.id, selectedItem.id, { source: event.target.value })} />
          </label>
          <label className="field-block">
            <span>Format hint</span>
            <input type="text" value={selectedItem.formatHint} onChange={(event) => editConfigEntry(system.id, selectedItem.id, { formatHint: event.target.value })} />
          </label>
          <label className="field-block">
            <span>Sample value</span>
            <input type="text" value={selectedItem.sampleValue} onChange={(event) => editConfigEntry(system.id, selectedItem.id, { sampleValue: event.target.value })} />
          </label>
          <label className="field-block">
            <span>Default value example</span>
            <input type="text" value={selectedItem.defaultValueExample} onChange={(event) => editConfigEntry(system.id, selectedItem.id, { defaultValueExample: event.target.value })} />
          </label>
          <label className="field-block field-block--checkbox">
            <input type="checkbox" checked={selectedItem.required} onChange={(event) => editConfigEntry(system.id, selectedItem.id, { required: event.target.checked })} />
            <span>Обязательный параметр</span>
          </label>
          <label className="field-block field-block--checkbox">
            <input type="checkbox" checked={selectedItem.secret} onChange={(event) => editConfigEntry(system.id, selectedItem.id, { secret: event.target.checked })} />
            <span>Содержит секретное значение</span>
          </label>
          <label className="field-block field-block--full">
            <span>Описание</span>
            <textarea rows={4} value={selectedItem.description} onChange={(event) => editConfigEntry(system.id, selectedItem.id, { description: event.target.value })} />
          </label>
          <ReferenceChecklist label="Используется в интеграциях" options={integrationOptions} selectedIds={selectedItem.usedBy.integrationIds} emptyHint="Сначала добавьте интеграции." onChange={(ids) => editConfigEntry(system.id, selectedItem.id, { usedBy: { ...selectedItem.usedBy, integrationIds: ids } })} />
          <ReferenceChecklist label="Используется в базах данных" options={databaseOptions} selectedIds={selectedItem.usedBy.databaseIds} emptyHint="Сначала добавьте базы данных." onChange={(ids) => editConfigEntry(system.id, selectedItem.id, { usedBy: { ...selectedItem.usedBy, databaseIds: ids } })} />
          <ReferenceChecklist label="Используется в джобах" options={jobOptions} selectedIds={selectedItem.usedBy.jobIds} emptyHint="Сначала добавьте джобы." onChange={(ids) => editConfigEntry(system.id, selectedItem.id, { usedBy: { ...selectedItem.usedBy, jobIds: ids } })} />
          <TextListEditor label="Backend refs" value={selectedItem.usedBy.backendRefs} placeholder={'Program.cs\nappsettings.Production.json'} onChange={(items) => editConfigEntry(system.id, selectedItem.id, { usedBy: { ...selectedItem.usedBy, backendRefs: items } })} />
          <TextListEditor label="Arbitrary refs" value={selectedItem.usedBy.textRefs} placeholder={'Integration handbook\nLegacy script'} onChange={(items) => editConfigEntry(system.id, selectedItem.id, { usedBy: { ...selectedItem.usedBy, textRefs: items } })} />
          <label className="field-block field-block--full">
            <span>Заметки</span>
            <textarea rows={5} value={selectedItem.notes} onChange={(event) => editConfigEntry(system.id, selectedItem.id, { notes: event.target.value })} />
          </label>
        </>
      ) : null}
    </CollectionEditor>
  );
}

function IntegrationsTab({ system }: { system: System }) {
  const project = useAppStore((state) => state.currentProject);
  const createIntegration = useAppStore((state) => state.createIntegration);
  const editIntegration = useAppStore((state) => state.editIntegration);
  const removeIntegration = useAppStore((state) => state.removeIntegration);
  const [selectedId, setSelectedId] = useSelectedItemId(system.integrations, system.id, 'integrations');
  const selectedItem = system.integrations.find((item) => item.id === selectedId) ?? null;
  const systemOptions = (project?.systems ?? []).filter((item) => item.id !== system.id).map((item) => ({ value: item.id, label: item.name }));
  const configOptions = system.configs.map((config) => ({ value: config.id, label: config.key }));
  const apiOptions = system.apiEndpoints.map((endpoint) => ({ value: endpoint.id, label: `${endpoint.method} ${endpoint.route || endpoint.name}` }));

  return (
    <CollectionEditor<IntegrationInfo>
      title="Интеграции"
      description="Точки обмена внутри system passport: протокол, направление, target system и эксплуатационные параметры."
      items={system.integrations}
      selectedId={selectedId}
      onSelect={setSelectedId}
      onCreate={() => {
        void createIntegration(system.id).then((id) => {
          if (id) {
            setSelectedId(id);
          }
        });
      }}
      onDelete={(id) => {
        if (window.confirm('Удалить интеграцию?')) {
          removeIntegration(system.id, id);
        }
      }}
      getLabel={(item) => item.name}
      getMeta={(item) => joinSummary([integrationProtocolLabels[item.protocol], integrationDirectionLabels[item.direction], (project ? resolveSystemName(project, item.targetSystemId) : '') || item.targetDisplayName || 'Target не указан'])}
      getBadges={(item) => [item.relatedConfigs.length > 0 ? `Конфиги: ${item.relatedConfigs.length}` : '', item.relatedApis.length > 0 ? `API: ${item.relatedApis.length}` : ''].filter(Boolean)}
      emptyTitle="Интеграций пока нет"
      emptyHint="Добавьте API, файловые обмены, очереди и другие детальные интеграционные точки."
    >
      {selectedItem ? (
        <>
          <label className="field-block">
            <span>Имя</span>
            <input type="text" value={selectedItem.name} onChange={(event) => editIntegration(system.id, selectedItem.id, { name: event.target.value })} />
          </label>
          <ReferenceSelect
            label="Target system"
            value={selectedItem.targetSystemId}
            options={systemOptions}
            placeholder="Не связано с глобальной системой"
            onChange={(value) =>
              editIntegration(system.id, selectedItem.id, {
                targetSystemId: value,
                targetDisplayName: value && project ? resolveSystemName(project, value) : selectedItem.targetDisplayName,
              })
            }
          />
          <label className="field-block">
            <span>Target display name</span>
            <input type="text" value={selectedItem.targetDisplayName} onChange={(event) => editIntegration(system.id, selectedItem.id, { targetDisplayName: event.target.value })} />
          </label>
          <label className="field-block">
            <span>Протокол</span>
            <select value={selectedItem.protocol} onChange={(event) => editIntegration(system.id, selectedItem.id, { protocol: event.target.value as IntegrationInfo['protocol'] })}>
              {INTEGRATION_PROTOCOLS.map((item) => (
                <option key={item} value={item}>
                  {integrationProtocolLabels[item]}
                </option>
              ))}
            </select>
          </label>
          <label className="field-block">
            <span>Направление</span>
            <select value={selectedItem.direction} onChange={(event) => editIntegration(system.id, selectedItem.id, { direction: event.target.value as IntegrationInfo['direction'] })}>
              {INTEGRATION_DIRECTIONS.map((item) => (
                <option key={item} value={item}>
                  {integrationDirectionLabels[item]}
                </option>
              ))}
            </select>
          </label>
          <label className="field-block">
            <span>Критичность</span>
            <select value={selectedItem.criticality} onChange={(event) => editIntegration(system.id, selectedItem.id, { criticality: event.target.value as IntegrationInfo['criticality'] })}>
              {SYSTEM_CRITICALITIES.map((item) => (
                <option key={item} value={item}>
                  {criticalityLabels[item]}
                </option>
              ))}
            </select>
          </label>
          <label className="field-block">
            <span>Endpoint или path</span>
            <input type="text" value={selectedItem.endpointOrPath} onChange={(event) => editIntegration(system.id, selectedItem.id, { endpointOrPath: event.target.value })} />
          </label>
          <label className="field-block">
            <span>Operation name</span>
            <input type="text" value={selectedItem.operationName} onChange={(event) => editIntegration(system.id, selectedItem.id, { operationName: event.target.value })} />
          </label>
          <label className="field-block">
            <span>Auth type</span>
            <input type="text" value={selectedItem.authType} onChange={(event) => editIntegration(system.id, selectedItem.id, { authType: event.target.value })} />
          </label>
          <label className="field-block field-block--full">
            <span>Описание</span>
            <textarea rows={4} value={selectedItem.description} onChange={(event) => editIntegration(system.id, selectedItem.id, { description: event.target.value })} />
          </label>
          <label className="field-block field-block--full">
            <span>Payload summary</span>
            <textarea rows={4} value={selectedItem.payloadSummary} onChange={(event) => editIntegration(system.id, selectedItem.id, { payloadSummary: event.target.value })} />
          </label>
          <ReferenceChecklist label="Связанные config entries" options={configOptions} selectedIds={selectedItem.relatedConfigs} emptyHint="Сначала добавьте config entries." onChange={(ids) => editIntegration(system.id, selectedItem.id, { relatedConfigs: ids })} />
          <ReferenceChecklist label="Связанные API endpoints" options={apiOptions} selectedIds={selectedItem.relatedApis} emptyHint="Сначала добавьте API endpoints." onChange={(ids) => editIntegration(system.id, selectedItem.id, { relatedApis: ids })} />
          <label className="field-block field-block--full">
            <span>Failure impact</span>
            <textarea rows={4} value={selectedItem.failureImpact} onChange={(event) => editIntegration(system.id, selectedItem.id, { failureImpact: event.target.value })} />
          </label>
          <label className="field-block field-block--full">
            <span>Retry behavior</span>
            <textarea rows={4} value={selectedItem.retryBehavior} onChange={(event) => editIntegration(system.id, selectedItem.id, { retryBehavior: event.target.value })} />
          </label>
          <label className="field-block field-block--full">
            <span>Timeout notes</span>
            <textarea rows={4} value={selectedItem.timeoutNotes} onChange={(event) => editIntegration(system.id, selectedItem.id, { timeoutNotes: event.target.value })} />
          </label>
          <label className="field-block field-block--full">
            <span>Заметки</span>
            <textarea rows={5} value={selectedItem.notes} onChange={(event) => editIntegration(system.id, selectedItem.id, { notes: event.target.value })} />
          </label>
        </>
      ) : null}
    </CollectionEditor>
  );
}

function NotesTab({ system }: { system: System }) {
  const createSystemNote = useAppStore((state) => state.createSystemNote);
  const editSystemNote = useAppStore((state) => state.editSystemNote);
  const removeSystemNote = useAppStore((state) => state.removeSystemNote);
  const [selectedId, setSelectedId] = useSelectedItemId(system.notes, system.id, 'notes');
  const selectedItem = system.notes.find((item) => item.id === selectedId) ?? null;

  return (
    <CollectionEditor<Note>
      title="Заметки"
      description="Короткие служебные записи и аналитические заметки по системе."
      items={system.notes}
      selectedId={selectedId}
      onSelect={setSelectedId}
      onCreate={() => {
        void createSystemNote(system.id).then((id) => {
          if (id) {
            setSelectedId(id);
          }
        });
      }}
      onDelete={(id) => {
        if (window.confirm('Удалить заметку?')) {
          removeSystemNote(system.id, id);
        }
      }}
      getLabel={(item) => item.name}
      getMeta={(item) => new Date(item.updatedAt).toLocaleString()}
      emptyTitle="Заметок пока нет"
      emptyHint="Добавьте краткие выводы, риски или operational notes."
    >
      {selectedItem ? (
        <>
          <label className="field-block">
            <span>Заголовок</span>
            <input type="text" value={selectedItem.name} onChange={(event) => editSystemNote(system.id, selectedItem.id, { name: event.target.value })} />
          </label>
          <TextListEditor label="Теги" value={selectedItem.tags} onChange={(items) => editSystemNote(system.id, selectedItem.id, { tags: items })} />
          <label className="field-block field-block--full">
            <span>Текст заметки</span>
            <textarea rows={14} value={selectedItem.description} onChange={(event) => editSystemNote(system.id, selectedItem.id, { description: event.target.value })} />
          </label>
        </>
      ) : null}
    </CollectionEditor>
  );
}

function TabContent({ system, activeTab }: { system: System; activeTab: SystemDetailsTab }) {
  switch (activeTab) {
    case 'overview':
      return <OverviewTab system={system} />;
    case 'docs':
      return <DocsTab system={system} />;
    case 'backend':
      return <BackendTab system={system} />;
    case 'api':
      return <ApiTab system={system} />;
    case 'database':
      return <DatabaseTab system={system} />;
    case 'procedures':
      return <ProceduresTab system={system} />;
    case 'jobs':
      return <JobsTab system={system} />;
    case 'configs':
      return <ConfigsTab system={system} />;
    case 'integrations':
      return <IntegrationsTab system={system} />;
    case 'notes':
      return <NotesTab system={system} />;
    default:
      return null;
  }
}

export function SystemDetailsView({ systemId }: { systemId: string }) {
  const project = useAppStore((state) => state.currentProject);
  const activeSystemTab = useAppStore((state) => state.systemTabs[systemId] ?? 'overview');
  const setActiveSystemTab = useAppStore((state) => state.setActiveSystemTab);
  const goToLandscape = useAppStore((state) => state.goToLandscape);
  const removeSystem = useAppStore((state) => state.removeSystem);
  const system = project?.systems.find((item) => item.id === systemId) ?? null;

  const relatedRelations = useMemo(
    () =>
      project?.relations.filter((relation) => relation.sourceSystemId === systemId || relation.targetSystemId === systemId) ?? [],
    [project?.relations, systemId],
  );

  const operationalLinks = useMemo(() => {
    if (!system) {
      return {
        proceduresWithDb: 0,
        jobsWithRefs: 0,
        configsWithUsage: 0,
        integrationsWithTargets: 0,
        databasesWithConfig: 0,
      };
    }

    return {
      proceduresWithDb: system.procedures.filter((item) => item.linkedDatabaseId || item.linkedDatabaseName).length,
      jobsWithRefs: system.jobs.filter((item) => item.relatedSystems.length > 0 || item.relatedDatabases.length > 0 || item.relatedProcedures.length > 0 || item.relatedConfigs.length > 0).length,
      configsWithUsage: system.configs.filter((item) => item.usedBy.integrationIds.length > 0 || item.usedBy.databaseIds.length > 0 || item.usedBy.jobIds.length > 0 || item.usedBy.backendRefs.length > 0 || item.usedBy.textRefs.length > 0).length,
      integrationsWithTargets: system.integrations.filter((item) => item.targetSystemId || item.targetDisplayName).length,
      databasesWithConfig: system.databases.filter((item) => item.connectionConfigId || item.connectionConfigKey).length,
    };
  }, [system]);

  if (!system) {
    return (
      <main className="system-details-page">
        <div className="empty-state">
          <strong>Система не выбрана</strong>
          <span>Выберите систему в списке слева или вернитесь на карту.</span>
          <button type="button" onClick={goToLandscape}>
            Вернуться на карту
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="system-details-page">
      <div className="system-details-header">
        <div>
          <button type="button" className="ghost breadcrumb-link" onClick={goToLandscape}>
            Карта систем
          </button>
          <span className="breadcrumb-separator">/</span>
          <span className="breadcrumb-current">{system.name}</span>
          <div className="eyebrow">Паспорт системы</div>
          <h2>{system.name}</h2>
          <p className="subtle">Полноценный паспорт системы с документами, API и operational-сущностями со внутренними ссылками.</p>
        </div>
        <div className="system-details-header__actions">
          <button type="button" onClick={goToLandscape}>
            Назад к карте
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

      <section className="system-details-stats">
        <StatCard label="Тип" value={systemTypeLabels[system.type]} />
        <StatCard label="Критичность" value={criticalityLabels[system.criticality]} />
        <StatCard label="Статус" value={statusLabels[system.status]} />
        <StatCard label="Связи" value={relatedRelations.length} />
        <StatCard label="БД" value={system.databases.length} />
        <StatCard label="Процедуры" value={system.procedures.length} />
        <StatCard label="Джобы" value={system.jobs.length} />
        <StatCard label="Конфиги" value={system.configs.length} />
        <StatCard label="Интеграции" value={system.integrations.length} />
        <StatCard label="API" value={system.apiEndpoints.length} />
      </section>

      <div className="system-details-layout">
        <aside className="system-tabs">
          {TAB_ITEMS.map((item) => (
            <button key={item.id} type="button" className={activeSystemTab === item.id ? 'system-tab active' : 'system-tab'} onClick={() => setActiveSystemTab(item.id)}>
              <Icon name={getSystemDetailsTabIconName(item.id)} />
              {item.label}
            </button>
          ))}
        </aside>

        <section className="system-details-content">
          <TabContent system={system} activeTab={activeSystemTab} />
        </section>

        <aside className="system-summary">
          <div className="system-editor-card">
            <div className="system-editor-card__header">
              <div>
                <div className="eyebrow">Сводка</div>
                <h3>Краткая сводка</h3>
              </div>
            </div>
            <div className="kv-list">
              <div>
                <span>Владельцы</span>
                <strong>{system.owners.length > 0 ? system.owners.join(', ') : 'Не указаны'}</strong>
              </div>
              <div>
                <span>Окружения</span>
                <strong>{system.environments.length > 0 ? system.environments.join(', ') : 'Не указаны'}</strong>
              </div>
              <div>
                <span>Репозиторий</span>
                <strong>{system.repository.url || 'Не указан'}</strong>
              </div>
              <div>
                <span>Runtime</span>
                <strong>{[system.runtime.platform, system.runtime.framework, system.runtime.hosting].filter(Boolean).join(' / ') || 'Не указан'}</strong>
              </div>
              <div>
                <span>Deployment</span>
                <strong>{[system.deployment.server, system.deployment.site, system.deployment.path].filter(Boolean).join(' / ') || 'Не указан'}</strong>
              </div>
              <div>
                <span>Последнее обновление</span>
                <strong>{system.lastUpdatedAt ? new Date(system.lastUpdatedAt).toLocaleString() : 'Не указано'}</strong>
              </div>
            </div>
          </div>

          <div className="system-editor-card">
            <div className="system-editor-card__header">
              <div>
                <div className="eyebrow">Operational</div>
                <h3>Внутренние зависимости</h3>
              </div>
            </div>
            <div className="kv-list">
              <div>
                <span>Процедуры с БД</span>
                <strong>{operationalLinks.proceduresWithDb} / {system.procedures.length}</strong>
              </div>
              <div>
                <span>Джобы со связями</span>
                <strong>{operationalLinks.jobsWithRefs} / {system.jobs.length}</strong>
              </div>
              <div>
                <span>Конфиги с usedBy</span>
                <strong>{operationalLinks.configsWithUsage} / {system.configs.length}</strong>
              </div>
              <div>
                <span>Интеграции с target</span>
                <strong>{operationalLinks.integrationsWithTargets} / {system.integrations.length}</strong>
              </div>
              <div>
                <span>БД с config ref</span>
                <strong>{operationalLinks.databasesWithConfig} / {system.databases.length}</strong>
              </div>
            </div>
          </div>

          <div className="system-editor-card">
            <div className="system-editor-card__header">
              <div>
                <div className="eyebrow">Relations</div>
                <h3>Связанные системы</h3>
              </div>
            </div>
            <div className="entity-list">
              {relatedRelations.length > 0 ? (
                relatedRelations.map((relation) => (
                  <div key={relation.id} className="entity-list-item entity-list-item--static">
                    <strong>{relation.name}</strong>
                    <span>
                      {relationTypeLabels[relation.type]} · {resolveSystemName(project!, relation.sourceSystemId) || relation.sourceSystemId} → {resolveSystemName(project!, relation.targetSystemId) || relation.targetSystemId}
                    </span>
                  </div>
                ))
              ) : (
                <div className="empty-state compact">
                  <strong>Нет связей</strong>
                  <span>Связи по-прежнему редактируются на карте систем.</span>
                </div>
              )}
            </div>
          </div>

          <div className="system-editor-card">
            <div className="system-editor-card__header">
              <div>
                <div className="eyebrow">Passport</div>
                <h3>Operational snapshot</h3>
              </div>
            </div>
            <div className="entity-list">
              {system.jobs.slice(0, 3).map((job) => (
                <div key={job.id} className="entity-list-item entity-list-item--static">
                  <strong>{job.name}</strong>
                  <span>{joinSummary([job.schedule || 'Без расписания', job.relatedProcedures.map((id) => resolveProcedureName(system, id)).filter(Boolean).join(', ') || undefined]) || 'Без деталей'}</span>
                </div>
              ))}
              {system.integrations.slice(0, 3).map((integration) => (
                <div key={integration.id} className="entity-list-item entity-list-item--static">
                  <strong>{integration.name}</strong>
                  <span>{joinSummary([integrationProtocolLabels[integration.protocol], (project ? resolveSystemName(project, integration.targetSystemId) : '') || integration.targetDisplayName || undefined, integration.relatedConfigs.map((id) => resolveConfigKey(system, id)).filter(Boolean).join(', ') || undefined]) || 'Без деталей'}</span>
                </div>
              ))}
              {system.jobs.length === 0 && system.integrations.length === 0 ? (
                <div className="empty-state compact">
                  <strong>Operational snapshot пуст</strong>
                  <span>Добавьте джобы и интеграции, чтобы быстро видеть внутренние зависимости.</span>
                </div>
              ) : null}
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
}
