const test = require('node:test');
const assert = require('node:assert/strict');

const {
  buildProject,
  addSystem,
  addProjectNote,
  addBusinessProcess,
  addProcessNote,
  createApplicationCommandDispatcher,
  McpCommandAdapter,
  getDefaultTabs,
  LANDSCAPE_TAB_ID,
} = require('../dist/electron/shared');

function createHost(initialProject = buildProject({ name: 'Test project' })) {
  let state = {
    currentProject: initialProject,
    currentProjectPath: null,
    selectedSystemId: null,
    selectedSystemIds: [],
    selectedRelationId: null,
    tabs: getDefaultTabs(),
    activeTabId: LANDSCAPE_TAB_ID,
    systemTabs: {},
    isDirty: false,
  };

  return {
    getState: () => state,
    applyState: (patch) => {
      state = {
        ...state,
        ...patch,
      };
    },
    loadProject: async () => initialProject,
    saveProject: async () => undefined,
  };
}

test('dispatcher creates system through typed command path', async () => {
  const host = createHost();
  const dispatcher = createApplicationCommandDispatcher(host);

  const result = await dispatcher.execute({
    type: 'createSystem',
    payload: {
      name: 'Order Service',
      type: 'backend',
      description: 'Handles orders',
    },
  });

  assert.equal(result.success, true);
  assert.equal(host.getState().currentProject.systems.length, 1);
  assert.equal(host.getState().currentProject.systems[0].name, 'Order Service');
  assert.equal(host.getState().selectedSystemId, host.getState().currentProject.systems[0].id);
  assert.equal(host.getState().isDirty, true);
});

test('dispatcher creates relation with canvas-friendly defaults', async () => {
  const host = createHost();
  const dispatcher = createApplicationCommandDispatcher(host);

  await dispatcher.execute({
    type: 'createSystem',
    payload: {
      name: 'Source',
      type: 'backend',
    },
  });
  await dispatcher.execute({
    type: 'createSystem',
    payload: {
      name: 'Target',
      type: 'backend',
    },
  });

  const [source, target] = host.getState().currentProject.systems;
  const result = await dispatcher.execute({
    type: 'createRelation',
    payload: {
      sourceSystemId: source.id,
      targetSystemId: target.id,
      sourceHandleId: 'right',
      targetHandleId: 'left',
    },
  });

  assert.equal(result.success, true);
  const relation = host.getState().currentProject.relations[0];
  assert.equal(relation.name, 'Новая связь');
  assert.equal(relation.type, 'manual');
  assert.equal(relation.direction, 'forward');
  assert.equal(relation.sourceHandleId, 'right');
  assert.equal(relation.targetHandleId, 'left');
});

test('dispatcher allows empty relation names during editing', async () => {
  const host = createHost();
  const dispatcher = createApplicationCommandDispatcher(host);

  await dispatcher.execute({
    type: 'createSystem',
    payload: {
      name: 'Source',
      type: 'backend',
    },
  });
  await dispatcher.execute({
    type: 'createSystem',
    payload: {
      name: 'Target',
      type: 'backend',
    },
  });

  const [source, target] = host.getState().currentProject.systems;
  const createResult = await dispatcher.execute({
    type: 'createRelation',
    payload: {
      sourceSystemId: source.id,
      targetSystemId: target.id,
    },
  });

  assert.equal(createResult.success, true);
  const relationId = host.getState().currentProject.relations[0].id;

  const updateResult = await dispatcher.execute({
    type: 'updateRelation',
    payload: {
      relationId,
      changes: {
        name: '',
      },
    },
  });

  assert.equal(updateResult.success, true);
  assert.equal(host.getState().currentProject.relations[0].name, '');
});

test('dispatcher keeps workspace tabs consistent when deleting system', async () => {
  const host = createHost();
  const dispatcher = createApplicationCommandDispatcher(host);

  const createResult = await dispatcher.execute({
    type: 'createSystem',
    payload: {
      name: 'Billing',
      type: 'backend',
    },
  });

  assert.equal(createResult.success, true);

  const systemId = host.getState().currentProject.systems[0].id;

  await dispatcher.execute({
    type: 'openSystemTab',
    payload: {
      systemId,
      tab: 'overview',
    },
  });

  const deleteResult = await dispatcher.execute({
    type: 'deleteSystem',
    payload: {
      systemId,
    },
  });

  assert.equal(deleteResult.success, true);
  assert.equal(host.getState().currentProject.systems.length, 0);
  assert.equal(host.getState().activeTabId, LANDSCAPE_TAB_ID);
  assert.deepEqual(host.getState().tabs.map((tab) => tab.id), [LANDSCAPE_TAB_ID]);
});

