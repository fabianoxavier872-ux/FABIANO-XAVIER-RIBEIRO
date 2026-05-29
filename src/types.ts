export interface Task {
  id: string;
  title: string;
  description?: string;
  status: 'pending' | 'completed';
  categoryId?: string;
  ownerId: string;
  priority?: 'low' | 'medium' | 'high';
  dueDate?: string;
  createdAt: any;
  updatedAt: any;
}

export interface Category {
  id: string;
  name: string;
  color: string; // Hex color string, e.g. '#3B82F6'
  ownerId: string;
  createdAt: any;
}

export interface Note {
  id: string;
  title: string;
  content?: string;
  ownerId: string;
  createdAt: any;
  updatedAt: any;
}
