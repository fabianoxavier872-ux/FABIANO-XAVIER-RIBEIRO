import React, { useState, useEffect } from 'react';
import { Task, Category } from '../types';
import { Calendar, AlertCircle, Plus, Edit3, X } from 'lucide-react';

interface TaskFormProps {
  categories: Category[];
  taskToEdit?: Task | null;
  onSubmit: (taskData: Partial<Task>) => Promise<void>;
  onCancelEdit?: () => void;
}

export default function TaskForm({ categories, taskToEdit, onSubmit, onCancelEdit }: TaskFormProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [priority, setPriority] = useState<'low' | 'medium' | 'high'>('medium');
  const [dueDate, setDueDate] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Sync edit mode fields
  useEffect(() => {
    if (taskToEdit) {
      setTitle(taskToEdit.title);
      setDescription(taskToEdit.description || '');
      setCategoryId(taskToEdit.categoryId || '');
      setPriority(taskToEdit.priority || 'medium');
      setDueDate(taskToEdit.dueDate || '');
    } else {
      resetFields();
    }
  }, [taskToEdit]);

  const resetFields = () => {
    setTitle('');
    setDescription('');
    setCategoryId('');
    setPriority('medium');
    setDueDate('');
    setError(null);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('O título da tarefa é obrigatório.');
      return;
    }
    
    if (title.length > 100) {
      setError('O título não pode ter mais de 100 caracteres.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const payload: Partial<Task> = {
        title: title.trim(),
        description: description.trim() || undefined,
        categoryId: categoryId || undefined,
        priority,
        dueDate: dueDate || undefined,
        status: taskToEdit ? taskToEdit.status : 'pending',
      };

      await onSubmit(payload);
      resetFields();
    } catch (err: any) {
      console.error(err);
      setError('Houve um erro ao salvar a tarefa. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm" id="task-form-container">
      <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
        <h3 className="font-display font-bold text-slate-900 text-lg flex items-center gap-2">
          {taskToEdit ? (
            <>
              <Edit3 className="w-5 h-5 text-indigo-600 animate-pulse" />
              Editar Tarefa
            </>
          ) : (
            <>
              <Plus className="w-5 h-5 text-indigo-600" />
              Nova Tarefa
            </>
          )}
        </h3>
        {taskToEdit && onCancelEdit && (
          <button
            onClick={() => {
              resetFields();
              onCancelEdit();
            }}
            className="p-1 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-600 transition hover:cursor-pointer"
            id="cancel-edit-btn"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      <form onSubmit={handleFormSubmit} className="flex flex-col gap-4">
        {error && (
          <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Title Input */}
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-semibold text-slate-700 font-sans">
            Título da Tarefa <span className="text-indigo-600">*</span>
          </label>
          <input
            type="text"
            placeholder="Ex: Finalizar relatório de vendas"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            disabled={loading}
            maxLength={100}
            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800 text-sm transition"
            id="task-title-input"
          />
        </div>

        {/* Description Input */}
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-semibold text-slate-700 font-sans">
            Descrição (Opcional)
          </label>
          <textarea
            placeholder="Ex: Detalhar os resultados do trimestre e enviar ao time de gestão"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            disabled={loading}
            rows={3}
            maxLength={1000}
            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800 text-sm transition resize-none"
            id="task-desc-input"
          />
        </div>

        {/* Grid Fields: Category + Priority */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-slate-700 font-sans">
              Categoria
            </label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              disabled={loading}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800 text-sm bg-white transition hover:cursor-pointer"
              id="task-category-select"
            >
              <option value="">Sem Categoria</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-slate-700 font-sans">
              Prioridade
            </label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as any)}
              disabled={loading}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800 text-sm bg-white transition hover:cursor-pointer"
              id="task-priority-select"
            >
              <option value="low">Baixa</option>
              <option value="medium">Média</option>
              <option value="high">Alta</option>
            </select>
          </div>
        </div>

        {/* Due Date Picker */}
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-semibold text-slate-700 font-sans flex items-center gap-1.5">
            <Calendar className="w-4 h-4 text-slate-400" />
            Data de Entrega (Opcional)
          </label>
          <input
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            disabled={loading}
            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800 text-sm transition hover:cursor-pointer"
            id="task-duedate-input"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-75 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:ring-offset-2 text-white font-medium py-3 rounded-xl transition duration-150 hover:cursor-pointer shadow-lg shadow-indigo-100 font-sans text-sm flex items-center justify-center gap-2"
          id="task-submit-btn"
        >
          {loading ? (
            <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
          ) : (
            <>
              {taskToEdit ? 'Atualizar Tarefa' : 'Criar Tarefa'}
            </>
          )}
        </button>
      </form>
    </div>
  );
}
