const test = require('node:test');
const assert = require('node:assert/strict');

const {
  FileProjectRepository,
  buildProject,
  addSystem,
  addRelation,
  createEmptyProjectFile,
  SUPPORTED_FORMAT_VERSION,
} = require('../dist/electron/shared');

test('creates a valid empty project file', () => {
  const project = buildProject({ name: 'Foundation' });
  const file = createEmptyProjectFile(project);

  assert.equal(file.formatVersion, SUPPORTED_FORMAT_VERSION);
  assert.equal(file.project.name, 'Foundation');
  assert.equal(file.project.systems.length, 0);
});

test('validates and round-trips a project file', async () => {
  const repository = new FileProjectRepository();
  let project = buildProject({ name: 'Test project' });
  project = addSystem(project, { name: 'Payments' });
  project = addSystem(project, { name: 'Billing' });
  project = addRelation(project, {
    name: 'Payments to Billing',
    sourceSystemId: project.systems[0].id,
    targetSystemId: project.systems[1].id,
    kind: 'depends_on',
  });

  const validation = repository.validate(createEmptyProjectFile(project));
  assert.equal(validation.success, true);
  assert.equal(validation.issues.length, 0);

  const parsed = validation.data;
  assert.ok(parsed);
  assert.equal(parsed.project.relations.length, 1);
  assert.equal(parsed.project.relations[0].kind, 'depends_on');
});

test('rejects invalid relation endpoints', () => {
  const project = buildProject({ name: 'Broken' });

  assert.throws(
    () =>
      addRelation(project, {
        name: 'Invalid relation',
        sourceSystemId: 'missing-a',
        targetSystemId: 'missing-b',
      }),
    /was not found/,
  );
});

