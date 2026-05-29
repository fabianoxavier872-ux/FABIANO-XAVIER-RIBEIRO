import React, { useState } from 'react';
import { Task, Category } from '../types';
import { ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, Legend } from 'recharts';
import { ChartPie, BarChart3, Info } from 'lucide-react';

interface TaskChartsProps {
  tasks: Task[];
  categories: Category[];
}

export default function TaskCharts({ tasks, categories }: TaskChartsProps) {
  const [activeTab, setActiveTab] = useState<'status' | 'category'>('status');

  // 1. Calculate status distribution data
  const completedCount = tasks.filter(t => t.status === 'completed').length;
  const pendingCount = tasks.filter(t => t.status === 'pending').length;

  const statusData = [
    { name: 'Pendentes', value: pendingCount, color: '#6366F1' }, // Indigo
    { name: 'Concluídas', value: completedCount, color: '#10B981' } // Emerald
  ];

  // 2. Calculate priority distribution data
  const lowCount = tasks.filter(t => t.priority === 'low').length;
  const mediumCount = tasks.filter(t => t.priority === 'medium' || !t.priority).length; // Default to medium if not specified
  const highCount = tasks.filter(t => t.priority === 'high').length;

  const priorityData = [
    { name: 'Baixa', quantidade: lowCount, color: '#94A3B8' }, // Slate
    { name: 'Média', quantidade: mediumCount, color: '#F59E0B' }, // Amber
    { name: 'Alta', quantidade: highCount, color: '#EF4444' } // Red
  ];

  // 3. Calculate category task counts
  const categoryData = categories.map(cat => {
    const count = tasks.filter(t => t.categoryId === cat.id).length;
    return {
      name: cat.name.replace(/[^a-zA-Z0-9\sÀ-ÿ]/g, '').trim(), // clean icons for label display
      tasksCount: count,
      color: cat.color
    };
  });

  // Include "Sem Categoria" if any tasks exist without category
  const uncategorizedCount = tasks.filter(t => !t.categoryId).length;
  if (uncategorizedCount > 0) {
    categoryData.push({
      name: 'Sem Categoria',
      tasksCount: uncategorizedCount,
      color: '#64748B' // Slate
    });
  }

  const hasTasks = tasks.length > 0;

  // Custom Tooltip component for consistent layout styling
  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-slate-900 text-white p-3 rounded-xl border border-slate-800 shadow-xl text-xs font-sans">
          <p className="font-semibold">{payload[0].name}</p>
          <p className="text-slate-300 mt-0.5">
            Tarefas: <span className="font-bold text-indigo-400">{payload[0].value}</span>
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm" id="tasks-charts-container">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100 mb-6">
        <div>
          <h3 className="font-display font-bold text-slate-900 text-base flex items-center gap-2">
            <ChartPie className="w-5 h-5 text-indigo-600 animate-pulse" />
            Análise Visual das Tarefas
          </h3>
          <p className="text-xxs text-slate-400 font-sans mt-0.5">Veja seus níveis de produtividade graficamente.</p>
        </div>

        {/* Tab Selector */}
        <div className="inline-flex rounded-lg p-0.5 bg-slate-100 self-start sm:self-auto">
          <button
            onClick={() => setActiveTab('status')}
            disabled={!hasTasks}
            className={`px-3 py-1.5 rounded-md text-xxs font-bold uppercase transition flex items-center gap-1.5 hover:cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
              activeTab === 'status'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <ChartPie className="w-3.5 h-3.5" />
            Status & Prioridades
          </button>
          <button
            onClick={() => setActiveTab('category')}
            disabled={!hasTasks}
            className={`px-3 py-1.5 rounded-md text-xxs font-bold uppercase transition flex items-center gap-1.5 hover:cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
              activeTab === 'category'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            Por Categoria
          </button>
        </div>
      </div>

      {!hasTasks ? (
        <div className="py-12 text-center text-slate-400 flex flex-col items-center justify-center gap-2">
          <Info className="w-8 h-8 text-slate-300 animate-bounce" />
          <p className="font-sans text-xs font-semibold text-slate-500">Nenhum dado estatístico disponível</p>
          <p className="font-sans text-xxs text-slate-400 max-w-xs leading-relaxed">
            Crie algumas tarefas e atribua prioridades ou categorias para visualizar seus indicadores de desempenho.
          </p>
        </div>
      ) : (
        <div className="w-full min-h-[220px]">
          {activeTab === 'status' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
              {/* Pie/Donut Chart for Status */}
              <div className="flex flex-col items-center">
                <span className="text-xxs font-bold text-slate-400 uppercase tracking-wider mb-2 font-mono">Conclusão de Tarefas</span>
                <div className="w-full h-[160px] relative flex items-center justify-center">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={statusData.filter(d => d.value > 0)}
                        cx="50%"
                        cy="50%"
                        innerRadius={45}
                        outerRadius={65}
                        paddingAngle={4}
                        dataKey="value"
                      >
                        {statusData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip content={<CustomTooltip />} />
                    </PieChart>
                  </ResponsiveContainer>
                  
                  {/* Center percentage/info */}
                  <div className="absolute text-center flex flex-col items-center">
                    <span className="text-lg font-bold text-slate-800 font-display">
                      {tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0}%
                    </span>
                    <span className="text-[9px] text-slate-400 uppercase font-mono tracking-wider">Completo</span>
                  </div>
                </div>

                {/* Pie Chart Legend */}
                <div className="flex justify-center gap-4 mt-1">
                  {statusData.map((item, idx) => (
                    <div key={idx} className="flex items-center gap-1.5 text-xxs font-semibold text-slate-600">
                      <span className="w-2.5 h-2.5 rounded-xs" style={{ backgroundColor: item.color }} />
                      <span>{item.name} ({item.value})</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Bar/Priority Chart */}
              <div className="flex flex-col items-center">
                <span className="text-xxs font-bold text-slate-400 uppercase tracking-wider mb-4 font-mono">Distribuição por Prioridade</span>
                <div className="w-full h-[140px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={priorityData} margin={{ top: 5, right: 10, left: -25, bottom: 5 }}>
                      <XAxis dataKey="name" tick={{ fill: '#64748B', fontSize: 10 }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fill: '#64748B', fontSize: 10 }} axisLine={false} tickLine={false} allowDecimals={false} />
                      <Tooltip 
                        cursor={{ fill: 'rgba(99, 102, 241, 0.04)' }}
                        content={({ active, payload }) => {
                          if (active && payload && payload.length) {
                            return (
                              <div className="bg-slate-900 text-white p-2.5 rounded-lg text-xxs font-sans shadow-md border border-slate-800">
                                <p className="font-semibold block">{payload[0].name}</p>
                                <p className="text-indigo-400 font-bold block mt-0.5">Tarefas: {payload[0].value}</p>
                              </div>
                            );
                          }
                          return null;
                        }} 
                      />
                      <Bar dataKey="quantidade" radius={[6, 6, 0, 0]}>
                        {priorityData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          ) : (
            /* Category Distribution */
            <div className="flex flex-col items-center w-full">
              <span className="text-xxs font-bold text-slate-400 uppercase tracking-wider mb-4 font-mono">Tarefas por Categoria</span>
              <div className="w-full h-[180px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={categoryData} layout="vertical" margin={{ top: 5, right: 15, left: 10, bottom: 5 }}>
                    <XAxis type="number" tick={{ fill: '#64748B', fontSize: 10 }} axisLine={false} tickLine={false} allowDecimals={false} />
                    <YAxis dataKey="name" type="category" tick={{ fill: '#334155', fontSize: 10, fontWeight: 500 }} axisLine={false} tickLine={false} width={100} />
                    <Tooltip 
                      cursor={{ fill: 'rgba(241, 245, 249, 0.5)' }}
                      content={({ active, payload }) => {
                        if (active && payload && payload.length) {
                          return (
                            <div className="bg-slate-900 text-white p-2.5 rounded-lg text-xxs font-sans shadow-md border border-slate-800">
                              <p className="font-semibold">{payload[0].payload.name}</p>
                              <p className="text-pink-400 font-bold mt-0.5">Tarefas: {payload[0].value}</p>
                            </div>
                          );
                        }
                        return null;
                      }}
                    />
                    <Bar dataKey="tasksCount" radius={[0, 4, 4, 0]} barSize={12}>
                      {categoryData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
