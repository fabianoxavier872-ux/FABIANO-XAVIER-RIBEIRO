import React, { useState, useEffect } from 'react';
import { 
  collection, 
  doc, 
  query, 
  where, 
  onSnapshot, 
  setDoc, 
  updateDoc, 
  deleteDoc, 
  serverTimestamp 
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { Note } from '../types';
import { 
  Plus, 
  Search, 
  Trash2, 
  Edit3, 
  FileText, 
  CalendarDays, 
  AlertCircle, 
  X, 
  Sparkles,
  Bookmark
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface NotesTabProps {
  userId: string;
}

const STICKY_COLORS = [
  { bg: 'bg-amber-50/70 border-amber-200/80 hover:bg-amber-50', text: 'text-amber-800', badge: 'bg-amber-100 text-amber-900' },
  { bg: 'bg-sky-50/70 border-sky-200/80 hover:bg-sky-50', text: 'text-sky-800', badge: 'bg-sky-100 text-sky-900' },
  { bg: 'bg-pink-50/70 border-pink-200/80 hover:bg-pink-50', text: 'text-pink-800', badge: 'bg-pink-100 text-pink-900' },
  { bg: 'bg-emerald-50/70 border-emerald-200/80 hover:bg-emerald-50', text: 'text-emerald-800', badge: 'bg-emerald-100 text-emerald-900' },
  { bg: 'bg-indigo-50/70 border-indigo-200/80 hover:bg-indigo-50', text: 'text-indigo-800', badge: 'bg-indigo-100 text-indigo-900' }
];

export default function NotesTab({ userId }: NotesTabProps) {
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Note Form states
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [noteToEdit, setNoteToEdit] = useState<Note | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Sync Notes in Real-Time
  useEffect(() => {
    setLoading(true);
    setFormError(null);

    const notesQuery = query(
      collection(db, 'notes'),
      where('ownerId', '==', userId)
    );

    const unsubscribe = onSnapshot(notesQuery, (snapshot) => {
      const notesList: Note[] = [];
      snapshot.forEach((docSnap) => {
        notesList.push(docSnap.data() as Note);
      });
      
      // Sort: youngest notes first
      notesList.sort((a, b) => {
        const dateA = a.updatedAt?.seconds || 0;
        const dateB = b.updatedAt?.seconds || 0;
        return dateB - dateA;
      });

      setNotes(notesList);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'notes');
      setLoading(false);
    });

    return unsubscribe;
  }, [userId]);

  // Handle Edit selection
  const handleSelectEdit = (note: Note) => {
    setNoteToEdit(note);
    setTitle(note.title);
    setContent(note.content || '');
    setFormError(null);
    document.getElementById('note-form-card')?.scrollIntoView({ behavior: 'smooth' });
  };

  const clearForm = () => {
    setTitle('');
    setContent('');
    setNoteToEdit(null);
    setFormError(null);
  };

  // Submit Logic: Save / Update Note
  const handleSubmitNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setFormError('O título da anotação é obrigatório.');
      return;
    }
    if (title.length > 100) {
      setFormError('O título não pode exceder 100 caracteres.');
      return;
    }
    if (content.length > 5000) {
      setFormError('O conteúdo da anotação não pode exceder 5000 caracteres.');
      return;
    }

    setSubmitting(true);
    setFormError(null);

    try {
      if (noteToEdit) {
        // Update Action
        const id = noteToEdit.id;
        const noteRef = doc(db, 'notes', id);
        await updateDoc(noteRef, {
          title: title.trim(),
          content: content.trim() || '',
          updatedAt: serverTimestamp()
        });
      } else {
        // Create Action
        const notesCol = collection(db, 'notes');
        const newRef = doc(notesCol);
        const id = newRef.id;

        await setDoc(doc(db, 'notes', id), {
          id,
          title: title.trim(),
          content: content.trim() || '',
          ownerId: userId,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
      }
      clearForm();
    } catch (error) {
      handleFirestoreError(error, noteToEdit ? OperationType.UPDATE : OperationType.WRITE, `notes/${noteToEdit?.id || 'new'}`);
      setFormError('Erro ao proteger sua anotação no banco de dados. Tente novamente.');
    } finally {
      setSubmitting(false);
    }
  };

  // Delete Action
  const handleDeleteNote = async (noteId: string) => {
    if (!window.confirm('Tem certeza que deseja apagar esta anotação permanentemente?')) return;
    
    try {
      await deleteDoc(doc(db, 'notes', noteId));
      if (noteToEdit?.id === noteId) {
        clearForm();
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `notes/${noteId}`);
    }
  };

  // Filter Notes by Search Query
  const filteredNotes = notes.filter((note) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    const matchTitle = note.title.toLowerCase().includes(q);
    const matchContent = note.content?.toLowerCase().includes(q);
    return matchTitle || matchContent;
  });

  // Decide colors for sticky notes based on their index
  const getStickyColor = (index: number) => {
    return STICKY_COLORS[index % STICKY_COLORS.length];
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8" id="notes-tab-workspace">
      
      {/* Left Column: Form to Write Notes */}
      <div className="lg:col-span-4 flex flex-col gap-6">
        <div 
          className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm sticky top-24"
          id="note-form-card"
        >
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
            <h3 className="font-display font-medium text-slate-900 text-sm flex items-center gap-2">
              {noteToEdit ? (
                <>
                  <Edit3 className="w-5 h-5 text-indigo-600 animate-pulse" />
                  Editar Anotação
                </>
              ) : (
                <>
                  <Bookmark className="w-5 h-5 text-indigo-600" />
                  Rascunhar Ideia
                </>
              )}
            </h3>
            {noteToEdit && (
              <button
                onClick={clearForm}
                className="p-1 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-600 transition hover:cursor-pointer"
                title="Cancelar edição"
                id="cancel-note-edit"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>

          <form onSubmit={handleSubmitNote} className="flex flex-col gap-4">
            {formError && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            {/* Note Title */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-slate-700 font-sans">
                Título da Anotação <span className="text-indigo-600">*</span>
              </label>
              <input
                type="text"
                placeholder="Ex: Metas de desenvolvimento, Brainstorm"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                disabled={submitting}
                maxLength={100}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800 text-xs transition"
                id="note-title-input"
              />
            </div>

            {/* Note Rich Content field */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-slate-700 font-sans">
                O que você está pensando?
              </label>
              <textarea
                placeholder="Escreva livremente aqui... ideias, rascunhos, lembretes, etc."
                value={content}
                onChange={(e) => setContent(e.target.value)}
                disabled={submitting}
                rows={8}
                maxLength={5000}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800 text-xs transition resize-none font-sans leading-relaxed"
                id="note-content-input"
              />
              <span className="text-right text-[10px] text-slate-400 font-mono mt-0.5">
                {5000 - content.length} caracteres restantes
              </span>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-75 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:ring-offset-2 hover:cursor-pointer text-white font-medium py-3 rounded-xl transition duration-150 font-sans text-xs flex items-center justify-center gap-2 shadow-lg shadow-indigo-100"
              id="note-submit-btn"
            >
              {submitting ? (
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
              ) : (
                <>
                  {noteToEdit ? 'Atualizar Anotação' : 'Fixar no Mural'}
                </>
              )}
            </button>
          </form>
        </div>
      </div>

      {/* Right Column: Note Search + Grid Board */}
      <div className="lg:col-span-8 flex flex-col gap-6" id="notes-grid-col">
        
        {/* Search header for notes */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Pesquisar nas suas anotações por palavra-chave..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-slate-800 transition"
              id="search-notes-input"
            />
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="text-xxs font-mono text-slate-400 block font-semibold uppercase">Sincronização Ativa</span>
            <div className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-ping"></div>
          </div>
        </div>

        {/* Board Title Banner */}
        <div className="flex items-center justify-between px-1">
          <h2 className="font-display font-bold text-slate-900 text-base flex items-center gap-2">
            🎨 Mural de Anotações
            <span className="text-xs font-mono font-medium bg-pink-50 border border-pink-100 text-pink-600 px-2 py-0.5 rounded-full">
              {filteredNotes.length} nota{filteredNotes.length === 1 ? '' : 's'}
            </span>
          </h2>

          {loading && (
            <span className="text-xxs text-slate-400 font-medium animate-pulse flex items-center gap-1">
              Buscando notas...
            </span>
          )}
        </div>

        {filteredNotes.length === 0 ? (
          <div className="bg-white border border-slate-200/80 rounded-2xl p-16 text-center text-slate-500 shadow-sm" id="empty-notes-state">
            <FileText className="w-12 h-12 text-slate-300 mx-auto mb-3 animate-pulse" />
            <h4 className="font-display font-bold text-slate-800 text-sm">Nenhum rascunho encontrado</h4>
            <p className="text-xs text-slate-400 max-w-xs mx-auto mt-1 leading-relaxed">
              {searchQuery ? 'Tente buscar por termos diferentes ou limpe os campos de pesquisa.' : 'Sua mesa de trabalho está vazia. Comece a digitar à esquerda para organizar seus pensamentos!'}
            </p>
          </div>
        ) : (
          <AnimatePresence mode="popLayout">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4" id="notes-grid">
              {filteredNotes.map((note, index) => {
                const colors = getStickyColor(index);
                const showDate = note.updatedAt ? new Date(note.updatedAt.seconds * 1000).toLocaleDateString('pt-BR', {
                  day: 'numeric',
                  month: 'short',
                  hour: '2-digit',
                  minute: '2-digit'
                }) : 'Salvando...';

                return (
                  <motion.div
                    key={note.id}
                    layoutId={`note-card-${note.id}`}
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    transition={{ duration: 0.2 }}
                    className={`relative p-5 rounded-2xl border ${colors.bg} flex flex-col gap-4 group transition-shadow duration-200 hover:shadow-md h-full`}
                    id={`note-card-${note.id}`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <span className={`inline-flex items-center text-[9px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider mb-2 font-mono ${colors.badge}`}>
                          📌 Ideia #{index + 1}
                        </span>
                        <h4 className="font-display font-bold text-slate-900 leading-tight break-words text-sm pr-4">
                          {note.title}
                        </h4>
                      </div>

                      {/* Sticky action tray */}
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={() => handleSelectEdit(note)}
                          className="p-1.5 hover:bg-white/70 rounded-lg text-slate-400 hover:text-slate-800 transition hover:cursor-pointer"
                          title="Melhorar/Editar rascunho"
                          id={`edit-note-btn-${note.id}`}
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteNote(note.id)}
                          className="p-1.5 hover:bg-rose-50 rounded-lg text-slate-400 hover:text-rose-600 transition hover:cursor-pointer"
                          title="Amassar e jogar fora"
                          id={`delete-note-btn-${note.id}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="flex-1">
                      <p className="font-sans text-xs text-slate-600 whitespace-pre-wrap break-words leading-relaxed">
                        {note.content || <em className="text-slate-400 text-[11px]">Nenhum detalhe adicional inserido.</em>}
                      </p>
                    </div>

                    {/* Timestamp rail */}
                    <div className="flex items-center justify-between border-t border-slate-900/5 mt-auto pt-3 text-[10px] text-slate-400 font-medium">
                      <span className="flex items-center gap-1 font-mono">
                        <CalendarDays className="w-3.5 h-3.5 text-slate-400" />
                        {showDate}
                      </span>
                      <span className="uppercase text-[9px] font-bold text-slate-400 tracking-wider">Livre</span>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </AnimatePresence>
        )}
      </div>

    </div>
  );
}
