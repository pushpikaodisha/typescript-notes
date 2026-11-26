const STORAGE_KEY = 'ts_notes_v1';
const SEED_NOTES = [
    {
        id: 'seed-1',
        title: 'TypeScript Architecture Checklist',
        content: 'Keep strict compiler options enabled, separate pure state management from DOM controllers, and persist structured entities safely.',
        category: 'work',
        color: 'blue',
        tags: ['typescript', 'architecture'],
        pinned: true,
        createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
        updatedAt: new Date(Date.now() - 86400000).toISOString(),
    },
    {
        id: 'seed-2',
        title: 'Weekend Study Goals',
        content: 'Review distributed consensus algorithms, Web Audio FFT pipelines, and responsive CSS Grid patterns.',
        category: 'study',
        color: 'purple',
        tags: ['systems', 'study'],
        pinned: false,
        createdAt: new Date(Date.now() - 86400000).toISOString(),
        updatedAt: new Date(Date.now() - 43200000).toISOString(),
    },
    {
        id: 'seed-3',
        title: 'App Feature Ideas',
        content: 'Add markdown export, keyboard shortcut navigation (Ctrl+N to create, Esc to close), and instant tag filtering.',
        category: 'ideas',
        color: 'yellow',
        tags: ['ideas', 'ux'],
        pinned: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
    },
];
export class NoteManager {
    notes = [];
    constructor() {
        this.load();
    }
    generateId() {
        if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
            return crypto.randomUUID();
        }
        return `note-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    }
    load() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed)) {
                    this.notes = parsed;
                    return;
                }
            }
            this.notes = [...SEED_NOTES];
            this.save();
        }
        catch {
            this.notes = [...SEED_NOTES];
        }
    }
    save() {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(this.notes));
        }
        catch {
            // Ignore storage quota errors in restricted environments
        }
    }
    getAll(category = 'all', query = '') {
        const q = query.trim().toLowerCase();
        return this.notes
            .filter((note) => {
            const matchesCat = category === 'all' || note.category === category;
            const matchesQuery = !q ||
                note.title.toLowerCase().includes(q) ||
                note.content.toLowerCase().includes(q) ||
                note.tags.some((t) => t.toLowerCase().includes(q));
            return matchesCat && matchesQuery;
        })
            .sort((a, b) => {
            if (a.pinned !== b.pinned)
                return a.pinned ? -1 : 1;
            return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
        });
    }
    getCounts() {
        const counts = {
            all: this.notes.length,
            personal: 0,
            work: 0,
            ideas: 0,
            study: 0,
            other: 0,
        };
        for (const note of this.notes) {
            if (note.category in counts) {
                counts[note.category]++;
            }
        }
        return counts;
    }
    getById(id) {
        return this.notes.find((n) => n.id === id);
    }
    create(input) {
        const now = new Date().toISOString();
        const note = {
            id: this.generateId(),
            title: input.title.trim(),
            content: input.content.trim(),
            category: input.category,
            color: input.color,
            tags: input.tags.map((t) => t.trim()).filter(Boolean),
            pinned: false,
            createdAt: now,
            updatedAt: now,
        };
        this.notes.unshift(note);
        this.save();
        return note;
    }
    update(id, input) {
        const idx = this.notes.findIndex((n) => n.id === id);
        if (idx === -1)
            return null;
        const updated = {
            ...this.notes[idx],
            title: input.title.trim(),
            content: input.content.trim(),
            category: input.category,
            color: input.color,
            tags: input.tags.map((t) => t.trim()).filter(Boolean),
            updatedAt: new Date().toISOString(),
        };
        this.notes[idx] = updated;
        this.save();
        return updated;
    }
    togglePin(id) {
        const note = this.getById(id);
        if (!note)
            return;
        note.pinned = !note.pinned;
        note.updatedAt = new Date().toISOString();
        this.save();
    }
    remove(id) {
        this.notes = this.notes.filter((n) => n.id !== id);
        this.save();
    }
    exportJSON() {
        return JSON.stringify(this.notes, null, 2);
    }
    exportMarkdown() {
        const header = '# TypeScript Notes Export\n\n';
        const body = this.notes
            .map((note) => {
            const tags = note.tags.length ? note.tags.map((t) => `#${t}`).join(', ') : 'none';
            return `## ${note.title}\n- **Category:** ${note.category}\n- **Pinned:** ${note.pinned ? 'Yes' : 'No'}\n- **Tags:** ${tags}\n\n${note.content || '_Empty_'}\n\n---`;
        })
            .join('\n\n');
        return header + body;
    }
    importJSON(rawJson) {
        const parsed = JSON.parse(rawJson);
        if (!Array.isArray(parsed)) {
            throw new Error('Expected a JSON array of notes.');
        }
        const validCategories = new Set(['personal', 'work', 'ideas', 'study', 'other']);
        const validColors = new Set(['default', 'yellow', 'green', 'blue', 'purple']);
        const existingIds = new Set(this.notes.map((n) => n.id));
        let imported = 0;
        for (const item of parsed) {
            if (!item || typeof item.title !== 'string' || !item.title.trim())
                continue;
            const now = new Date().toISOString();
            let id = typeof item.id === 'string' && item.id.trim() ? item.id.trim() : this.generateId();
            if (existingIds.has(id))
                id = this.generateId();
            existingIds.add(id);
            const note = {
                id,
                title: item.title.trim(),
                content: typeof item.content === 'string' ? item.content.trim() : '',
                category: validCategories.has(item.category) ? item.category : 'personal',
                color: validColors.has(item.color) ? item.color : 'default',
                tags: Array.isArray(item.tags) ? item.tags.map((t) => String(t).trim()).filter(Boolean) : [],
                pinned: Boolean(item.pinned),
                createdAt: typeof item.createdAt === 'string' ? item.createdAt : now,
                updatedAt: now,
            };
            this.notes.unshift(note);
            imported++;
        }
        if (imported > 0)
            this.save();
        return imported;
    }
}
