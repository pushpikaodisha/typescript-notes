export type NoteCategory = 'personal' | 'work' | 'ideas' | 'study' | 'other';

export type NoteColor = 'default' | 'blue' | 'green' | 'red' | 'yellow' | 'purple';

export interface Note {
  id: string;
  title: string;
  content: string;
  category: NoteCategory;
  color: NoteColor;
  tags: string[];
  pinned: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface NoteInput {
  title: string;
  content: string;
  category: NoteCategory;
  color: NoteColor;
  tags: string[];
}
