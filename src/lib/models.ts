export interface Task {
  id: number;
  title: string;
  description: string;
  status: 'todo' | 'in_progress' | 'done';
  startDate: string;
  endDate: string;
  color: string;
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

export interface ActiveTimer {
  taskId: number;
  startTime: string;
}

export type TaskStatus = Task['status'];

export const TASK_COLORS = [
  '#ef4444', // red
  '#f97316', // orange
  '#eab308', // yellow
  '#22c55e', // green
  '#14b8a6', // teal
  '#3b82f6', // blue
  '#8b5cf6', // violet
  '#ec4899', // pink
] as const;

export const DEFAULT_WORK_HOURS = 8.5;
export const DEFAULT_WORK_START_HOUR = 9;
export const DEFAULT_WORK_END_HOUR = 17.5;
