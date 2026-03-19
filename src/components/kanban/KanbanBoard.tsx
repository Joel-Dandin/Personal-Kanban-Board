import { useState, useEffect, useCallback } from 'react';
import {
  DndContext,
  DragOverlay,
  closestCorners,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import type { DragEndEvent } from '@dnd-kit/core';
import { Button } from '@/components/ui/button';
import { RiAddLine, RiCloseLine } from '@remixicon/react';
import type { Task, TaskStatus, Plan } from '@/lib/models';
import {
  getAllTasks,
  createTask,
  updateTask,
  deleteTask,
  getTotalTimeForTask,
  getPlansForTask,
} from '@/lib/db';
import { KanbanColumn } from './KanbanColumn';
import { TaskDialog } from './TaskDialog';
import { TaskCard } from './TaskCard';
import { format, parseISO } from 'date-fns';
import { RiTimeLine, RiArchiveLine } from '@remixicon/react';

const COLUMNS: { id: TaskStatus; title: string }[] = [
  { id: 'todo', title: 'To Do' },
  { id: 'in_progress', title: 'In Progress' },
  { id: 'done', title: 'Done' },
];

export function KanbanBoard() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [totalTimes, setTotalTimes] = useState<Record<number, number>>({});
  const [taskPlans, setTaskPlans] = useState<Record<number, Plan[]>>({});
  const [dialogOpen, setDialogOpen] = useState(false);
  const [viewDetailsOpen, setViewDetailsOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [viewingTask, setViewingTask] = useState<Task | null>(null);
  const [activeTask, setActiveTask] = useState<Task | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    })
  );

const loadTasks = useCallback(async () => {
  try {
    const allTasks = await getAllTasks() as Task[];
    setTasks(allTasks);

    // Fetch times and plans sequentially to avoid potential issues
    const times: Record<number, number> = {};
    const plans: Record<number, Plan[]> = {};
    for (const task of allTasks) {
      times[task.id] = await getTotalTimeForTask(task.id);
      plans[task.id] = await getPlansForTask(task.id);
    }
    setTotalTimes(times);
    setTaskPlans(plans);
  } catch (error) {
    console.error('Error loading tasks:', error);
  }
}, []); // Empty deps since this should only run once on mount and be called manually

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

const handleDragEnd = async (event: DragEndEvent) => {
  const { active, over } = event;
  setActiveTask(null);

  if (!over) return;

  const activeId = active.id as number;
  const overId = over.id as string;

  const activeTaskItem = tasks.find((t) => t.id === activeId);
  if (!activeTaskItem) return;

  const overColumn = COLUMNS.find((c) => c.id === overId);
  if (overColumn) {
    await updateTask(activeId, { status: overColumn.id });
    await loadTasks(); // Await loadTasks to prevent rapid successive calls
    return;
  }

  const overTask = tasks.find((t) => t.id === overId);
  if (overTask && overTask.status !== activeTaskItem.status) {
    await updateTask(activeId, { status: overTask.status });
    await loadTasks(); // Await loadTasks to prevent rapid successive calls
  }
};

  const handleDragStart = (event: { active: { id: unknown } }) => {
    const task = tasks.find((t) => t.id === event.active.id);
    setActiveTask(task || null);
  };

const handleSaveTask = async (taskData: Omit<Task, 'id' | 'createdAt'>) => {
  try {
    if (editingTask) {
      await updateTask(editingTask.id, taskData);
    } else {
      await createTask(taskData);
    }
    await loadTasks();
    setEditingTask(null);
  } catch (error) {
    console.error('Error saving task:', error);
  }
};

  const handleEditTask = (task: Task) => {
    setEditingTask(task);
    setDialogOpen(true);
  };

  const handleViewDetails = (task: Task) => {
    setViewingTask(task);
    setViewDetailsOpen(true);
  };

