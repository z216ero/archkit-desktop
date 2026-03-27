const test = require('node:test');
const assert = require('node:assert/strict');

const {
  FileProjectRepository,
  buildProject,
  addSystem,
  addRelation,
  updateSystem,
  deleteSystem,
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
  project = addSystem(project, { name: 'Payments', type: 'backend', position: { x: 100, y: 120 } });
  project = addSystem(project, { name: 'Billing', type: 'database', position: { x: 420, y: 120 } });
  project = addRelation(project, {
    name: 'Payments to Billing',
    sourceSystemId: project.systems[0].id,
    targetSystemId: project.systems[1].id,
    type: 'db',
    direction: 'forward',
  });

  const validation = repository.validate(createEmptyProjectFile(project));
  assert.equal(validation.success, true);
  assert.equal(validation.issues.length, 0);

  const parsed = validation.data;
  assert.ok(parsed);
  assert.equal(parsed.project.relations.length, 1);
  assert.equal(parsed.project.relations[0].type, 'db');
  assert.equal(parsed.project.relations[0].direction, 'forward');
  assert.equal(parsed.project.systems[0].position.x, 100);
  assert.equal(parsed.project.systems[0].type, 'backend');
  assert.deepEqual(parsed.project.systems[0].tags, []);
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

test('supports legacy format version 1 files with defaults', () => {
  const repository = new FileProjectRepository();
  const validation = repository.validate({
    formatVersion: 1,
    project: {
      id: 'legacy',
      name: 'Legacy',
      description: '',
      metadata: {},
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      systems: [
        {
          id: 'sys-1',
          name: 'Legacy system',
          description: '',
          metadata: {},
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      ],
      relations: [],
      notes: [],
      tags: [],
    },
  });

  assert.equal(validation.success, true);
  assert.equal(validation.data.project.systems[0].type, 'backend');
  assert.deepEqual(validation.data.project.systems[0].position, { x: 0, y: 0 });
});
