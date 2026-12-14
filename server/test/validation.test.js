import test from 'node:test';
import assert from 'node:assert/strict';
import { validateIssue } from '../src/validation/issue.js';

test('accepts valid issue and applies defaults', () => {
  const result = validateIssue({ title: 'Login error' });
  assert.deepEqual(result.errors, {});
  assert.equal(result.value.title, 'Login error');
  assert.equal(result.value.priority, 'Medium');
  assert.equal(result.value.status, 'Open');
  assert.deepEqual(result.value.labels, []);
});
test('rejects short titles and unknown status values', () => {
  const result = validateIssue({ title: 'x', status: 'Done-ish' });
  assert.ok(result.errors.title);
  assert.ok(result.errors.status);
});
test('trims and de-duplicates labels', () => {
  const result = validateIssue({ title: 'Labels', labels: [' api ', 'api'] });
  assert.deepEqual(result.value.labels, ['api']);
});
test('validates partial updates without requiring a title', () => {
  const result = validateIssue({ status: 'Resolved' }, { partial: true });
  assert.deepEqual(result.errors, {});
  assert.deepEqual(result.value, { status: 'Resolved' });
});
test('rejects malformed labels and dates', () => {
  const result = validateIssue({ title: 'Date', labels: [''], dueDate: 'not-a-date' });
  assert.ok(result.errors.labels);
  assert.ok(result.errors.dueDate);
});