const handleDeleteTask = async (taskId: number) => {
  if (confirm('Are you sure you want to delete this task?')) {
    await deleteTask(taskId);
    loadTasks();
  }
};

  const getTasksByStatus = (status: TaskStatus) => {
    return tasks.filter((task) => task.status === status);
  };

  const formatDuration = (hours: number) => {
    if (!hours || hours === 0) return '0m';
    const h = Math.floor(hours);
    const m = Math.round((hours - h) * 60);
    if (h === 0) return `${m}m`;
    if (m === 0) return `${h}h`;
    return `${h}h ${m}m`;
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Kanban Board</h1>
          <p className="text-muted-foreground">Manage your tasks</p>
        </div>
        <Button onClick={() => { setEditingTask(null); setDialogOpen(true); }}>
          <RiAddLine className="h-4 w-4 mr-2" />
          Add Task
        </Button>
      </div>

      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragEnd={handleDragEnd}
        onDragStart={handleDragStart}
      >
        <div className="grid grid-cols-3 gap-4">
          {COLUMNS.map((column) => (
            <KanbanColumn
              key={column.id}
              id={column.id}
              title={column.title}
              tasks={getTasksByStatus(column.id)}
              totalTimes={totalTimes}
              onEditTask={handleEditTask}
              onDeleteTask={handleDeleteTask}
              onViewDetails={handleViewDetails}
            />
          ))}
        </div>
        <DragOverlay>
          {activeTask && (
            <TaskCard
              task={activeTask}
              totalTime={totalTimes[activeTask.id] || 0}
              onEdit={() => {}}
              onDelete={() => {}}
              onViewDetails={() => {}}
            />
          )}
        </DragOverlay>
      </DndContext>

      <TaskDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onSave={handleSaveTask}
        task={editingTask}
      />

      {viewingTask && viewDetailsOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={() => setViewDetailsOpen(false)}>
          <div className="bg-background p-6 rounded-lg shadow-lg max-w-lg w-full mx-4" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-4 h-4 rounded-full" style={{ backgroundColor: viewingTask.color }} />
                <h2 className="text-xl font-bold">{viewingTask.title}</h2>
              </div>
              <Button variant="ghost" size="icon" onClick={() => setViewDetailsOpen(false)}>
                <RiCloseLine className="h-5 w-5" />
              </Button>
            </div>
            
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-muted p-3 rounded-lg">
                  <div className="text-xs text-muted-foreground mb-1">Status</div>
                  <div className="font-medium capitalize">{viewingTask.status.replace('_', ' ')}</div>
                </div>
                <div className="bg-muted p-3 rounded-lg">
                  <div className="text-xs text-muted-foreground mb-1">Time Tracked</div>
                  <div className="font-medium flex items-center gap-1">
                    <RiTimeLine className="h-4 w-4" />
                    {formatDuration(totalTimes[viewingTask.id] || 0)}
                  </div>
                </div>
              </div>

              {taskPlans[viewingTask.id] && taskPlans[viewingTask.id].length > 0 && (
                <div className="bg-muted p-3 rounded-lg">
                  <div className="text-xs text-muted-foreground mb-2">Plans</div>
                  <div className="space-y-2">
                    {taskPlans[viewingTask.id].map(plan => (
                      <div key={plan.id} className="flex items-center justify-between text-sm">
                        <div className="flex items-center gap-2">
                          <RiArchiveLine className="h-4 w-4 text-blue-500" />
                          <span>{plan.name}</span>
                        </div>
                        <span className="text-muted-foreground">
                          {format(parseISO(plan.date), 'MMM d')} • {plan.startTime} - {plan.endTime}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {viewingTask.estimatedHours && (
                <div className="bg-muted p-3 rounded-lg">
                  <div className="text-xs text-muted-foreground mb-1">Estimated Hours</div>
                  <div className="font-medium">{viewingTask.estimatedHours}h</div>
                  <div className="mt-2">
                    <div className="flex justify-between text-xs text-muted-foreground mb-1">
                      <span>Progress</span>
                      <span>{Math.round(((totalTimes[viewingTask.id] || 0) / viewingTask.estimatedHours) * 100)}%</span>
                    </div>
                    <div className="h-2 bg-muted-foreground/20 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-primary rounded-full"
                        style={{ width: `${Math.min(100, ((totalTimes[viewingTask.id] || 0) / viewingTask.estimatedHours) * 100)}%` }}
                      />
                    </div>
                  </div>
                </div>
              )}

              {viewingTask.description && (
                <div className="bg-muted p-3 rounded-lg">
                  <div className="text-xs text-muted-foreground mb-1">Description</div>
                  <p className="text-sm">{viewingTask.description}</p>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 mt-6">
              <Button variant="outline" onClick={() => setViewDetailsOpen(false)}>Close</Button>
              <Button onClick={() => { setViewDetailsOpen(false); handleEditTask(viewingTask); }}>Edit Task</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
