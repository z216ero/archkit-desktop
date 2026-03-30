import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Background,
  ConnectionMode,
  Controls,
  Handle,
  Position,
  ReactFlow,
  ReactFlowProvider,
  useNodesState,
  type NodeProps,
} from '@xyflow/react';
import type { BusinessProcess, Project, ProcessBlock } from '../shared/domain';
import { useAppStore } from './store';
import { Icon } from './icons';
import { getHandleIdFromPoint } from './graph-utils';
import { getBlockKindColor, getBlockKindLabel, toProcessEdges, toProcessNodes, type ProcessBlockNode, type ProcessBlockNodeData } from './process-graph-utils';

type WorkspaceTabId = 'overview' | 'processes' | 'notes';

const TAB_ITEMS: Array<{ id: WorkspaceTabId; label: string }> = [
  { id: 'overview', label: 'Обзор' },
  { id: 'processes', label: 'Процессы' },
  { id: 'notes', label: 'Заметки' },
];

const blockKinds: ProcessBlock['kind'][] = ['step', 'decision', 'note', 'action'];

function parseList(value: string) {
  return value
    .split(/\r?\n|,/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function formatList(items: string[]) {
  return items.join('\n');
}

function ProjectBlockNode(props: NodeProps<ProcessBlockNode>) {
  const { block, selected } = props.data;
  const color = getBlockKindColor(block.kind);

  return (
    <div className={['process-node', selected ? 'is-selected' : ''].filter(Boolean).join(' ')} style={{ borderColor: color, width: block.width, height: block.height }}>
      <div className="process-node__header">
        <span className="process-node__dot" style={{ background: color }} />
        <strong>{block.title}</strong>
        <span className="process-node__kind">{getBlockKindLabel(block.kind)}</span>
      </div>
      <div className="process-node__content">{block.content || 'Без текста'}</div>
      {block.tags.length > 0 ? <div className="process-node__tags">{block.tags.slice(0, 3).map((tag) => <span key={tag}>{tag}</span>)}</div> : null}
      {block.relatedSystemIds.length > 0 ? <div className="process-node__systems">Связи: {block.relatedSystemIds.length}</div> : null}
      <Handle id="top" type="source" position={Position.Top} className="process-node__handle process-node__handle--source process-node__handle--top" />
      <Handle id="right" type="source" position={Position.Right} className="process-node__handle process-node__handle--source process-node__handle--right" />
      <Handle id="bottom" type="source" position={Position.Bottom} className="process-node__handle process-node__handle--source process-node__handle--bottom" />
      <Handle id="left" type="source" position={Position.Left} className="process-node__handle process-node__handle--source process-node__handle--left" />
      <Handle id="top-target" type="target" position={Position.Top} className="process-node__handle process-node__handle--target process-node__handle--top" />
      <Handle id="right-target" type="target" position={Position.Right} className="process-node__handle process-node__handle--target process-node__handle--right" />
      <Handle id="bottom-target" type="target" position={Position.Bottom} className="process-node__handle process-node__handle--target process-node__handle--bottom" />
      <Handle id="left-target" type="target" position={Position.Left} className="process-node__handle process-node__handle--target process-node__handle--left" />
    </div>
  );
}

const nodeTypes = {
  processBlock: ProjectBlockNode,
};

function SummaryCard(props: { label: string; value: string | number }) {
  return (
    <div className="system-details-stat">
      <span>{props.label}</span>
      <strong>{props.value}</strong>
    </div>
  );
}

function Checklist(props: {
  options: Array<{ value: string; label: string }>;
  selectedIds: string[];
  onChange: (ids: string[]) => void;
}) {
  const selected = new Set(props.selectedIds);

  return (
    <div className="reference-checklist">
      {props.options.length > 0 ? (
        props.options.map((option) => (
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
        ))
      ) : (
        <div className="empty-state compact">
          <span>Нет доступных систем</span>
        </div>
      )}
    </div>
  );
}

function OverviewTab({ project }: { project: Project }) {
  const updateProjectName = useAppStore((state) => state.updateProjectName);
  const updateProjectDescription = useAppStore((state) => state.updateProjectDescription);

  return (
    <div className="system-editor-card">
      <div className="system-editor-card__header">
        <div>
          <div className="eyebrow">Обзор</div>
          <h3>{project.name}</h3>
          <p className="subtle">Точка входа для аналитика, который смотрит на проект целиком, а не только на отдельные системы.</p>
        </div>
      </div>
      <div className="field-grid">
        <label className="field-block field-block--full">
          <span>Название проекта</span>
          <input type="text" value={project.name} onChange={(event) => updateProjectName(event.target.value)} />
        </label>
        <label className="field-block field-block--full">
          <span>Описание проекта</span>
          <textarea rows={5} value={project.description} onChange={(event) => updateProjectDescription(event.target.value)} />
        </label>
        <SummaryCard label="Систем" value={project.systems.length} />
        <SummaryCard label="Связей" value={project.relations.length} />
        <SummaryCard label="Процессов" value={project.processes.length} />
        <SummaryCard label="Заметок" value={project.notes.length} />
      </div>
    </div>
  );
}

function NotesTab({ project }: { project: Project }) {
  const createProjectNote = useAppStore((state) => state.createProjectNote);
  const editProjectNote = useAppStore((state) => state.editProjectNote);
  const removeProjectNote = useAppStore((state) => state.removeProjectNote);
  const [selectedId, setSelectedId] = useState<string | null>(project.notes[0]?.id ?? null);

  useEffect(() => {
    if (!project.notes.some((note) => note.id === selectedId)) {
      setSelectedId(project.notes[0]?.id ?? null);
    }
  }, [project.notes, selectedId]);

  const selectedNote = project.notes.find((note) => note.id === selectedId) ?? null;

  return (
    <div className="system-editor-layout">
      <section className="system-editor-card">
        <div className="system-editor-card__header">
          <div>
            <div className="eyebrow">Список</div>
            <h3>Проектные заметки</h3>
            <p className="subtle">Здесь хранятся аналитические наблюдения, пометки и рабочие выводы по всему проекту.</p>
          </div>
          <button
            type="button"
            className="primary"
            onClick={() => {
              void createProjectNote().then((id) => {
                if (id) {
                  setSelectedId(id);
                }
              });
            }}
          >
            Добавить
          </button>
        </div>
        <div className="entity-list">
          {project.notes.length > 0 ? (
            project.notes.map((note) => (
              <button key={note.id} type="button" className={selectedId === note.id ? 'entity-list-item active' : 'entity-list-item'} onClick={() => setSelectedId(note.id)}>
                <strong>{note.name}</strong>
                <span>{note.tags.length > 0 ? note.tags.join(', ') : 'Без тегов'}</span>
              </button>
            ))
          ) : (
            <div className="empty-state">
              <strong>Заметок пока нет</strong>
              <span>Добавьте свои выводы и привяжите их к проекту целиком.</span>
            </div>
          )}
        </div>
      </section>

      <section className="system-editor-card">
        {selectedNote ? (
          <>
            <div className="system-editor-card__header">
              <div>
                <div className="eyebrow">Редактор</div>
                <h3>{selectedNote.name}</h3>
              </div>
              <button
                type="button"
                className="danger"
                onClick={() => {
                  if (window.confirm('Удалить проектную заметку?')) {
                    removeProjectNote(selectedNote.id);
                  }
                }}
              >
                Удалить
              </button>
            </div>
            <div className="field-grid">
              <label className="field-block">
                <span>Название</span>
                <input type="text" value={selectedNote.name} onChange={(event) => editProjectNote(selectedNote.id, { name: event.target.value })} />
              </label>
              <label className="field-block">
                <span>Теги</span>
                <input
                  type="text"
                  value={selectedNote.tags.join(', ')}
                  onChange={(event) =>
                    editProjectNote(selectedNote.id, {
                      tags: parseList(event.target.value),
                    })
                  }
                />
              </label>
              <label className="field-block field-block--full">
                <span>Содержание</span>
                <textarea rows={16} value={selectedNote.description} onChange={(event) => editProjectNote(selectedNote.id, { description: event.target.value })} />
              </label>
            </div>
          </>
        ) : (
          <div className="empty-state">
            <strong>Нечего редактировать</strong>
            <span>Создайте заметку или выберите уже существующую.</span>
          </div>
        )}
      </section>
    </div>
  );
}

function ProcessBoard(props: {
  process: BusinessProcess;
  selectedBlockId: string | null;
  linkDraftSourceBlockId: string | null;
  onSelectBlock: (blockId: string | null) => void;
  onBeginLinkDraft: (blockId: string) => void;
  onCompleteLinkDraft: (sourceBlockId: string, targetBlockId: string) => void;
  onCancelLinkDraft: () => void;
  onCreateLink: (sourceBlockId: string, targetBlockId: string) => void;
  onCreateBlock: (position: { x: number; y: number }) => void;
  onDeleteBlock: (blockId: string) => void;
  onUpdateBlockPosition: (blockId: string, position: { x: number; y: number }) => void;
}) {
  const boardRef = useRef<HTMLDivElement | null>(null);
  const [cursorPosition, setCursorPosition] = useState<{ x: number; y: number } | null>(null);
  const [draftStartPoint, setDraftStartPoint] = useState<{ x: number; y: number } | null>(null);
  const [menuState, setMenuState] = useState<
    | {
        kind: 'node';
        blockId: string;
        x: number;
        y: number;
        sourceHandleId: 'top' | 'right' | 'bottom' | 'left';
      }
    | {
        kind: 'pane';
        x: number;
        y: number;
      }
    | null
  >(null);
  const [nodes, setNodes, onNodesChange] = useNodesState<ProcessBlockNode>(toProcessNodes(props.process.blocks, props.selectedBlockId));

  useEffect(() => {
    setNodes(toProcessNodes(props.process.blocks, props.selectedBlockId));
  }, [props.process.blocks, props.selectedBlockId, setNodes]);

  const edges = useMemo(() => toProcessEdges(props.process.links, props.process.blocks, null), [props.process.links, props.process.blocks]);

  useEffect(() => {
    if (!props.linkDraftSourceBlockId) {
      setDraftStartPoint(null);
      setCursorPosition(null);
    }
  }, [props.linkDraftSourceBlockId]);

  return (
    <div className="process-board" ref={boardRef}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        nodeTypes={nodeTypes}
        connectionMode={ConnectionMode.Loose}
        fitView
        onNodeClick={(_, node) => {
          if (props.linkDraftSourceBlockId && props.linkDraftSourceBlockId !== node.id) {
            props.onCompleteLinkDraft(props.linkDraftSourceBlockId, node.id);
            props.onCancelLinkDraft();
            return;
          }

          props.onSelectBlock(node.id);
        }}
        onNodeContextMenu={(event, node) => {
          event.preventDefault();
          event.stopPropagation();
          const rect = boardRef.current?.getBoundingClientRect();
          const block = props.process.blocks.find((item) => item.id === node.id) ?? null;
          const width = block?.width ?? 200;
          const height = block?.height ?? 120;
          const left = block?.position?.x ?? 0;
          const top = block?.position?.y ?? 0;
          setMenuState({
            kind: 'node',
            blockId: node.id,
            x: rect ? event.clientX - rect.left : event.clientX,
            y: rect ? event.clientY - rect.top : event.clientY,
            sourceHandleId: getHandleIdFromPoint(
              {
                left,
                top,
                width,
                height,
              } as DOMRect,
              {
                x: rect ? event.clientX - rect.left : event.clientX,
                y: rect ? event.clientY - rect.top : event.clientY,
              },
            ),
          });
        }}
        onPaneClick={() => {
          setMenuState(null);
          props.onCancelLinkDraft();
          props.onSelectBlock(null);
          setCursorPosition(null);
          setDraftStartPoint(null);
        }}
        onPaneMouseMove={(event) => {
          if (!props.linkDraftSourceBlockId) {
            return;
          }

          const rect = boardRef.current?.getBoundingClientRect();
          if (!rect) {
            return;
          }

          setCursorPosition({
            x: event.clientX - rect.left,
            y: event.clientY - rect.top,
          });
        }}
        onPaneContextMenu={(event) => {
          event.preventDefault();
          event.stopPropagation();
          const rect = boardRef.current?.getBoundingClientRect();
          setMenuState({
            kind: 'pane',
            x: rect ? event.clientX - rect.left : event.clientX,
            y: rect ? event.clientY - rect.top : event.clientY,
          });
        }}
        onNodeDragStop={(_, node) => props.onUpdateBlockPosition(node.id, node.position)}
        onConnect={(connection) => {
          if (connection.source && connection.target) {
            props.onCreateLink(connection.source, connection.target);
          }
        }}
        nodesDraggable
        elementsSelectable
      >
        <Controls />
        <Background gap={18} size={1} />
      </ReactFlow>
      {props.linkDraftSourceBlockId && draftStartPoint && cursorPosition ? (
        <svg className="process-draft-edge" aria-hidden="true">
          <line
            x1={draftStartPoint.x}
            y1={draftStartPoint.y}
            x2={cursorPosition.x}
            y2={cursorPosition.y}
            className="process-draft-edge__line"
          />
        </svg>
      ) : null}
      {menuState ? (
        <div className="process-board__menu" style={{ left: menuState.x, top: menuState.y }} onClick={(event) => event.stopPropagation()}>
          {menuState.kind === 'node' ? (
            <>
              <button
                type="button"
                className="process-board__menu-item"
                onClick={() => {
                  const block = props.process.blocks.find((item) => item.id === menuState.blockId) ?? null;
                  if (block) {
                    const width = block.width ?? 200;
                    const height = block.height ?? 120;
                    const left = block.position?.x ?? 0;
                    const top = block.position?.y ?? 0;
                    const centerX = left + width / 2;
                    const centerY = top + height / 2;
                    setDraftStartPoint(
                      menuState.sourceHandleId === 'top'
                        ? { x: centerX, y: top }
                        : menuState.sourceHandleId === 'right'
                          ? { x: left + width, y: centerY }
                          : menuState.sourceHandleId === 'bottom'
                            ? { x: centerX, y: top + height }
                            : { x: left, y: centerY },
                    );
                  }
                  props.onBeginLinkDraft(menuState.blockId);
                  setCursorPosition(null);
                  setMenuState(null);
                }}
              >
                Начать связь
              </button>
              <button
                type="button"
                className="process-board__menu-item"
                onClick={() => {
                  props.onSelectBlock(menuState.blockId);
                  setMenuState(null);
                }}
              >
                Выбрать блок
              </button>
              <button
                type="button"
                className="process-board__menu-item process-board__menu-item--danger"
                onClick={() => {
                  if (window.confirm('Удалить блок процесса?')) {
                    props.onDeleteBlock(menuState.blockId);
                    setMenuState(null);
                  }
                }}
              >
                Удалить блок
              </button>
            </>
          ) : (
            <button
              type="button"
              className="process-board__menu-item"
              onClick={() => {
                props.onCreateBlock({ x: menuState.x, y: menuState.y });
                setMenuState(null);
              }}
            >
              Добавить блок
            </button>
          )}
        </div>
      ) : null}
    </div>
  );
}

function ProcessesTab({ project }: { project: Project }) {
  const createBusinessProcess = useAppStore((state) => state.createBusinessProcess);
  const editBusinessProcess = useAppStore((state) => state.editBusinessProcess);
  const removeBusinessProcess = useAppStore((state) => state.removeBusinessProcess);
  const createProcessNote = useAppStore((state) => state.createProcessNote);
  const editProcessNote = useAppStore((state) => state.editProcessNote);
  const removeProcessNote = useAppStore((state) => state.removeProcessNote);
  const createProcessBlock = useAppStore((state) => state.createProcessBlock);
  const editProcessBlock = useAppStore((state) => state.editProcessBlock);
  const removeProcessBlock = useAppStore((state) => state.removeProcessBlock);
  const createProcessLink = useAppStore((state) => state.createProcessLink);
  const editProcessLink = useAppStore((state) => state.editProcessLink);
  const removeProcessLink = useAppStore((state) => state.removeProcessLink);
  const [selectedProcessId, setSelectedProcessId] = useState<string | null>(project.processes[0]?.id ?? null);
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null);
  const [selectedLinkId, setSelectedLinkId] = useState<string | null>(null);
  const [selectedProcessNoteId, setSelectedProcessNoteId] = useState<string | null>(null);
  const [linkDraftSourceBlockId, setLinkDraftSourceBlockId] = useState<string | null>(null);
  const selectedLinkNameRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!project.processes.some((process) => process.id === selectedProcessId)) {
      setSelectedProcessId(project.processes[0]?.id ?? null);
    }
  }, [project.processes, selectedProcessId]);

  const selectedProcess = project.processes.find((process) => process.id === selectedProcessId) ?? null;

  useEffect(() => {
    if (!selectedProcess?.blocks.some((block) => block.id === selectedBlockId)) {
      setSelectedBlockId(selectedProcess?.blocks[0]?.id ?? null);
    }
  }, [selectedProcess, selectedBlockId]);

  useEffect(() => {
    if (!selectedProcess?.links.some((link) => link.id === selectedLinkId)) {
      setSelectedLinkId(selectedProcess?.links[0]?.id ?? null);
    }
  }, [selectedProcess, selectedLinkId]);

  useEffect(() => {
    if (!selectedProcess?.blocks.some((block) => block.id === linkDraftSourceBlockId)) {
      setLinkDraftSourceBlockId(null);
    }
  }, [selectedProcess, linkDraftSourceBlockId]);

  useEffect(() => {
    if (!selectedProcess?.notes.some((note) => note.id === selectedProcessNoteId)) {
      setSelectedProcessNoteId(selectedProcess?.notes[0]?.id ?? null);
    }
  }, [selectedProcess, selectedProcessNoteId]);

  const systemOptions = project.systems.map((system) => ({ value: system.id, label: system.name }));
  const selectedBlock = selectedProcess?.blocks.find((block) => block.id === selectedBlockId) ?? null;
  const linkOptions = selectedProcess?.links ?? [];
  const selectedLink = selectedProcess?.links.find((link) => link.id === selectedLinkId) ?? null;
  const selectedProcessNote = selectedProcess?.notes.find((note) => note.id === selectedProcessNoteId) ?? null;
  const processNotes = selectedProcess?.notes ?? [];

  useEffect(() => {
    if (selectedLink) {
      selectedLinkNameRef.current?.focus();
      selectedLinkNameRef.current?.select();
    }
  }, [selectedLinkId]);

  return (
    <div className="process-workspace">
      <section className="system-editor-card process-workspace__list">
        <div className="system-editor-card__header">
          <div>
            <div className="eyebrow">Список</div>
            <h3>Бизнес-процессы</h3>
          </div>
          <button
            type="button"
            className="primary"
            onClick={() => {
              void createBusinessProcess().then((id) => {
                if (id) {
                  setSelectedProcessId(id);
                }
              });
            }}
          >
            Добавить
          </button>
        </div>
        <div className="entity-list">
          {project.processes.length > 0 ? (
            project.processes.map((process) => (
              <button
                key={process.id}
                type="button"
                className={selectedProcessId === process.id ? 'entity-list-item active' : 'entity-list-item'}
                onClick={() => {
                  setSelectedProcessId(process.id);
                  setSelectedBlockId(process.blocks[0]?.id ?? null);
                }}
              >
                <strong>{process.name}</strong>
                <span>{process.blocks.length} блоков · {process.links.length} связей</span>
              </button>
            ))
          ) : (
            <div className="empty-state">
              <strong>Процессов пока нет</strong>
              <span>Создайте первый процесс, чтобы описать реальный бизнес-поток.</span>
            </div>
          )}
        </div>
      </section>

      <section className="process-workspace__board">
        {selectedProcess ? (
          <div className="system-editor-card process-board-shell">
            <div className="system-editor-card__header">
              <div>
                <div className="eyebrow">Карта процесса</div>
                <h3>{selectedProcess.name}</h3>
              </div>
              <button
                type="button"
                className="primary"
                onClick={() => {
                  void createProcessBlock(selectedProcess.id, {
                    title: 'Новый блок',
                    position: {
                      x: 120 + selectedProcess.blocks.length * 40,
                      y: 120 + selectedProcess.blocks.length * 24,
                    },
                  }).then((id) => {
                    if (id) {
                      setSelectedBlockId(id);
                    }
                  });
                }}
              >
                Добавить блок
              </button>
            </div>
            <ReactFlowProvider>
              <ProcessBoard
                process={selectedProcess}
                selectedBlockId={selectedBlockId}
                linkDraftSourceBlockId={linkDraftSourceBlockId}
                onSelectBlock={setSelectedBlockId}
                onBeginLinkDraft={setLinkDraftSourceBlockId}
                onCompleteLinkDraft={(sourceBlockId, targetBlockId) => {
                  void createProcessLink(selectedProcess.id, {
                    sourceBlockId,
                    targetBlockId,
                    label: '',
                    description: '',
                    kind: 'flow',
                  });
                }}
                onCancelLinkDraft={() => setLinkDraftSourceBlockId(null)}
                onCreateLink={(sourceBlockId, targetBlockId) => {
                  void createProcessLink(selectedProcess.id, {
                    sourceBlockId,
                    targetBlockId,
                    label: '',
                    description: '',
                    kind: 'flow',
                  });
                }}
                onCreateBlock={(position) => {
                  void createProcessBlock(selectedProcess.id, {
                    title: 'Новый блок',
                    position,
                  });
                }}
                onDeleteBlock={(blockId) => {
                  removeProcessBlock(selectedProcess.id, blockId);
                }}
                onUpdateBlockPosition={(blockId, position) => {
                  editProcessBlock(selectedProcess.id, blockId, { position });
                }}
              />
            </ReactFlowProvider>
          </div>
        ) : (
          <div className="empty-state process-board-empty">
            <strong>Выберите процесс</strong>
            <span>Схема процесса появится здесь, как только вы выберете или создадите процесс.</span>
          </div>
        )}
      </section>

      <aside className="system-editor-card process-workspace__inspector">
        {selectedProcess ? (
          <>
            <div className="system-editor-card__header">
              <div>
                <div className="eyebrow">Редактор</div>
                <h3>{selectedProcess.name}</h3>
              </div>
              <button
                type="button"
                className="danger"
                onClick={() => {
                  if (window.confirm('Удалить процесс?')) {
                    removeBusinessProcess(selectedProcess.id);
                  }
                }}
              >
                Удалить
              </button>
            </div>
            <div className="field-grid">
              <label className="field-block field-block--full">
                <span>Название</span>
                <input type="text" value={selectedProcess.name} onChange={(event) => editBusinessProcess(selectedProcess.id, { name: event.target.value })} />
              </label>
              <label className="field-block field-block--full">
                <span>Описание</span>
                <textarea rows={5} value={selectedProcess.description} onChange={(event) => editBusinessProcess(selectedProcess.id, { description: event.target.value })} />
              </label>
              <label className="field-block field-block--full">
                <span>Связанные системы</span>
                <Checklist
                  options={systemOptions}
                  selectedIds={selectedProcess.relatedSystemIds}
                  onChange={(ids) => editBusinessProcess(selectedProcess.id, { relatedSystemIds: ids })}
                />
              </label>
              <label className="field-block field-block--full">
                <span>Быстрый список связей</span>
                <textarea rows={3} value={selectedProcess.relatedSystemIds.join('\n')} onChange={(event) => editBusinessProcess(selectedProcess.id, { relatedSystemIds: parseList(event.target.value) })} />
              </label>
            </div>

            <div className="process-links-list">
              <div className="eyebrow">Связи между блоками</div>
              {linkOptions.length > 0 ? (
                linkOptions.map((link) => (
                  <div
                    key={link.id}
                    className="process-links-list__item"
                    onClick={() => setSelectedLinkId(link.id)}
                    onDoubleClick={() => {
                      setSelectedLinkId(link.id);
                      window.setTimeout(() => {
                        selectedLinkNameRef.current?.focus();
                        selectedLinkNameRef.current?.select();
                      }, 0);
                    }}
                  >
                    <span>
                      {link.label || 'Без названия'} · {link.kind}
                    </span>
                    <button type="button" className="ghost" onClick={() => removeProcessLink(selectedProcess.id, link.id)}>
                      Удалить
                    </button>
                  </div>
                ))
              ) : (
                <div className="empty-state compact">
                  <span>Пока нет связей между блоками</span>
                </div>
              )}
            </div>

            {selectedLink ? (
              <div className="process-link-inspector">
                <div className="eyebrow">Связь</div>
                <h4>{selectedLink.label || 'Без названия'}</h4>
                <label className="field-block">
                  <span>Название</span>
                  <input
                    ref={selectedLinkNameRef}
                    type="text"
                    value={selectedLink.label}
                    onChange={(event) => editProcessLink(selectedProcess.id, selectedLink.id, { label: event.target.value })}
                  />
                </label>
                <label className="field-block">
                  <span>Тип</span>
                  <select
                    value={selectedLink.kind}
                    onChange={(event) => editProcessLink(selectedProcess.id, selectedLink.id, { kind: event.target.value as BusinessProcess['links'][number]['kind'] })}
                  >
                    <option value="flow">Поток</option>
                    <option value="decision">Решение</option>
                    <option value="handoff">Передача</option>
                    <option value="manual">Ручная</option>
                  </select>
                </label>
                <label className="field-block field-block--full">
                  <span>Описание</span>
                  <textarea
                    rows={4}
                    value={selectedLink.description}
                    onChange={(event) => editProcessLink(selectedProcess.id, selectedLink.id, { description: event.target.value })}
                  />
                </label>
                <div className="process-link-inspector__meta">
                  <span>{selectedLink.sourceBlockId}</span>
                  <span>→</span>
                  <span>{selectedLink.targetBlockId}</span>
                </div>
              </div>
            ) : null}

            <div className="process-notes-list">
              <div className="system-editor-card__header">
                <div>
                  <div className="eyebrow">Заметки</div>
                  <h4>Заметки процесса</h4>
                </div>
                <button
                  type="button"
                  className="primary"
                  onClick={() => {
                    void createProcessNote(selectedProcess.id).then((id) => {
                      if (id) {
                        setSelectedProcessNoteId(id);
                      }
                    });
                  }}
                >
                  Добавить
                </button>
              </div>
              {processNotes.length > 0 ? (
                <div className="entity-list">
                  {processNotes.map((note) => (
                    <button
                      key={note.id}
                      type="button"
                      className={selectedProcessNoteId === note.id ? 'entity-list-item active' : 'entity-list-item'}
                      onClick={() => setSelectedProcessNoteId(note.id)}
                    >
                      <strong>{note.name}</strong>
                      <span>{note.tags.length > 0 ? note.tags.join(', ') : 'Без тегов'}</span>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="empty-state compact">
                  <span>Пока нет заметок процесса</span>
                </div>
              )}
              {selectedProcessNote ? (
                <div className="process-note-inspector">
                  <label className="field-block">
                    <span>Название</span>
                    <input
                      type="text"
                      value={selectedProcessNote.name}
                      onChange={(event) => editProcessNote(selectedProcess.id, selectedProcessNote.id, { name: event.target.value })}
                    />
                  </label>
                  <label className="field-block">
                    <span>Теги</span>
                    <input
                      type="text"
                      value={formatList(selectedProcessNote.tags)}
                      onChange={(event) => editProcessNote(selectedProcess.id, selectedProcessNote.id, { tags: parseList(event.target.value) })}
                    />
                  </label>
                  <label className="field-block field-block--full">
                    <span>Содержание</span>
                    <textarea
                      rows={6}
                      value={selectedProcessNote.description}
                      onChange={(event) => editProcessNote(selectedProcess.id, selectedProcessNote.id, { description: event.target.value })}
                    />
                  </label>
                  <button
                    type="button"
                    className="danger"
                    onClick={() => {
                      if (window.confirm('Удалить заметку процесса?')) {
                        removeProcessNote(selectedProcess.id, selectedProcessNote.id);
                        setSelectedProcessNoteId(null);
                      }
                    }}
                  >
                    Удалить заметку
                  </button>
                </div>
              ) : null}
            </div>

            {selectedBlock ? (
              <div className="process-block-inspector">
                <div className="eyebrow">Блок</div>
                <h4>{selectedBlock.title}</h4>
                <label className="field-block">
                  <span>Название</span>
                  <input type="text" value={selectedBlock.title} onChange={(event) => editProcessBlock(selectedProcess.id, selectedBlock.id, { title: event.target.value })} />
                </label>
                <label className="field-block">
                  <span>Тип</span>
                  <select value={selectedBlock.kind} onChange={(event) => editProcessBlock(selectedProcess.id, selectedBlock.id, { kind: event.target.value as ProcessBlock['kind'] })}>
                    {blockKinds.map((kind) => (
                      <option key={kind} value={kind}>
                        {getBlockKindLabel(kind)}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field-block field-block--full">
                  <span>Содержание</span>
                  <textarea rows={6} value={selectedBlock.content} onChange={(event) => editProcessBlock(selectedProcess.id, selectedBlock.id, { content: event.target.value })} />
                </label>
                <label className="field-block field-block--full">
                  <span>Теги</span>
                  <input type="text" value={formatList(selectedBlock.tags)} onChange={(event) => editProcessBlock(selectedProcess.id, selectedBlock.id, { tags: parseList(event.target.value) })} />
                </label>
                <label className="field-block field-block--full">
                  <span>Связанные системы</span>
                  <Checklist
                    options={systemOptions}
                    selectedIds={selectedBlock.relatedSystemIds}
                    onChange={(ids) => editProcessBlock(selectedProcess.id, selectedBlock.id, { relatedSystemIds: ids })}
                  />
                </label>
                <button
                  type="button"
                  className="danger"
                  onClick={() => {
                    if (window.confirm('Удалить блок?')) {
                      removeProcessBlock(selectedProcess.id, selectedBlock.id);
                      setSelectedBlockId(null);
                    }
                  }}
                >
                  Удалить блок
                </button>
              </div>
            ) : (
              <div className="empty-state compact">
                <span>Выберите блок на схеме, чтобы редактировать его свойства.</span>
              </div>
            )}
          </>
        ) : (
          <div className="empty-state">
            <strong>Нечего редактировать</strong>
            <span>Создайте процесс, чтобы начать наполнять карту бизнес-потока.</span>
          </div>
        )}
      </aside>
    </div>
  );
}

export function ProjectAnalysisView({ project }: { project: Project }) {
  const [activeTab, setActiveTab] = useState<WorkspaceTabId>('overview');
  const openLandscapeTab = useAppStore((state) => state.openLandscapeTab);

  return (
    <div className="project-analysis">
      <div className="project-analysis__header">
        <div>
          <div className="eyebrow">Аналитическое пространство</div>
          <h2>{project.name}</h2>
        </div>
        <button type="button" className="ghost" onClick={openLandscapeTab}>
          Перейти к карте
        </button>
      </div>

      <div className="project-analysis__tabs" role="tablist" aria-label="Рабочие разделы аналитики проекта">
        {TAB_ITEMS.map((tab) => (
          <button key={tab.id} type="button" className={activeTab === tab.id ? 'project-analysis__tab active' : 'project-analysis__tab'} onClick={() => setActiveTab(tab.id)} role="tab">
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'overview' ? <OverviewTab project={project} /> : null}
      {activeTab === 'processes' ? <ProcessesTab project={project} /> : null}
      {activeTab === 'notes' ? <NotesTab project={project} /> : null}
    </div>
  );
}
