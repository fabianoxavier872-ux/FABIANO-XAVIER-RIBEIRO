import React, { useState } from 'react';
import { Category } from '../types';
import { Tag, AlertCircle, Plus } from 'lucide-react';

interface CategoryFormProps {
  onSubmit: (catData: { name: string; color: string }) => Promise<void>;
}

const PALETTE = [
  '#4F46E5', // Indigo
  '#059669', // Emerald
  '#DC2626', // Rose
  '#D97706', // Amber
  '#7C3AED', // Purple
  '#0891B2', // Cyan
  '#EA580C', // Orange
  '#DB2777', // Pink
];

export default function CategoryForm({ onSubmit }: CategoryFormProps) {
  const [name, setName] = useState('');
  const [color, setColor] = useState(PALETTE[0]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('O nome da categoria é obrigatório.');
      return;
    }

    if (name.length > 30) {
      setError('O nome da categoria não pode exceder 30 caracteres.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      await onSubmit({
        name: name.trim(),
        color,
      });
      setName('');
    } catch (err: any) {
      console.error(err);
      setError('Houve um erro ao criar a categoria. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm" id="category-form-container">
      <h3 className="font-display font-bold text-slate-900 text-lg flex items-center gap-2 pb-4 border-b border-slate-100 mb-4">
        <Tag className="w-5 h-5 text-pink-600" />
        Nova Categoria
      </h3>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {error && (
          <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Category Name */}
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-semibold text-slate-700 font-sans">
            Nome da Categoria
          </label>
          <input
            type="text"
            placeholder="Ex: Trabalho, Compras, Finanças"
            value={name}
            onChange={(e) => setName(e.target.value)}
            disabled={loading}
            maxLength={30}
            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800 text-sm transition"
            id="category-name-input"
          />
        </div>

        {/* Color Palette Selector */}
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-semibold text-slate-700 font-sans">
            Escolha uma cor
          </label>
          <div className="flex flex-wrap gap-2.5 py-1" id="category-color-selector">
            {PALETTE.map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={() => setColor(hex)}
                disabled={loading}
                className="w-8 h-8 rounded-full border-2 transition duration-150 hover:scale-110 active:scale-95 flex items-center justify-center hover:cursor-pointer"
                style={{
                  backgroundColor: hex,
                  borderColor: color === hex ? '#0F172A' : 'transparent',
                  boxShadow: color === hex ? '0 0 0 2px rgba(99, 102, 241, 0.2)' : 'none',
                }}
                title={hex}
              >
                {color === hex && (
                  <span className="w-2.5 h-2.5 rounded-full bg-white"></span>
                )}
              </button>
            ))}
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-slate-900 hover:bg-slate-805 disabled:opacity-75 focus:outline-none focus:ring-2 focus:ring-slate-500/40 focus:ring-offset-2 hover:cursor-pointer text-white font-medium py-3 rounded-xl transition duration-150 font-sans text-xs flex items-center justify-center gap-2"
          id="category-submit-btn"
        >
          {loading ? (
            <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
          ) : (
            <>
              <Plus className="w-3.5 h-3.5" />
              Adicionar Categoria
            </>
          )}
        </button>
      </form>
    </div>
  );
}
