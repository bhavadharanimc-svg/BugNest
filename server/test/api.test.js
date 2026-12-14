import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { createApp } from '../src/app.js';

function makeModel() {
  const records = new Map();
  let nextId = 1;
  const query = (value) => ({ sort() { return this; }, limit() { return this; }, lean: async () => value });
  return {
    records,
    find(filter) {
      const result = [...records.values()].filter((issue) => (!filter.status || issue.status === filter.status) && (!filter.priority || issue.priority === filter.priority));
      if (filter.$or) {
        const pattern = new RegExp(filter.$or[0].title.$regex, 'i');
        return query(result.filter((issue) => pattern.test(issue.title) || pattern.test(issue.description) || issue.labels.some((label) => pattern.test(label))));
      }
      return query(result);
    },
    findById(id) { return query(records.get(id) || null); },
    async create(value) { const issue = { ...value, _id: String(nextId++).padStart(24, '0'), updatedAt: new Date().toISOString() }; records.set(issue._id, issue); return issue; },
    findByIdAndUpdate(id, value) { const original = records.get(id); return query(original ? Object.assign(original, value, { updatedAt: new Date().toISOString() }) : null); },
    async findByIdAndDelete(id) { const item = records.get(id) || null; records.delete(id); return item; }
  };
}

test('POST validates input and returns the created issue', async () => {
  const Model = makeModel();
  const app = createApp({ IssueModel: Model });
  const bad = await request(app).post('/api/issues').send({ title: 'x' });
  assert.equal(bad.status, 422);
  const good = await request(app).post('/api/issues').send({ title: 'Fix login', labels: [' auth '] });
  assert.equal(good.status, 201);
  assert.equal(good.body.issue.title, 'Fix login');
  assert.deepEqual(good.body.issue.labels, ['auth']);
});

test('GET filters and searches issues', async () => {
  const app = createApp({ IssueModel: makeModel() });
  await request(app).post('/api/issues').send({ title: 'Fix login', status: 'Open' });
  await request(app).post('/api/issues').send({ title: 'Update docs', status: 'Resolved' });
  await request(app).post('/api/issues').send({ title: 'Regex [literal]' });
  const result = await request(app).get('/api/issues').query({ status: 'Open', q: 'login' });
  assert.equal(result.status, 200);
  assert.equal(result.body.count, 1);
  assert.equal(result.body.issues[0].title, 'Fix login');
  const specialCharacter = await request(app).get('/api/issues').query({ q: '[' });
  assert.equal(specialCharacter.status, 200);
  assert.equal(specialCharacter.body.issues[0].title, 'Regex [literal]');
});

test('PATCH updates status; DELETE removes the issue', async () => {
  const app = createApp({ IssueModel: makeModel() });
  const created = await request(app).post('/api/issues').send({ title: 'Add search' });
  const id = created.body.issue._id;
  const updated = await request(app).patch(`/api/issues/${id}`).send({ status: 'In Progress' });
  assert.equal(updated.status, 200);
  assert.equal(updated.body.issue.status, 'In Progress');
  const removed = await request(app).delete(`/api/issues/${id}`);
  assert.equal(removed.status, 204);
  assert.equal((await request(app).get(`/api/issues/${id}`)).status, 404);
});

test('returns clear errors for malformed IDs, JSON, and routes', async () => {
  const app = createApp({ IssueModel: makeModel() });
  assert.equal((await request(app).get('/api/issues/nope')).status, 400);
  assert.equal((await request(app).get('/api/no-such-route')).body.error, 'Route not found.');
  const malformed = await request(app).post('/api/issues').set('Content-Type', 'application/json').send('{bad');
  assert.equal(malformed.status, 400);
  assert.equal(malformed.body.error, 'Request body contains invalid JSON.');
});
