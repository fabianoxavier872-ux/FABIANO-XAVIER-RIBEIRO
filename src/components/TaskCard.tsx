import React from 'react';
import { Task, Category } from '../types';
import { Calendar, AlertTriangle, Trash2, Edit2, CheckCircle2, Circle } from 'lucide-react';
import { motion } from 'motion/react';

interface TaskCardProps {
  key?: string;
  task: Task;
  category?: Category;
  onToggleStatus: (task: Task) => void;
  onDelete: (id: string) => void;
  onEdit: (task: Task) => void;
}

export default function TaskCard({ task, category, onToggleStatus, onDelete, onEdit }: TaskCardProps) {
  const isOverdue = task.dueDate && new Date(task.dueDate) < new Date() && task.status === 'pending';

  const priorityColors = {
    low: { bg: 'bg-slate-100', text: 'text-slate-700', label: 'Baixa' },
    medium: { bg: 'bg-amber-50 text-amber-800 border-amber-200', text: 'text-amber-700', label: 'Média' },
    high: { bg: 'bg-rose-50 text-rose-800 border-rose-200', text: 'text-rose-700', label: 'Alta' }
  };

  const priorityMeta = task.priority ? priorityColors[task.priority] : null;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.2 }}
      className={`relative p-5 bg-white rounded-2xl border ${
        task.status === 'completed' ? 'border-slate-100 bg-slate-50/50' : 'border-slate-200/80 shadow-sm'
      } flex flex-col gap-4 group transition-shadow duration-200 hover:shadow-md`}
      id={`task-card-${task.id}`}
    >
      {/* Top element: Checkbox + Title + Actions */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3.5 flex-1 min-w-0">
          <button
            onClick={() => onToggleStatus(task)}
            className="mt-0.5 text-slate-400 hover:text-indigo-600 transition hover:cursor-pointer flex-shrink-0"
            title={task.status === 'completed' ? 'Marcar como pendente' : 'Marcar como concluída'}
            id={`task-checkbox-${task.id}`}
          >
            {task.status === 'completed' ? (
              <CheckCircle2 className="w-5.5 h-5.5 text-emerald-500 fill-emerald-50" />
            ) : (
              <Circle className="w-5.5 h-5.5 text-slate-300 hover:text-indigo-600" />
            )}
          </button>
          
          <div className="min-w-0">
            <h3 className={`font-sans font-semibold text-slate-900 break-words leading-tight ${
              task.status === 'completed' ? 'line-through text-slate-400 font-medium' : ''
            }`}>
              {task.title}
            </h3>
            {task.description && (
              <p className={`mt-1 font-sans text-xs text-slate-500 whitespace-pre-wrap break-words leading-relaxed ${
                task.status === 'completed' ? 'text-slate-400/80' : ''
              }`}>
                {task.description}
              </p>
            )}
          </div>
        </div>

        {/* Action icons */}
        <div className="flex items-center gap-1 opacity-100 md:opacity-0 group-hover:opacity-100 transition duration-150 flex-shrink-0">
          <button
            onClick={() => onEdit(task)}
            className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-700 hover:cursor-pointer transition"
            title="Editar tarefa"
            id={`task-edit-btn-${task.id}`}
          >
            <Edit2 className="w-4 h-4" />
          </button>
          <button
            onClick={() => onDelete(task.id)}
            className="p-1.5 hover:bg-rose-50 rounded-lg text-slate-400 hover:text-rose-600 hover:cursor-pointer transition"
            title="Excluir tarefa"
            id={`task-delete-btn-${task.id}`}
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Dynamic details rail */}
      <div className="flex flex-wrap items-center gap-2 mt-auto pt-1">
        {/* Category badge */}
        {category && (
          <span 
            className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full border"
            style={{ 
              borderColor: `${category.color}20`, 
              backgroundColor: `${category.color}10`, 
              color: category.color 
            }}
          >
            <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: category.color }} />
            {category.name}
          </span>
        )}

        {/* Priority badge */}
        {priorityMeta && (
          <span className={`inline-flex items-center text-xs font-medium px-2.5 py-0.5 rounded-full border ${priorityMeta.bg}`}>
            {priorityMeta.label}
          </span>
        )}

        {/* Workload Due Date Badge */}
        {task.dueDate && (
          <span className={`inline-flex items-center gap-1 text-xs font-medium px-2.5 py-0.5 rounded-full border ${
            isOverdue 
              ? 'bg-rose-50 border-rose-200 text-rose-700' 
              : 'bg-slate-50 border-slate-200 text-slate-600'
          }`}>
            <Calendar className="w-3.5 h-3.5" />
            {new Date(task.dueDate).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}
            {isOverdue && (
              <span className="inline-flex items-center gap-0.5 ml-0.5 font-bold">
                <AlertTriangle className="w-3 h-3 text-rose-500" />
                Atrasada
              </span>
            )}
          </span>
        )}
      </div>
    </motion.div>
  );
}