test('dispatcher manages project analysis workspace entities', async () => {
  const host = createHost();
  const dispatcher = createApplicationCommandDispatcher(host);

  const noteResult = await dispatcher.execute({
    type: 'addProjectNote',
    payload: {
      name: 'Аналитическая заметка',
      description: 'Фиксация бизнес-рисков',
      tags: ['analysis'],
    },
  });

  assert.equal(noteResult.success, true);
  assert.equal(host.getState().currentProject.notes.length, 1);

  const processResult = await dispatcher.execute({
    type: 'addBusinessProcess',
    payload: {
      name: 'Обработка заявки',
      description: 'Основной поток по заявке клиента',
    },
  });

  assert.equal(processResult.success, true);
  const processId = host.getState().currentProject.processes[0].id;

  const processNoteResult = await dispatcher.execute({
    type: 'addProcessNote',
    payload: {
      processId,
      name: 'Риск согласования',
      description: 'Требуется ручная проверка',
      tags: ['risk'],
    },
  });

  assert.equal(processNoteResult.success, true);
  assert.equal(host.getState().currentProject.processes[0].notes.length, 1);

  const blockResult = await dispatcher.execute({
    type: 'addProcessBlock',
    payload: {
      processId,
      title: 'Проверка данных',
      kind: 'step',
      position: { x: 120, y: 120 },
    },
  });

  assert.equal(blockResult.success, true);
  const blockId = host.getState().currentProject.processes[0].blocks[0].id;

  const secondBlockResult = await dispatcher.execute({
    type: 'addProcessBlock',
    payload: {
      processId,
      title: 'Решение',
      kind: 'decision',
      position: { x: 360, y: 120 },
    },
  });

  assert.equal(secondBlockResult.success, true);
  const secondBlockId = host.getState().currentProject.processes[0].blocks[1].id;

  const linkResult = await dispatcher.execute({
    type: 'addProcessLink',
    payload: {
      processId,
      sourceBlockId: blockId,
      targetBlockId: secondBlockId,
      kind: 'flow',
      label: 'переход',
    },
  });

  assert.equal(linkResult.success, true);
  assert.equal(host.getState().currentProject.processes[0].links.length, 1);

  const workspaceResult = await dispatcher.execute({
    type: 'openProjectWorkspaceTab',
    payload: {},
  });

  assert.equal(workspaceResult.success, true);
  assert.equal(host.getState().tabs.some((tab) => tab.type === 'project'), true);
  assert.equal(host.getState().activeTabId, 'project');
});

test('mcp adapter maps tool operation to application command', async () => {
  const host = createHost();
  const dispatcher = createApplicationCommandDispatcher(host);
  const adapter = new McpCommandAdapter(host, dispatcher);

  const createSource = await adapter.executeTool('create_system', {
    name: 'API Gateway',
    type: 'backend',
  });
  const createTarget = await adapter.executeTool('create_system', {
    name: 'Payments DB',
    type: 'database',
  });

  assert.equal(createSource.success, true);
  assert.equal(createTarget.success, true);

  const [source, target] = host.getState().currentProject.systems;
  const relationResult = await adapter.executeTool('create_relation', {
    name: 'Uses database',
    sourceSystemId: source.id,
    targetSystemId: target.id,
    type: 'db',
  });

  assert.equal(relationResult.success, true);
  assert.equal(relationResult.commandType, 'createRelation');
  assert.equal(host.getState().currentProject.relations.length, 1);
});

test('mcp adapter returns structured validation errors', async () => {
  const host = createHost();
  const dispatcher = createApplicationCommandDispatcher(host);
  const adapter = new McpCommandAdapter(host, dispatcher);

  const result = await adapter.executeTool('create_system', {
    type: 'backend',
  });

  assert.equal(result.success, false);
  assert.equal(result.code, 'validation_error');
  assert.ok(result.errors.length > 0);
});

test('mcp adapter reads project state through query tools', async () => {
  let project = buildProject({ name: 'Query project' });
  project = addSystem(project, { name: 'Gateway', type: 'backend' });
  project = addProjectNote(project, { name: 'Аналитическая заметка', tags: ['analysis'] });
  project = addBusinessProcess(project, {
    name: 'Обработка запроса',
    description: 'Ручной поток',
    relatedSystemIds: [project.systems[0].id],
  });
  project = addProcessNote(project, project.processes[0].id, {
    name: 'Комментарий',
    description: 'Ручная проверка',
  }).project;
  const host = createHost(project);
  const dispatcher = createApplicationCommandDispatcher(host);
  const adapter = new McpCommandAdapter(host, dispatcher);

  const summary = await adapter.executeTool('get_project_summary', {});
  const systems = await adapter.executeTool('list_systems', {});
  const processes = await adapter.executeTool('list_business_processes', {});
  const processNotes = await adapter.executeTool('list_process_notes', {});

  assert.equal(summary.success, true);
  assert.equal(summary.data.systemCount, 1);
  assert.equal(systems.success, true);
  assert.equal(systems.data.length, 1);
  assert.equal(processes.success, true);
  assert.equal(processes.data.length, 1);
  assert.equal(processNotes.success, true);
  assert.equal(processNotes.data.length, 1);
});
