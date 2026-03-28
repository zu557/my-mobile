import { create } from 'zustand';

export type Note = {
  id: string;
  title: string;
  content: string;
  createdAt: number;
};

interface NoteState {
  notes: Note[];
  addNote: (title: string, content: string) => void;
  deleteNote: (id: string) => void;
}

export const useNotes = create<NoteState>((set) => ({
  notes: [], // Initial state
  addNote: (title, content) => 
    set((state) => ({
      notes: [
        { id: Date.now().toString(), title, content, createdAt: Date.now() },
        ...state.notes,
      ],
    })),
  deleteNote: (id) => 
    set((state) => ({
      notes: state.notes.filter((note) => note.id !== id),
    })),
}));