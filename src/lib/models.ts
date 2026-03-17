export type TaskStatus = 'todo' | 'in_progress' | 'done';

export interface Task {
  id: number;
  title: string;
  description: string;
  status: TaskStatus;
  color: string;
  estimatedHours?: number;
  createdAt: string;
}

export interface Plan {
  id: number;
  taskId: number;
  name: string;
  date: string;
  startTime: string;
  endTime: string;
  createdAt: string;
}

export interface TimeEntry {
  id: number;
  taskId: number;
  date: string;
  startTime: string;
  endTime: string | null;
  duration: number;
}

export interface Settings {
  key: string;
  value: string;
}

export type ActiveTimer = {
  taskId: number;
  startTime: string;
};

export const TASK_COLORS = [
  '#ef4444',
  '#f97316',
  '#eab308',
  '#22c55e',
  '#14b8a6',
  '#3b82f6',
  '#8b5cf6',
  '#ec4899',
] as const;

export const DEFAULT_WORK_HOURS = 8.5;
export const DEFAULT_WORK_START_HOUR = 9;
export const DEFAULT_WORK_END_HOUR = 17.5;
