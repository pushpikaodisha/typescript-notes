import { NoteManager } from './NoteManager.js';
import type { Note, NoteCategory, NoteColor } from './types.js';

const manager = new NoteManager();

let activeCategory: NoteCategory | 'all' = 'all';
let searchQuery = '';
let editingId: string | null = null;

const notesGrid = document.getElementById('notes-grid') as HTMLDivElement;
const totalCountEl = document.getElementById('total-count') as HTMLSpanElement;
const searchInput = document.getElementById('search-input') as HTMLInputElement;
const filterButtons = document.querySelectorAll<HTMLButtonElement>('.filter-btn');
const modalOverlay = document.getElementById('note-modal') as HTMLDivElement;
const modalTitle = document.getElementById('modal-title') as HTMLHeadingElement;
const noteForm = document.getElementById('note-form') as HTMLFormElement;
const formTitle = document.getElementById('form-title') as HTMLInputElement;
const formContent = document.getElementById('form-content') as HTMLTextAreaElement;
const formCategory = document.getElementById('form-category') as HTMLSelectElement;
const formColor = document.getElementById('form-color') as HTMLSelectElement;
const formTags = document.getElementById('form-tags') as HTMLInputElement;
const btnAdd = document.getElementById('btn-add') as HTMLButtonElement;
const btnCloseModal = document.getElementById('btn-close-modal') as HTMLButtonElement;
const btnCancel = document.getElementById('btn-cancel') as HTMLButtonElement;

function escapeHtml(text: string): string {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

function updateCounts(): void {
  const counts = manager.getCounts();
  totalCountEl.textContent = String(counts.all);
  filterButtons.forEach((btn) => {
    const cat = (btn.dataset.cat ?? 'all') as NoteCategory | 'all';
    const countSpan = btn.querySelector('.filter-count');
    if (countSpan) {
      countSpan.textContent = String(counts[cat] ?? 0);
    }
  });
}

function renderNotes(): void {
  updateCounts();
  const list = manager.getAll(activeCategory, searchQuery);

  if (list.length === 0) {
    notesGrid.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">🗒️</div>
        <h3>No matching notes</h3>
        <p>Create a new note with <strong>+ New Note</strong> or press <code>Ctrl + N</code>.</p>
      </div>
    `;
    return;
  }

  notesGrid.innerHTML = list
    .map((note: Note) => {
      const tagsHtml = note.tags
        .map((tag) => `<span class="note-tag">#${escapeHtml(tag)}</span>`)
        .join('');
      return `
        <article class="note-card color-${escapeHtml(note.color)} ${note.pinned ? 'pinned' : ''}" data-id="${escapeHtml(note.id)}">
          <div class="note-header">
            <span class="note-cat cat-${escapeHtml(note.category)}">${escapeHtml(note.category)}</span>
            <div class="note-actions">
              <button type="button" class="note-btn" data-action="pin" title="${note.pinned ? 'Unpin' : 'Pin'}">${note.pinned ? '📌' : '📍'}</button>
              <button type="button" class="note-btn" data-action="edit" title="Edit note">✏️</button>
              <button type="button" class="note-btn" data-action="delete" title="Delete note">🗑️</button>
            </div>
          </div>
          <h3 class="note-title">${escapeHtml(note.title)}</h3>
          <p class="note-content">${escapeHtml(note.content || 'No additional content.')}</p>
          ${tagsHtml ? `<div class="note-tags">${tagsHtml}</div>` : ''}
          <div class="note-footer">
            <small>Updated ${formatDate(note.updatedAt)}</small>
            ${note.pinned ? '<span class="pin-badge">Pinned</span>' : ''}
          </div>
        </article>
      `;
    })
    .join('');
}

function openModal(note?: Note): void {
  if (note) {
    editingId = note.id;
    modalTitle.textContent = 'Edit Note';
    formTitle.value = note.title;
    formContent.value = note.content;
    formCategory.value = note.category;
    formColor.value = note.color;
    formTags.value = note.tags.join(', ');
  } else {
    editingId = null;
    modalTitle.textContent = 'New Note';
    noteForm.reset();
    formCategory.value = activeCategory !== 'all' ? activeCategory : 'personal';
    formColor.value = 'default';
  }
  modalOverlay.classList.add('visible');
  formTitle.focus();
}

function closeModal(): void {
  modalOverlay.classList.remove('visible');
  editingId = null;
}

btnAdd.addEventListener('click', () => openModal());
btnCloseModal.addEventListener('click', closeModal);
btnCancel.addEventListener('click', closeModal);

modalOverlay.addEventListener('click', (e) => {
  if (e.target === modalOverlay) closeModal();
});

searchInput.addEventListener('input', () => {
  searchQuery = searchInput.value;
  renderNotes();
});

filterButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    filterButtons.forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    activeCategory = (btn.dataset.cat ?? 'all') as NoteCategory | 'all';
    renderNotes();
  });
});

