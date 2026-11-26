import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
  clear: () => store.clear(),
};

const { NoteManager } = await import('../dist/NoteManager.js');

const manager = new NoteManager();
const initialCount = manager.getCounts().all;
assert.ok(initialCount >= 3, 'Seed notes should load automatically');

const created = manager.create({
  title: 'Smoke Test Note',
  content: 'Verifying CRUD and export/import parity.',
  category: 'work',
  color: 'blue',
  tags: ['test', 'ci'],
});
assert.equal(manager.getCounts().all, initialCount + 1);

manager.togglePin(created.id);
assert.equal(manager.getById(created.id)?.pinned, true);

const jsonBackup = manager.exportJSON();
const mdExport = manager.exportMarkdown();
assert.ok(mdExport.includes('## Smoke Test Note'));

manager.remove(created.id);
assert.equal(manager.getCounts().all, initialCount);

const imported = manager.importJSON(jsonBackup);
assert.ok(imported >= 1, 'Import should restore notes');

console.log('typescript-notes smoke test PASSED');
