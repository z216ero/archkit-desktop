const test = require('node:test');
const assert = require('node:assert/strict');

const {
  addConfigEntryToSystem,
  addIntegrationToSystem,
  addJobToSystem,
  addSystem,
  addSystemDoc,
  buildProject,
  buildProjectTree,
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

test('buildProjectTree groups systems and project entities into explorer categories', () => {
  let project = buildProject({ name: 'Explorer demo' });
  project = addSystem(project, { name: 'API Gateway', type: 'backend', position: { x: 0, y: 0 } });
  project = addSystem(project, { name: 'Portal UI', type: 'frontend', position: { x: 1, y: 0 } });
  project = addSystem(project, { name: 'Billing DB', type: 'database', position: { x: 2, y: 0 } });
  project = addSystemDoc(project, project.systems[0].id, { title: 'README', content: '# Gateway' }).project;
  project = addJobToSystem(project, project.systems[0].id, { name: 'Sync job', schedule: '0 * * * *' }).project;
  project = addConfigEntryToSystem(project, project.systems[0].id, { key: 'BILLING_URL', category: 'api' }).project;
  project = addIntegrationToSystem(project, project.systems[0].id, { name: 'Billing REST', protocol: 'https' }).project;

  const tree = buildProjectTree(project);
  const systemsGroup = findNode(tree, 'group:systems');
  const backendGroup = findNode(tree, 'group:systems:backend');
  const frontendGroup = findNode(tree, 'group:systems:frontend');
  const databaseGroup = findNode(tree, 'group:systems:database');
  const docsGroup = findNode(tree, 'group:docs');
  const jobsGroup = findNode(tree, 'group:jobs');
  const configsGroup = findNode(tree, 'group:configs');
  const integrationsGroup = findNode(tree, 'group:integrations');

  assert.equal(tree.label, 'Explorer demo');
  assert.equal(systemsGroup.children.length, 3);
  assert.equal(backendGroup.children[0].label, 'API Gateway');
  assert.equal(frontendGroup.children[0].label, 'Portal UI');
  assert.equal(databaseGroup.children[0].label, 'Billing DB');
  assert.equal(docsGroup.children[0].section, 'docs');
  assert.equal(jobsGroup.children[0].section, 'jobs');
  assert.equal(configsGroup.children[0].section, 'configs');
  assert.equal(integrationsGroup.children[0].section, 'integrations');
  assert.match(integrationsGroup.children[0].searchText, /billing/i);
});
