import Dexie, { type Table } from 'dexie';
import type { Task, TimeEntry, Plan } from './models';

export interface StoredSetting {
  key: string;
  value: string;
}

export interface ExportedData {
  version: 1;
  exportedAt: string;
  tasks: Task[];
  plans: Plan[];
  timeEntries: TimeEntry[];
  settings: StoredSetting[];
}

class KanbanDatabase extends Dexie {
  tasks!: Table<Task, number>;
  plans!: Table<Plan, number>;
  timeEntries!: Table<TimeEntry, number>;
  settings!: Table<StoredSetting, string>;

  constructor() {
    super('KanbanBoard');
    this.version(2).stores({
      tasks: '++id, status, createdAt',
      plans: '++id, taskId, date, createdAt',
      timeEntries: '++id, taskId, date, startTime',
      settings: 'key',
    });
  }
}

const db = new KanbanDatabase();

export async function getAllTasks(): Promise<Task[]> {
  return db.tasks.orderBy('createdAt').reverse().toArray();
}

export async function getTaskById(id: number): Promise<Task | undefined> {
  return db.tasks.get(id);
}

export async function createTask(task: Omit<Task, 'id' | 'createdAt'>): Promise<number> {
  const createdAt = new Date().toISOString();
  return db.tasks.add({ ...task, createdAt } as Task);
}

export async function updateTask(id: number, task: Partial<Omit<Task, 'id' | 'createdAt'>>): Promise<void> {
  await db.tasks.update(id, task);
}

export async function deleteTask(id: number): Promise<void> {
  await db.transaction('rw', [db.tasks, db.plans, db.timeEntries], async () => {
    await db.plans.where('taskId').equals(id).delete();
    await db.timeEntries.where('taskId').equals(id).delete();
    await db.tasks.delete(id);
  });
}

export async function getAllPlans(): Promise<Plan[]> {
  return db.plans.orderBy('date').toArray();
}

export async function getPlansForTask(taskId: number): Promise<Plan[]> {
  return db.plans.where('taskId').equals(taskId).sortBy('date');
}

export async function getPlansForDate(date: string): Promise<Plan[]> {
  return db.plans.where('date').equals(date).toArray();
}

export async function getPlansInRange(startDate: string, endDate: string): Promise<Plan[]> {
  return db.plans
    .where('date')
    .between(startDate, endDate, true, true)
    .toArray();
}

export async function createPlan(plan: Omit<Plan, 'id' | 'createdAt'>): Promise<number> {
  const createdAt = new Date().toISOString();
  return db.plans.add({ ...plan, createdAt } as Plan);
}

export async function updatePlan(id: number, plan: Partial<Omit<Plan, 'id' | 'createdAt'>>): Promise<void> {
  await db.plans.update(id, plan);
}

export async function deletePlan(id: number): Promise<void> {
  await db.plans.delete(id);
}

export async function getTimeEntriesForTask(taskId: number): Promise<TimeEntry[]> {
  return db.timeEntries.where('taskId').equals(taskId).sortBy('date');
}

export async function getTimeEntriesForDate(date: string): Promise<TimeEntry[]> {
  return db.timeEntries.where('date').equals(date).toArray();
}

export async function getTimeEntriesInRange(startDate: string, endDate: string): Promise<TimeEntry[]> {
  return db.timeEntries
    .where('date')
    .between(startDate, endDate, true, true)
    .toArray();
}

export async function createTimeEntry(entry: Omit<TimeEntry, 'id'>): Promise<number> {
  return db.timeEntries.add(entry as TimeEntry);
}

export async function updateTimeEntry(id: number, entry: Partial<Pick<TimeEntry, 'endTime' | 'duration'>>): Promise<void> {
  await db.timeEntries.update(id, entry);
}

export async function deleteTimeEntry(id: number): Promise<void> {
  await db.timeEntries.delete(id);
}

export async function getSetting(key: string): Promise<string | null> {
  const setting = await db.settings.get(key);
  return setting?.value ?? null;
}

export async function setSetting(key: string, value: string): Promise<void> {
  await db.settings.put({ key, value });
}

export async function getSettings(): Promise<Record<string, string>> {
  const all = await db.settings.toArray();
  return Object.fromEntries(all.map(s => [s.key, s.value]));
}

export async function getTotalTimeForTask(taskId: number): Promise<number> {
  const entries = await db.timeEntries.where('taskId').equals(taskId).toArray();
  return entries.reduce((sum, e) => sum + (e.duration ?? 0), 0);
}

export async function getAllTimeEntries(): Promise<TimeEntry[]> {
  return db.timeEntries.orderBy('date').reverse().toArray();
}

export async function initializeDefaultSettings(): Promise<void> {
  const defaults = [
    ['workHoursPerDay', '8.5'],
    ['workStartHour', '9'],
    ['workEndHour', '17.5'],
  ];
  for (const [key, value] of defaults) {
    const existing = await db.settings.get(key);
    if (!existing) {
      await db.settings.put({ key, value });
    }
  }
}

export async function exportData(): Promise<string> {
  const tasks = await db.tasks.toArray();
  const plans = await db.plans.toArray();
  const timeEntries = await db.timeEntries.toArray();
  const settings = await db.settings.toArray();

  const data: ExportedData = {
    version: 1,
    exportedAt: new Date().toISOString(),
    tasks,
    plans,
    timeEntries,
    settings,
  };

  return JSON.stringify(data, null, 2);
}

export async function importData(jsonString: string): Promise<void> {
  const data = JSON.parse(jsonString) as ExportedData;

  if (!data.version || !data.tasks) {
    throw new Error('Invalid import file format');
  }

  await db.transaction('rw', [db.tasks, db.plans, db.timeEntries, db.settings], async () => {
    await db.tasks.clear();
    await db.plans.clear();
    await db.timeEntries.clear();
    await db.settings.clear();

    if (data.tasks.length > 0) {
      await db.tasks.bulkAdd(data.tasks);
    }

    if (data.plans?.length > 0) {
      await db.plans.bulkAdd(data.plans);
    }

    if (data.timeEntries.length > 0) {
      await db.timeEntries.bulkAdd(data.timeEntries);
    }

    if (data.settings.length > 0) {
      await db.settings.bulkAdd(data.settings);
    }
  });
}

export function downloadExportedData(filename?: string): void {
  exportData().then(json => {
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const date = new Date().toISOString().split('T')[0];
    a.href = url;
    a.download = filename || 'kanban-data-' + date + '.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  });
}

export async function uploadAndImportData(file: File): Promise<void> {
  const text = await file.text();
  await importData(text);
}
