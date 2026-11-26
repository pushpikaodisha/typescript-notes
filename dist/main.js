import { NoteManager } from './NoteManager.js';
const manager = new NoteManager();
let activeCategory = 'all';
let searchQuery = '';
let editingId = null;
const notesGrid = document.getElementById('notes-grid');
const totalCountEl = document.getElementById('total-count');
const searchInput = document.getElementById('search-input');
const filterButtons = document.querySelectorAll('.filter-btn');
const modalOverlay = document.getElementById('note-modal');
const modalTitle = document.getElementById('modal-title');
const noteForm = document.getElementById('note-form');
const formTitle = document.getElementById('form-title');
const formContent = document.getElementById('form-content');
const formCategory = document.getElementById('form-category');
const formColor = document.getElementById('form-color');
const formTags = document.getElementById('form-tags');
const btnAdd = document.getElementById('btn-add');
const btnCloseModal = document.getElementById('btn-close-modal');
const btnCancel = document.getElementById('btn-cancel');
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}
function formatDate(iso) {
    const d = new Date(iso);
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}
function updateCounts() {
    const counts = manager.getCounts();
    totalCountEl.textContent = String(counts.all);
    filterButtons.forEach((btn) => {
        const cat = (btn.dataset.cat ?? 'all');
        const countSpan = btn.querySelector('.filter-count');
        if (countSpan) {
            countSpan.textContent = String(counts[cat] ?? 0);
        }
    });
}
function renderNotes() {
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
        .map((note) => {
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
function openModal(note) {
    if (note) {
        editingId = note.id;
        modalTitle.textContent = 'Edit Note';
        formTitle.value = note.title;
        formContent.value = note.content;
        formCategory.value = note.category;
        formColor.value = note.color;
        formTags.value = note.tags.join(', ');
    }
    else {
        editingId = null;
        modalTitle.textContent = 'New Note';
        noteForm.reset();
        formCategory.value = activeCategory !== 'all' ? activeCategory : 'personal';
        formColor.value = 'default';
    }
    modalOverlay.classList.add('visible');
    formTitle.focus();
}
function closeModal() {
    modalOverlay.classList.remove('visible');
    editingId = null;
}
btnAdd.addEventListener('click', () => openModal());
btnCloseModal.addEventListener('click', closeModal);
btnCancel.addEventListener('click', closeModal);
modalOverlay.addEventListener('click', (e) => {
    if (e.target === modalOverlay)
        closeModal();
});
searchInput.addEventListener('input', () => {
    searchQuery = searchInput.value;
    renderNotes();
});
filterButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
        filterButtons.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        activeCategory = (btn.dataset.cat ?? 'all');
        renderNotes();
    });
});
notesGrid.addEventListener('click', (e) => {
    const target = e.target;
    const actionBtn = target.closest('[data-action]');
    if (!actionBtn)
        return;
    const card = actionBtn.closest('.note-card');
    const id = card?.dataset.id;
    if (!id)
        return;
    const action = actionBtn.dataset.action;
    if (action === 'pin') {
        manager.togglePin(id);
        renderNotes();
    }
    else if (action === 'edit') {
        const note = manager.getById(id);
        if (note)
            openModal(note);
    }
    else if (action === 'delete') {
        manager.remove(id);
        renderNotes();
    }
});
noteForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const title = formTitle.value.trim();
    if (!title)
        return;
    const payload = {
        title,
        content: formContent.value,
        category: formCategory.value,
        color: formColor.value,
        tags: formTags.value.split(',').map((t) => t.trim()).filter(Boolean),
    };
    if (editingId) {
        manager.update(editingId, payload);
    }
    else {
        manager.create(payload);
    }
    closeModal();
    renderNotes();
});
document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        openModal();
    }
    else if (e.key === 'Escape' && modalOverlay.classList.contains('visible')) {
        closeModal();
    }
});
function downloadFile(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
}
function setupUtilitiesBar() {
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
    if (!parent)
        return;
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
    const statusEl = bar.querySelector('#utility-status');
    const fileInput = bar.querySelector('#import-json-input');
    const themeBtn = bar.querySelector('#btn-theme-toggle');
    const applyTheme = (mode) => {
        const isLight = mode === 'light';
        document.body.classList.toggle('theme-light', isLight);
        themeBtn.textContent = isLight ? '🌙 Dark' : '☀️ Light';
        try {
            localStorage.setItem('ts_notes_theme', mode);
        }
        catch { }
    };
    try {
        if (localStorage.getItem('ts_notes_theme') === 'light')
            applyTheme('light');
    }
    catch { }
    bar.querySelector('#btn-export-json').addEventListener('click', () => {
        downloadFile('ts-notes-backup.json', manager.exportJSON(), 'application/json;charset=utf-8;');
        statusEl.textContent = 'Exported JSON';
    });
    bar.querySelector('#btn-export-md').addEventListener('click', () => {
        downloadFile('ts-notes-export.md', manager.exportMarkdown(), 'text/markdown;charset=utf-8;');
        statusEl.textContent = 'Exported MD';
    });
    bar.querySelector('#btn-import-json').addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', async () => {
        const file = fileInput.files?.[0];
        if (!file)
            return;
        try {
            const count = manager.importJSON(await file.text());
            renderNotes();
            statusEl.textContent = `Imported ${count} note(s)`;
        }
        catch {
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
