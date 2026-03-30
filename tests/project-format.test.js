const test = require('node:test');
const assert = require('node:assert/strict');

const {
  FileProjectRepository,
  addApiEndpointToSystem,
  addBusinessProcess,
  addConfigEntryToSystem,
  addDatabaseToSystem,
  addIntegrationToSystem,
  addJobToSystem,
  addRelation,
  addProjectNote,
  addStoredProcedureToSystem,
  addSystem,
  addSystemDoc,
  addSystemNote,
  buildProject,
  createEmptyProjectFile,
  deleteConfigEntryFromSystem,
  deleteSystem,
  updateSystem,
  updateSystemBackendInfo,
  SUPPORTED_FORMAT_VERSION,
} = require('../dist/electron/shared');

test('creates a valid empty project file', () => {
  const project = buildProject({ name: 'Foundation' });
  const file = createEmptyProjectFile(project);

  assert.equal(file.formatVersion, SUPPORTED_FORMAT_VERSION);
  assert.equal(file.project.name, 'Foundation');
  assert.equal(file.project.systems.length, 0);
});

test('validates a project file', () => {
  const repository = new FileProjectRepository();
  let project = buildProject({ name: 'Test project' });
  project = addSystem(project, { name: 'Payments', type: 'backend', position: { x: 100, y: 120 } });
  project = addSystem(project, { name: 'Billing', type: 'database', position: { x: 420, y: 120 } });
  project = updateSystem(project, project.systems[0].id, {
    owners: ['Команда платежей'],
    environments: ['test', 'prod'],
    repository: { url: 'https://example.local/payments', branch: 'main' },
    runtime: { platform: '.NET 8', framework: 'ASP.NET Core', hosting: 'IIS' },
    deployment: { server: 'srv-pay-01', site: 'PaymentsSite' },
    criticality: 'critical',
    status: 'active',
    lastUpdatedAt: new Date().toISOString(),
  });
  project = updateSystemBackendInfo(project, project.systems[0].id, {
    solutionPath: 'src/Payments.sln',
    techStack: ['.NET 8', 'SQL Server'],
  });
  project = addSystemDoc(project, project.systems[0].id, { title: 'README', content: '# Payments' }).project;
  project = addApiEndpointToSystem(project, project.systems[0].id, {
    name: 'Получить статус',
    method: 'GET',
    route: '/status',
  }).project;
  project = addDatabaseToSystem(project, project.systems[0].id, { name: 'Payments DB' }).project;
  project = addStoredProcedureToSystem(project, project.systems[0].id, { name: 'SyncPayments' }).project;
  project = addJobToSystem(project, project.systems[0].id, { name: 'Nightly sync' }).project;
  project = addConfigEntryToSystem(project, project.systems[0].id, { key: 'PaymentsDb' }).project;
  project = addIntegrationToSystem(project, project.systems[0].id, { name: 'ERP sync' }).project;
  project = addSystemNote(project, project.systems[0].id, { name: 'Note' }).project;
  project = addProjectNote(project, { name: 'Project note' });
  project = addBusinessProcess(project, { name: 'Onboarding flow', relatedSystemIds: [project.systems[0].id] });
  project = addRelation(project, {
    name: 'Uses',
    sourceSystemId: project.systems[0].id,
    targetSystemId: project.systems[1].id,
  });

  const file = createEmptyProjectFile(project);
  const validation = repository.validate(file);

  assert.equal(validation.success, true);
  assert.equal(validation.data.project.name, 'Test project');
  assert.equal(validation.data.project.systems.length, 2);
  assert.equal(validation.data.project.systems[0].docs.length, 1);
  assert.equal(validation.data.project.systems[0].apiEndpoints.length, 1);
  assert.equal(validation.data.project.systems[0].databases.length, 1);
  assert.equal(validation.data.project.systems[0].procedures.length, 1);
  assert.equal(validation.data.project.systems[0].jobs.length, 1);
  assert.equal(validation.data.project.systems[0].configs.length, 1);
  assert.equal(validation.data.project.systems[0].integrations.length, 1);
  assert.equal(validation.data.project.systems[0].notes.length, 1);
  assert.equal(validation.data.project.notes.length, 1);
  assert.equal(validation.data.project.processes.length, 1);
});

test('cleans internal references when deleting config and system entries', () => {
  let project = buildProject({ name: 'Cleanup' });
  project = addSystem(project, { name: 'API', type: 'backend' });
  project = addSystem(project, { name: 'DB', type: 'database' });
  project = addConfigEntryToSystem(project, project.systems[0].id, { key: 'DbConn' }).project;
  project = addDatabaseToSystem(project, project.systems[0].id, {
    name: 'Main DB',
    connectionConfigId: project.systems[0].configs[0].id,
    connectionConfigKey: 'DbConn',
  }).project;
  project = addJobToSystem(project, project.systems[0].id, {
    name: 'Nightly job',
    relatedConfigs: [project.systems[0].configs[0].id],
  }).project;
  project = addIntegrationToSystem(project, project.systems[0].id, {
    name: 'ERP sync',
    targetSystemId: project.systems[1].id,
    targetDisplayName: 'ERP',
    relatedConfigs: [project.systems[0].configs[0].id],
  }).project;

  project = deleteConfigEntryFromSystem(project, project.systems[0].id, project.systems[0].configs[0].id);
  assert.equal(project.systems[0].databases[0].connectionConfigId, '');
  assert.equal(project.systems[0].jobs[0].relatedConfigs.length, 0);
  assert.equal(project.systems[0].integrations[0].relatedConfigs.length, 0);

  project = deleteSystem(project, project.systems[1].id);
  assert.equal(project.systems[0].jobs[0].relatedSystems.length, 0);
  assert.equal(project.systems[0].integrations[0].targetSystemId, '');
  assert.equal(project.systems[0].integrations[0].targetDisplayName, 'ERP');
});
