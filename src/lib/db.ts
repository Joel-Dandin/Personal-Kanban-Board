import initSqlJs from 'sql.js';

type SqlJsDatabase = Awaited<ReturnType<typeof initSqlJs>> extends Promise<infer T> ? T extends { Database: new (args: unknown) => infer D } ? D : never : never;

let db: SqlJsDatabase | null = null;
let dbInitPromise: Promise<SqlJsDatabase> | null = null;
const DB_KEY = 'kanban_db';

async function initDb(): Promise<SqlJsDatabase> {
  if (db) return db;

  const SQL = await initSqlJs({
    locateFile: (file: string) => `https://sql.js.org/dist/${file}`,
  });

  const savedData = localStorage.getItem(DB_KEY);
  if (savedData) {
    const data = new Uint8Array(JSON.parse(savedData));
    db = new SQL.Database(data);
  } else {
    db = new SQL.Database();
    initializeSchema(db);
  }

  saveDb();
  return db;
}

function getDbAsync(): Promise<SqlJsDatabase> {
  if (db) return Promise.resolve(db);
  if (!dbInitPromise) {
    dbInitPromise = initDb();
  }
  return dbInitPromise;
}

function saveDb(): void {
  if (!db) return;
  const data = db.export();
  const arr = Array.from(data);
  localStorage.setItem(DB_KEY, JSON.stringify(arr));
}

function initializeSchema(database: SqlJsDatabase): void {
  database.run(`
    CREATE TABLE IF NOT EXISTS tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'todo',
      startDate TEXT NOT NULL,
      endDate TEXT NOT NULL,
      color TEXT NOT NULL DEFAULT '#3b82f6',
      createdAt TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  database.run(`
    CREATE TABLE IF NOT EXISTS time_entries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      taskId INTEGER NOT NULL,
      date TEXT NOT NULL,
      startTime TEXT NOT NULL,
      endTime TEXT,
      duration REAL DEFAULT 0,
      FOREIGN KEY (taskId) REFERENCES tasks(id) ON DELETE CASCADE
    );
  `);

  database.run(`
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);

  const defaultSettings = [
    ['workHoursPerDay', '8.5'],
    ['workStartHour', '9'],
    ['workEndHour', '17.5'],
  ];

  for (const [key, value] of defaultSettings) {
    database.run('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)', [key, value]);
  }

  try {
    database.run('CREATE INDEX IF NOT EXISTS idx_time_entries_taskId ON time_entries(taskId)');
    database.run('CREATE INDEX IF NOT EXISTS idx_time_entries_date ON time_entries(date)');
  } catch (e) {
    // Indexes might already exist
  }
}

export async function getAllTasks(): Promise<unknown[]> {
  const database = await getDbAsync();
  const results = database.exec('SELECT * FROM tasks ORDER BY createdAt DESC');
  if (results.length === 0) return [];
  
  const columns = results[0].columns;
  return results[0].values.map(row => {
    const obj: Record<string, unknown> = {};
    columns.forEach((col, i) => {
      obj[col] = row[i];
    });
    return obj;
  });
}

export async function getTaskById(id: number): Promise<unknown | undefined> {
  const database = await getDbAsync();
  const stmt = database.prepare('SELECT * FROM tasks WHERE id = ?');
  stmt.bind([id]);
  if (stmt.step()) {
    const row = stmt.getAsObject();
    stmt.free();
    return row;
  }
  stmt.free();
  return undefined;
}

