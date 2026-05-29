import { useState, useEffect } from 'react';
import { 
  onAuthStateChanged, 
  signOut, 
  User 
} from 'firebase/auth';
import { 
  collection, 
  doc, 
  query, 
  where, 
  onSnapshot, 
  setDoc, 
  updateDoc, 
  deleteDoc, 
  serverTimestamp, 
  deleteField,
  getDocFromServer
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import { Task, Category } from './types';
import LoginScreen from './components/LoginScreen';
import TaskCard from './components/TaskCard';
import TaskForm from './components/TaskForm';
import CategoryForm from './components/CategoryForm';
import TaskCharts from './components/TaskCharts';
import NotesTab from './components/NotesTab';
import { 
  LogOut, 
  Filter, 
  CheckSquare, 
  Tag, 
  SlidersHorizontal,
  ChevronDown,
  Info,
  CalendarDays,
  Target,
  Clock,
  Search,
  Trash2,
  AlertCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loadingTasks, setLoadingTasks] = useState(true);
  
  // Selection and search states
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'completed'>('all');
  const [priorityFilter, setPriorityFilter] = useState<'all' | 'low' | 'medium' | 'high'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Edit states
  const [taskToEdit, setTaskToEdit] = useState<Task | null>(null);
  
  // Error state
  const [appError, setAppError] = useState<string | null>(null);
  
  // Active navigation space: 'tasks' | 'notes'
  const [activeMainTab, setActiveMainTab] = useState<'tasks' | 'notes'>('tasks');

  // Validate Firestore Connection on load (per SKILL.md guidelines)
  useEffect(() => {
    async function testConnection() {
      try {
        await getDocFromServer(doc(db, 'test', 'connection'));
      } catch (error) {
        if (error instanceof Error && error.message.includes('the client is offline')) {
          console.error("Firestore offline: Please verify connection.");
        }
      }
    }
    testConnection();
  }, []);

  // Listen for Auth changes
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
      if (!currentUser) {
        // Clear state on logout
        setTasks([]);
        setCategories([]);
        setSelectedCategoryId(null);
        setSearchQuery('');
        setTaskToEdit(null);
      }
    });
    return unsubscribe;
  }, []);

  // Sync Categories & Tasks in real-time
  useEffect(() => {
    if (!user) return;

    setLoadingTasks(true);
    setAppError(null);

    // 1. Sync Categories
    const categoriesQuery = query(
      collection(db, 'categories'), 
      where('ownerId', '==', user.uid)
    );
    
    const unsubscribeCategories = onSnapshot(categoriesQuery, (snapshot) => {
      const catsList: Category[] = [];
      snapshot.forEach((d) => {
        catsList.push(d.data() as Category);
      });
      // Sort in memory by name to avoid compound index requirements
      catsList.sort((a, b) => a.name.localeCompare(b.name));
      setCategories(catsList);

      // Trigger automatic provision of default categories if the list is empty (first login)
      if (catsList.length === 0) {
        provisionDefaultCategories(user.uid);
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'categories');
    });

    // 2. Sync Tasks
    const tasksQuery = query(
      collection(db, 'tasks'), 
      where('ownerId', '==', user.uid)
    );

    const unsubscribeTasks = onSnapshot(tasksQuery, (snapshot) => {
      const tasksList: Task[] = [];
      snapshot.forEach((d) => {
        tasksList.push(d.data() as Task);
      });
      // Sort in-memory: pending tasks first, then by date/status
      tasksList.sort((a, b) => {
        // Unfinished first
        if (a.status !== b.status) {
          return a.status === 'pending' ? -1 : 1;
        }
        // Then by creation time or ID
        const dateA = a.createdAt?.seconds || 0;
        const dateB = b.createdAt?.seconds || 0;
        return dateB - dateA;
      });
      setTasks(tasksList);
      setLoadingTasks(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'tasks');
    });

    return () => {
      unsubscribeCategories();
      unsubscribeTasks();
    };
  }, [user]);

  // Provisioning pre-selected designer category colors for a premium onboarding
  const provisionDefaultCategories = async (uid: string) => {
    const defaults = [
      { name: '📍 Trabalho', color: '#4F46E5' },
      { name: '🏡 Pessoal', color: '#059669' },
      { name: '📚 Estudos', color: '#7C3AED' },
      { name: '🛒 Compras', color: '#EA580C' },
    ];

    try {
      for (const item of defaults) {
        const catCol = collection(db, 'categories');
        const newRef = doc(catCol);
        const catId = newRef.id;

        await setDoc(doc(db, 'categories', catId), {
          id: catId,
          name: item.name,
          color: item.color,
          ownerId: uid,
          createdAt: serverTimestamp(),
        });
      }
    } catch (err) {
      console.error('Error seeding default categories:', err);
    }
  };

  // Auth Action
  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (err) {
      console.error('Logout error:', err);
    }
  };

  // Write Handler: Add or Update Category
  const handleCreateCategory = async (catData: { name: string; color: string }) => {
    if (!user) return;
    const catCol = collection(db, 'categories');
    const newRef = doc(catCol);
    const id = newRef.id;

    try {
      await setDoc(doc(db, 'categories', id), {
        id,
        name: catData.name,
        color: catData.color,
        ownerId: user.uid,
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `categories/${id}`);
    }
  };

  const handleDeleteCategory = async (categoryId: string) => {
    if (!user) return;
    if (!window.confirm('Tem certeza que deseja excluir esta categoria? As tarefas associadas manterão o status mas perderão o rótulo.')) return;

    try {
      await deleteDoc(doc(db, 'categories', categoryId));
      
      // Clear filters if active
      if (selectedCategoryId === categoryId) {
        setSelectedCategoryId(null);
      }
      
      // Clean up references in associated tasks
      const affectedTasks = tasks.filter(t => t.categoryId === categoryId);
      for (const task of affectedTasks) {
        await updateDoc(doc(db, 'tasks', task.id), {
          categoryId: deleteField(),
          updatedAt: serverTimestamp()
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `categories/${categoryId}`);
    }
  };

  // Write Handler: Add or Edit Task
  const handleSaveTask = async (taskData: Partial<Task>) => {
    if (!user) return;

    if (taskToEdit) {
      // Edit Action
      const id = taskToEdit.id;
      const updatePayload: any = {
        title: taskData.title,
        status: taskData.status,
        updatedAt: serverTimestamp(),
      };

      // Only write non-empty tags / values to bypass schema rules limits
      updatePayload.description = taskData.description ? taskData.description : deleteField();
      updatePayload.categoryId = taskData.categoryId ? taskData.categoryId : deleteField();
      updatePayload.priority = taskData.priority ? taskData.priority : deleteField();
      updatePayload.dueDate = taskData.dueDate ? taskData.dueDate : deleteField();

      try {
        await updateDoc(doc(db, 'tasks', id), updatePayload);
        setTaskToEdit(null);
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `tasks/${id}`);
      }
    } else {
      // Create Action
      const taskCol = collection(db, 'tasks');
      const newRef = doc(taskCol);
      const id = newRef.id;

      const payload: any = {
        id,
        title: taskData.title,
        status: 'pending',
        ownerId: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      if (taskData.description) payload.description = taskData.description;
      if (taskData.categoryId) payload.categoryId = taskData.categoryId;
      if (taskData.priority) payload.priority = taskData.priority;
      if (taskData.dueDate) payload.dueDate = taskData.dueDate;

      try {
        await setDoc(doc(db, 'tasks', id), payload);
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `tasks/${id}`);
      }
    }
  };

  const handleToggleTaskStatus = async (task: Task) => {
    const id = task.id;
    const newStatus = task.status === 'pending' ? 'completed' : 'pending';
    
    try {
      await updateDoc(doc(db, 'tasks', id), {
        status: newStatus,
        updatedAt: serverTimestamp()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `tasks/${id}`);
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    if (!user) return;
    if (!window.confirm('Excluir permanentemente esta tarefa?')) return;

    try {
      await deleteDoc(doc(db, 'tasks', taskId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `tasks/${taskId}`);
    }
  };

  // Client Filter computation
  const filteredTasks = tasks.filter((task) => {
    // 1. Category check
    if (selectedCategoryId && task.categoryId !== selectedCategoryId) return false;
    
    // 2. Status check
    if (statusFilter === 'pending' && task.status !== 'pending') return false;
    if (statusFilter === 'completed' && task.status !== 'completed') return false;

    // 3. Priority check
    if (priorityFilter !== 'all' && task.priority !== priorityFilter) return false;

    // 4. Global Search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchTitle = task.title.toLowerCase().includes(q);
      const matchDesc = task.description?.toLowerCase().includes(q);
      if (!matchTitle && !matchDesc) return false;
    }

    return true;
  });

  // Calculate stats for filtered segment
  const totalCount = filteredTasks.length;
  const completedCount = filteredTasks.filter(t => t.status === 'completed').length;
  const pendingCount = totalCount - completedCount;

  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-slate-500 font-medium text-sm animate-pulse">Carregando painel...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <LoginScreen />;
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans flex flex-col">
      {/* Upper Navigation Header */}
      <header className="bg-white border-b border-slate-200/85 sticky top-0 z-40 transition-all">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-600 rounded-xl text-white shadow-md shadow-indigo-100">
              <CheckSquare className="w-5.5 h-5.5" />
            </div>
            <div>
              <span className="font-display font-bold text-lg text-slate-950 tracking-tight block">
                TaskElegance
              </span>
              <span className="text-xxs text-emerald-600 font-medium tracking-wide flex items-center gap-1">
                <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-ping"></span>
                Área Trancada de {user.displayName || 'Usuário'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {/* User Profile display */}
            <div className="hidden md:flex items-center gap-2.5 text-right">
              <span className="text-xs font-semibold text-slate-900 block leading-tight">
                {user.displayName}
              </span>
              <span className="text-xxs text-slate-400 block font-mono">
                {user.email}
              </span>
            </div>
            
            {user.photoURL ? (
              <img 
                src={user.photoURL} 
                alt={user.displayName || 'Avatar'} 
                className="w-9 h-9 rounded-full ring-2 ring-slate-100 shadow-sm"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="w-9 h-9 rounded-full bg-slate-100 text-slate-700 flex items-center justify-center font-bold text-xs ring-2 ring-slate-100 shadow-sm uppercase">
                {user.displayName?.substring(0, 2) || 'US'}
              </div>
            )}

            <button
              onClick={handleLogout}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 border border-slate-200 hover:border-rose-200 hover:bg-rose-50 text-slate-600 hover:text-rose-600 rounded-xl transition duration-155 text-xs font-semibold hover:cursor-pointer"
              title="Sair da Conta"
              id="logout-btn"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Desconectar</span>
            </button>
          </div>
        </div>
      </header>

      {/* Sub Header Segment Selector */}
      <div className="bg-white border-b border-slate-200/80 sticky top-[72px] z-30 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-12 flex items-center gap-6">
          <button
            onClick={() => setActiveMainTab('tasks')}
            className={`h-full px-2 text-xs font-bold uppercase tracking-wider flex items-center gap-2 border-b-2 transition relative hover:cursor-pointer ${
              activeMainTab === 'tasks'
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
            id="tab-tasks-trigger"
          >
            <CheckSquare className="w-4 h-4" />
            Minhas Tarefas & Metas
          </button>

          <button
            onClick={() => setActiveMainTab('notes')}
            className={`h-full px-2 text-xs font-bold uppercase tracking-wider flex items-center gap-2 border-b-2 transition relative hover:cursor-pointer ${
              activeMainTab === 'notes'
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
            id="tab-notes-trigger"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
            Anotações & Rascunhos
          </button>
        </div>
      </div>

      {/* Main Workspace Frame */}
      {activeMainTab === 'tasks' ? (
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8" id="tasks-work-grid">
          
          {/* Left column: Sidebar of categories and quick configs */}
          <section className="lg:col-span-4 flex flex-col gap-6">
            
            {/* Dashboard Summary Card */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm" id="summary-section">
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest font-mono mb-4 flex items-center gap-1.5">
                <Target className="w-4 h-4 text-slate-500" />
                Status de Produtividade
              </h4>
              <div className="grid grid-cols-3 gap-3">
                <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl text-center">
                  <span className="block text-xl font-bold font-display text-slate-900">{tasks.length}</span>
                  <span className="text-xxs text-slate-500 font-semibold uppercase">Total</span>
                </div>
                <div className="p-3 bg-indigo-50 border border-indigo-100/50 rounded-xl text-center">
                  <span className="block text-xl font-bold font-display text-indigo-700">
                    {tasks.filter(t => t.status === 'pending').length}
                  </span>
                  <span className="text-xxs text-indigo-600 font-semibold uppercase">Pendentes</span>
                </div>
                <div className="p-3 bg-emerald-50 border border-emerald-100/50 rounded-xl text-center">
                  <span className="block text-xl font-bold font-display text-emerald-700">
                    {tasks.filter(t => t.status === 'completed').length}
                  </span>
                  <span className="text-xxs text-emerald-600 font-semibold uppercase">Feitas</span>
                </div>
              </div>
              
              {/* Quick Helper Tips */}
              <div className="mt-4 p-3 bg-indigo-50/40 rounded-xl flex items-start gap-2.5">
                <Info className="w-4 h-4 text-indigo-500 mt-0.5 flex-shrink-0" />
                <p className="text-xxs text-indigo-700/80 leading-relaxed font-medium">
                  Esta conta é privada e sincroniza instantaneamente. Se outra pessoa entrar com outra conta Google neste mesmo site, terá uma tela 100% isolada e segura.
                </p>
              </div>
            </div>

            {/* Core Categories Selector Side Card */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm" id="categories-sidebar">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
                <h3 className="font-display font-bold text-slate-900 text-sm flex items-center gap-1.5">
                  <Tag className="w-4.5 h-4.5 text-pink-600" />
                  Categorias Gerais
                </h3>
                <span className="text-xxs font-mono bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full">
                  {categories.length}
                </span>
              </div>

              {/* Category selection list */}
              <div className="flex flex-col gap-1" id="category-filter-list">
                <button
                  onClick={() => setSelectedCategoryId(null)}
                  className={`w-full inline-flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition hover:cursor-pointer ${
                    selectedCategoryId === null 
                      ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-100' 
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                  id="filter-cat-all"
                >
                  <span>🌍 Todas as Categorias</span>
                  <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${selectedCategoryId === null ? 'bg-indigo-700 text-white' : 'bg-slate-100 text-slate-500'}`}>
                    {tasks.length}
                  </span>
                </button>

                {categories.map((cat) => {
                  const count = tasks.filter((t) => t.categoryId === cat.id).length;
                  const isSelected = selectedCategoryId === cat.id;
                  
                  return (
                    <div 
                      key={cat.id} 
                      className="flex items-center justify-between group rounded-xl hover:bg-slate-50/80 pr-1 ml-0.5"
                    >
                      <button
                        onClick={() => setSelectedCategoryId(cat.id)}
                        className={`flex-1 inline-flex items-center justify-between px-3 py-2 text-xs font-semibold transition hover:cursor-pointer text-left rounded-xl ${
                          isSelected 
                            ? 'bg-slate-900 text-white shadow-sm' 
                            : 'text-slate-600'
                        }`}
                        id={`filter-cat-${cat.id}`}
                      >
                        <span className="flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: cat.color }}></span>
                          {cat.name}
                        </span>
                        <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${isSelected ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-500'}`}>
                          {count}
                        </span>
                      </button>
                      
                      <button
                        onClick={() => handleDeleteCategory(cat.id)}
                        className="p-1.5 text-slate-300 hover:text-rose-600 rounded-lg hover:bg-rose-50 opacity-100 md:opacity-0 group-hover:opacity-100 transition hover:cursor-pointer"
                        title="Excluir categoria"
                        id={`delete-cat-${cat.id}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Quick Add Category Form */}
            <CategoryForm onSubmit={handleCreateCategory} />

          </section>

          {/* Right column: Task Manager Workspace */}
          <section className="lg:col-span-8 flex flex-col gap-6">
            
            {/* Action form: Add/Edit task */}
            <TaskForm 
              categories={categories} 
              taskToEdit={taskToEdit} 
              onSubmit={handleSaveTask}
              onCancelEdit={() => setTaskToEdit(null)}
            />

            {/* Dynamic Interactive Charts */}
            <TaskCharts tasks={tasks} categories={categories} />

            {/* Filters shelf */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm flex flex-col gap-4" id="filters-shelf">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="relative flex-1 min-w-0">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Pesquisar tarefas por título ou descrição..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-slate-800 transition"
                    id="search-tasks-input"
                  />
                </div>

                {/* Reset filter button */}
                {(selectedCategoryId || statusFilter !== 'all' || priorityFilter !== 'all' || searchQuery) && (
                  <button
                    onClick={() => {
                      setSelectedCategoryId(null);
                      setStatusFilter('all');
                      setPriorityFilter('all');
                      setSearchQuery('');
                    }}
                    className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 transition hover:cursor-pointer shrink-0"
                    id="reset-filters-btn"
                  >
                    Limpar todos os filtros
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-4 text-xs pt-1 border-t border-slate-100">
                <div className="flex items-center gap-2">
                  <span className="text-slate-400 font-medium">Status:</span>
                  <div className="inline-flex rounded-lg p-0.5 bg-slate-100" id="status-filter-group">
                    {(['all', 'pending', 'completed'] as const).map((opt) => (
                      <button
                        key={opt}
                        onClick={() => setStatusFilter(opt)}
                        className={`px-3 py-1 rounded-md text-xxs font-bold uppercase transition hover:cursor-pointer ${
                          statusFilter === opt 
                            ? 'bg-white text-slate-900 shadow-sm' 
                            : 'text-slate-500 hover:text-slate-800'
                        }`}
                        id={`status-filter-${opt}`}
                      >
                        {opt === 'all' ? 'Todas' : opt === 'pending' ? 'Pendentes' : 'Concluídas'}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-slate-400 font-medium">Prioridade:</span>
                  <select
                    value={priorityFilter}
                    onChange={(e) => setPriorityFilter(e.target.value as any)}
                    className="bg-transparent font-semibold text-slate-700 focus:outline-none hover:cursor-pointer text-xs"
                    id="priority-filter-select"
                  >
                    <option value="all">Todas as prioridades</option>
                    <option value="low">Baixa</option>
                    <option value="medium">Média</option>
                    <option value="high">Alta</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Active Tasks Board */}
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between px-1">
                <h2 className="font-display font-extrabold text-slate-900 text-lg flex items-center gap-2">
                  📂 Suas Tarefas
                  <span className="text-xs font-mono font-medium bg-indigo-50 border border-indigo-100/55 text-indigo-600 px-2 py-0.5 rounded-full">
                    {totalCount} exi{totalCount === 1 ? 'bida' : 'bidas'}
                  </span>
                </h2>
                {loadingTasks && (
                  <span className="text-xxs text-slate-400 font-medium animate-pulse flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-ping"></span>
                    Sincronizando...
                  </span>
                )}
              </div>

              {appError && (
                <div className="p-4 bg-rose-50 border border-rose-100 text-rose-700 rounded-2xl text-xs flex items-center gap-2.5">
                  <AlertCircle className="w-5 h-5" />
                  <span>{appError}</span>
                </div>
              )}

              {filteredTasks.length === 0 ? (
                <div className="bg-white border border-slate-200/80 rounded-2xl p-12 text-center text-slate-500 shadow-sm" id="empty-state">
                  <Clock className="w-10 h-10 text-slate-300 mx-auto mb-3 animate-pulse" />
                  <h4 className="font-display font-bold text-slate-800 text-sm">Nenhuma tarefa encontrada</h4>
                  <p className="text-xs text-slate-400 max-w-xs mx-auto mt-1 leading-relaxed">
                    Não existem tarefas correspondentes aos filtros selecionados. Crie ou altere os filtros acima.
                  </p>
                </div>
              ) : (
                <AnimatePresence mode="popLayout">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4" id="tasks-grid">
                    {filteredTasks.map((task) => {
                      const taskCategory = categories.find((c) => c.id === task.categoryId);
                      return (
                        <TaskCard
                          key={task.id}
                          task={task}
                          category={taskCategory}
                          onToggleStatus={handleToggleTaskStatus}
                          onDelete={handleDeleteTask}
                          onEdit={(t) => {
                            setTaskToEdit(t);
                            // Scroll form container into view cleanly
                            document.getElementById('task-form-container')?.scrollIntoView({ behavior: 'smooth' });
                          }}
                        />
                      );
                    })}
                  </div>
                </AnimatePresence>
              )}
            </div>

          </section>

        </main>
      ) : (
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8" id="notes-work-grid">
          <NotesTab userId={user.uid} />
        </main>
      )}
    </div>
  );
}