notesGrid.addEventListener('click', (e) => {
  const target = e.target as HTMLElement;
  const actionBtn = target.closest<HTMLButtonElement>('[data-action]');
  if (!actionBtn) return;
  const card = actionBtn.closest<HTMLElement>('.note-card');
  const id = card?.dataset.id;
  if (!id) return;

  const action = actionBtn.dataset.action;
  if (action === 'pin') {
    manager.togglePin(id);
    renderNotes();
  } else if (action === 'edit') {
    const note = manager.getById(id);
    if (note) openModal(note);
  } else if (action === 'delete') {
    manager.remove(id);
    renderNotes();
  }
});

noteForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const title = formTitle.value.trim();
  if (!title) return;

  const payload = {
    title,
    content: formContent.value,
    category: formCategory.value as NoteCategory,
    color: formColor.value as NoteColor,
    tags: formTags.value.split(',').map((t) => t.trim()).filter(Boolean),
  };

  if (editingId) {
    manager.update(editingId, payload);
  } else {
    manager.create(payload);
  }

  closeModal();
  renderNotes();
});

document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'n') {
    e.preventDefault();
    openModal();
  } else if (e.key === 'Escape' && modalOverlay.classList.contains('visible')) {
    closeModal();
  }
});

function downloadFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
}

function setupUtilitiesBar(): void {
  const style = document.createElement('style');
  style.id = 'ts-notes-utilities-style';
  style.textContent = `
    .utility-actions { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
    .utility-btn { background: rgba(255,255,255,0.06); color: inherit; border: 1px solid rgba(255,255,255,0.14); border-radius: 8px; padding: 8px 12px; font-size: 0.82rem; font-weight: 600; cursor: pointer; }
    .utility-btn:hover { background: rgba(99,102,241,0.22); border-color: #6366f1; }
    .utility-status { font-size: 0.8rem; color: #34d399; margin-left: 4px; }
    body.theme-light { background: #f1f5f9 !important; color: #0f172a !important; }
    body.theme-light .note-card { background: #ffffff !important; color: #0f172a !important; border-color: #cbd5e1 !important; }
    body.theme-light .note-content, body.theme-light .note-footer { color: #334155 !important; }
    body.theme-light .utility-btn, body.theme-light .filter-btn { background: #ffffff !important; color: #0f172a !important; border-color: #cbd5e1 !important; }
    body.theme-light input, body.theme-light textarea, body.theme-light select { background: #ffffff !important; color: #0f172a !important; border-color: #cbd5e1 !important; }
  `;
  document.head.appendChild(style);

  const parent = btnAdd?.parentElement;
  if (!parent) return;

  const bar = document.createElement('div');
  bar.className = 'utility-actions';
  bar.innerHTML = `
    <button type="button" class="utility-btn" id="btn-export-json">Export JSON</button>
    <button type="button" class="utility-btn" id="btn-export-md">Export MD</button>
    <button type="button" class="utility-btn" id="btn-import-json">Import JSON</button>
    <button type="button" class="utility-btn" id="btn-theme-toggle">☀️ Light</button>
    <input type="file" id="import-json-input" accept=".json,application/json" style="display:none" />
    <span id="utility-status" class="utility-status"></span>
  `;
  parent.insertBefore(bar, btnAdd);

  const statusEl = bar.querySelector('#utility-status') as HTMLSpanElement;
  const fileInput = bar.querySelector('#import-json-input') as HTMLInputElement;
  const themeBtn = bar.querySelector('#btn-theme-toggle') as HTMLButtonElement;

  const applyTheme = (mode: 'light' | 'dark'): void => {
    const isLight = mode === 'light';
    document.body.classList.toggle('theme-light', isLight);
    themeBtn.textContent = isLight ? '🌙 Dark' : '☀️ Light';
    try { localStorage.setItem('ts_notes_theme', mode); } catch {}
  };

  try {
    if (localStorage.getItem('ts_notes_theme') === 'light') applyTheme('light');
  } catch {}

  bar.querySelector('#btn-export-json')?.addEventListener('click', () => {
    downloadFile('ts-notes-backup.json', manager.exportJSON(), 'application/json;charset=utf-8;');
    statusEl.textContent = 'Exported JSON';
  });

  bar.querySelector('#btn-export-md')?.addEventListener('click', () => {
    downloadFile('ts-notes-export.md', manager.exportMarkdown(), 'text/markdown;charset=utf-8;');
    statusEl.textContent = 'Exported MD';
  });

  bar.querySelector('#btn-import-json')?.addEventListener('click', () => fileInput.click());

  fileInput.addEventListener('change', async () => {
    const file = fileInput.files?.[0];
    if (!file) return;
    try {
      const count = manager.importJSON(await file.text());
      renderNotes();
      statusEl.textContent = `Imported ${count} note(s)`;
    } catch {
      statusEl.textContent = 'Invalid JSON file';
    }
    fileInput.value = '';
  });

  themeBtn.addEventListener('click', () => {
    applyTheme(document.body.classList.contains('theme-light') ? 'dark' : 'light');
  });
}

setupUtilitiesBar();
renderNotes();
