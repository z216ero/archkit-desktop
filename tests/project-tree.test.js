const test = require('node:test');
const assert = require('node:assert/strict');

const {
  addApiEndpointToSystem,
  addDatabaseToSystem,
  addConfigEntryToSystem,
  addIntegrationToSystem,
  addJobToSystem,
  addBusinessProcess,
  addProjectNote,
  addStoredProcedureToSystem,
  addSystem,
  addSystemDoc,
  addSystemNote,
  buildProject,
  buildProjectTree,
  createProjectTreeViewModel,
} = require('../dist/electron/shared');

function findNode(node, id) {
  if (node.id === id) {
    return node;
  }

  for (const child of node.children) {
    const nested = findNode(child, id);
    if (nested) {
      return nested;
    }
  }

  return null;
}

test('buildProjectTree groups project data into system-centric sections', () => {
  let project = buildProject({ name: 'Explorer demo' });
  project = addSystem(project, { name: 'API Gateway', type: 'backend', position: { x: 0, y: 0 } });
  project = addSystem(project, { name: 'Portal UI', type: 'frontend', position: { x: 1, y: 0 } });
  project = addSystem(project, { name: 'Billing DB', type: 'database', position: { x: 2, y: 0 } });
  project = addSystemDoc(project, project.systems[0].id, { title: 'README', content: '# Gateway' }).project;
  project = addJobToSystem(project, project.systems[0].id, { name: 'Sync job', schedule: '0 * * * *' }).project;
  project = addConfigEntryToSystem(project, project.systems[0].id, { key: 'BILLING_URL', category: 'api' }).project;
  project = addApiEndpointToSystem(project, project.systems[0].id, { name: 'GET /billing', route: '/billing' }).project;
  project = addDatabaseToSystem(project, project.systems[0].id, { name: 'Billing DB', engine: 'postgres' }).project;
  project = addStoredProcedureToSystem(project, project.systems[0].id, { name: 'sync_billing' }).project;
  project = addIntegrationToSystem(project, project.systems[0].id, { name: 'Billing REST', protocol: 'https' }).project;
  project = addSystemNote(project, project.systems[0].id, { name: 'Runbook note' }).project;
  project = addBusinessProcess(project, { name: 'Onboarding flow' });
  project = addProjectNote(project, { name: 'Project note' });

  const tree = buildProjectTree(project);
  const systemsGroup = findNode(tree, 'group:systems');
  const processesGroup = findNode(tree, 'group:processes');
  const notesGroup = findNode(tree, 'group:global-notes');
  const systemNode = findNode(tree, `system:${project.systems[0].id}`);
  const overviewNode = findNode(tree, `system:${project.systems[0].id}:overview`);
  const backendGroup = findNode(tree, `system:${project.systems[0].id}:backend`);
  const apiGroup = findNode(tree, `system:${project.systems[0].id}:api`);
  const databaseGroup = findNode(tree, `system:${project.systems[0].id}:database`);
  const proceduresGroup = findNode(tree, `system:${project.systems[0].id}:procedures`);
  const integrationsGroup = findNode(tree, `system:${project.systems[0].id}:integrations`);
  const jobsGroup = findNode(tree, `system:${project.systems[0].id}:jobs`);
  const configsGroup = findNode(tree, `system:${project.systems[0].id}:configs`);
  const docsGroup = findNode(tree, `system:${project.systems[0].id}:docs`);
  const notesGroupInSystem = findNode(tree, `system:${project.systems[0].id}:notes`);

  assert.equal(tree.label, 'Explorer demo');
  assert.equal(systemsGroup.children.length, 3);
  assert.equal(processesGroup.children[0].type, 'process');
  assert.equal(notesGroup.children[0].type, 'project-note');
  assert.equal(systemNode.children[0].type, 'system-overview');
  assert.equal(overviewNode.label, 'Обзор');
  assert.equal(backendGroup.type, 'system-section');
  assert.equal(apiGroup.children[0].type, 'api-endpoint');
  assert.equal(databaseGroup.children[0].type, 'database');
  assert.equal(proceduresGroup.children[0].type, 'procedure');
  assert.equal(integrationsGroup.children[0].section, 'integrations');
  assert.equal(jobsGroup.children[0].section, 'jobs');
  assert.equal(configsGroup.children[0].section, 'configs');
  assert.equal(docsGroup.children[0].section, 'docs');
  assert.equal(notesGroupInSystem.children[0].type, 'system-note');
  assert.match(integrationsGroup.children[0].searchText, /billing/i);
});

test('createProjectTreeViewModel loads system children lazily', async () => {
  let project = buildProject({ name: 'Explorer demo' });
  project = addSystem(project, { name: 'API Gateway', type: 'backend', position: { x: 0, y: 0 } });
  project = addSystemDoc(project, project.systems[0].id, { title: 'README', content: '# Gateway' }).project;
  project = addApiEndpointToSystem(project, project.systems[0].id, { name: 'GET /billing', route: '/billing' }).project;
  project = addIntegrationToSystem(project, project.systems[0].id, { name: 'Billing REST', protocol: 'https' }).project;

  const tree = createProjectTreeViewModel(project);
  const systemsGroup = findNode(tree, 'group:systems');

  assert.equal(systemsGroup.children.length, 0);
  assert.equal(typeof systemsGroup.loadChildren, 'function');

  const systems = await systemsGroup.loadChildren();
  assert.equal(systems[0].type, 'system');
  assert.equal(systems[0].children.length, 0);

  const systemChildren = await systems[0].loadChildren();
  const apiGroup = systemChildren.find((node) => node.section === 'api');
  const integrationsGroup = systemChildren.find((node) => node.section === 'integrations');
  const docsGroup = systemChildren.find((node) => node.section === 'docs');

  assert.equal(apiGroup.type, 'system-section');
  assert.equal(apiGroup.children.length, 0);
  assert.equal(typeof apiGroup.loadChildren, 'function');
  assert.equal(integrationsGroup.type, 'system-section');
  assert.equal(integrationsGroup.children.length, 0);
  assert.equal(typeof integrationsGroup.loadChildren, 'function');
  assert.equal(docsGroup.type, 'system-section');

  const apiItems = await apiGroup.loadChildren();
  const integrationItems = await integrationsGroup.loadChildren();
  const docsItems = await docsGroup.loadChildren();

  assert.equal(apiItems[0].type, 'api-endpoint');
  assert.equal(integrationItems[0].type, 'integration');
  assert.equal(docsItems[0].type, 'doc');
});