export async function createTask(task: Omit<import('./models').Task, 'id' | 'createdAt'>): Promise<number> {
  const database = await getDbAsync();
  const createdAt = new Date().toISOString();
  database.run(
    `INSERT INTO tasks (title, description, status, startDate, endDate, color, createdAt)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [task.title, task.description, task.status, task.startDate, task.endDate, task.color, createdAt]
  );
  const result = database.exec('SELECT last_insert_rowid() as id');
  saveDb();
  return result[0].values[0][0] as number;
}

export async function updateTask(id: number, task: Partial<Omit<import('./models').Task, 'id' | 'createdAt'>>): void {
  const database = await getDbAsync();
  const fields = Object.keys(task).map(key => `${key} = ?`).join(', ');
  const values = Object.values(task);
  database.run(`UPDATE tasks SET ${fields} WHERE id = ?`, [...values, id]);
  saveDb();
}

export async function deleteTask(id: number): Promise<void> {
  const database = await getDbAsync();
  database.run('DELETE FROM time_entries WHERE taskId = ?', [id]);
  database.run('DELETE FROM tasks WHERE id = ?', [id]);
  saveDb();
}

export async function getTimeEntriesForTask(taskId: number): Promise<unknown[]> {
  const database = await getDbAsync();
  const results = database.exec('SELECT * FROM time_entries WHERE taskId = ? ORDER BY date, startTime', [taskId]);
  if (results.length === 0) return [];
  
  const columns = results[0].columns;
  return results[0].values.map(row => {
    const obj: Record<string, unknown> = {};
    columns.forEach((col, i) => {
      obj[col] = row[i];
    });
    return obj;
  });
}

export async function getTimeEntriesForDate(date: string): Promise<unknown[]> {
  const database = await getDbAsync();
  const results = database.exec(`
    SELECT te.*, t.title, t.color
    FROM time_entries te
    JOIN tasks t ON te.taskId = t.id
    WHERE te.date = ?
    ORDER BY te.startTime
  `, [date]);
  if (results.length === 0) return [];
  
  const columns = results[0].columns;
  return results[0].values.map(row => {
    const obj: Record<string, unknown> = {};
    columns.forEach((col, i) => {
      obj[col] = row[i];
    });
    return obj;
  });
}

export async function getTimeEntriesInRange(startDate: string, endDate: string): Promise<unknown[]> {
  const database = await getDbAsync();
  const results = database.exec(`
    SELECT te.*, t.title, t.color, t.status
    FROM time_entries te
    JOIN tasks t ON te.taskId = t.id
    WHERE te.date >= ? AND te.date <= ?
    ORDER BY te.date, te.startTime
  `, [startDate, endDate]);
  if (results.length === 0) return [];
  
  const columns = results[0].columns;
  return results[0].values.map(row => {
    const obj: Record<string, unknown> = {};
    columns.forEach((col, i) => {
      obj[col] = row[i];
    });
    return obj;
  });
}

export async function createTimeEntry(entry: Omit<import('./models').TimeEntry, 'id'>): Promise<number> {
  const database = await getDbAsync();
  database.run(
    `INSERT INTO time_entries (taskId, date, startTime, endTime, duration)
     VALUES (?, ?, ?, ?, ?)`,
    [entry.taskId, entry.date, entry.startTime, entry.endTime, entry.duration]
  );
  const result = database.exec('SELECT last_insert_rowid() as id');
  saveDb();
  return result[0].values[0][0] as number;
}

export async function updateTimeEntry(id: number, entry: Partial<Omit<import('./models').TimeEntry, 'id'>>): Promise<void> {
  const database = await getDbAsync();
  const fields = Object.keys(entry).map(key => `${key} = ?`).join(', ');
  const values = Object.values(entry);
  database.run(`UPDATE time_entries SET ${fields} WHERE id = ?`, [...values, id]);
  saveDb();
}

export async function deleteTimeEntry(id: number): Promise<void> {
  const database = await getDbAsync();
  database.run('DELETE FROM time_entries WHERE id = ?', [id]);
  saveDb();
}

export async function getSetting(key: string): Promise<string | null> {
  const database = await getDbAsync();
  const results = database.exec('SELECT value FROM settings WHERE key = ?', [key]);
  if (results.length === 0 || results[0].values.length === 0) return null;
  return results[0].values[0][0] as string;
}

export async function setSetting(key: string, value: string): Promise<void> {
  const database = await getDbAsync();
  database.run('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)', [key, value]);
  saveDb();
}

export async function getSettings(): Promise<Record<string, string>> {
  const database = await getDbAsync();
  const results = database.exec('SELECT key, value FROM settings');
  if (results.length === 0) return {};
  const obj: Record<string, string> = {};
  results[0].values.forEach(row => {
    obj[row[0] as string] = row[1] as string;
  });
  return obj;
}

export async function getTotalTimeForTask(taskId: number): Promise<number> {
  const database = await getDbAsync();
  const results = database.exec('SELECT SUM(duration) as total FROM time_entries WHERE taskId = ?', [taskId]);
  if (results.length === 0 || results[0].values[0][0] === null) return 0;
  return results[0].values[0][0] as number;
}

export async function getAllTimeEntries(): Promise<unknown[]> {
  const database = await getDbAsync();
  const results = database.exec(`
    SELECT te.*, t.title, t.color, t.status
    FROM time_entries te
    JOIN tasks t ON te.taskId = t.id
    ORDER BY te.date DESC, te.startTime DESC
  `);
  if (results.length === 0) return [];
  
  const columns = results[0].columns;
  return results[0].values.map(row => {
    const obj: Record<string, unknown> = {};
    columns.forEach((col, i) => {
      obj[col] = row[i];
    });
    return obj;
  });
}
