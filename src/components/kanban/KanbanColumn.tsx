import { useDroppable } from '@dnd-kit/core';
import {
  SortableContext,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import type { Task } from '@/lib/models';
import { TaskCard } from './TaskCard';

interface KanbanColumnProps {
  id: string;
  title: string;
  tasks: Task[];
  totalTimes: Record<number, number>;
  onEditTask: (task: Task) => void;
  onDeleteTask: (taskId: number) => void;
  onViewDetails: (task: Task) => void;
}

export function KanbanColumn({
  id,
  title,
  tasks,
  totalTimes,
  onEditTask,
  onDeleteTask,
  onViewDetails,
}: KanbanColumnProps) {
  const { setNodeRef, isOver } = useDroppable({ id });

  return (
    <div
      ref={setNodeRef}
      className={`flex flex-col gap-3 p-4 rounded-lg bg-muted/30 min-h-[500px] transition-colors ${
        isOver ? 'bg-muted/50' : ''
      }`}
    >
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-sm">{title}</h3>
        <span className="text-xs bg-muted px-2 py-0.5 rounded-full">
          {tasks.length}
        </span>
      </div>
      <SortableContext items={tasks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
        <div className="flex flex-col gap-3">
          {tasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              totalTime={totalTimes[task.id] || 0}
              onEdit={onEditTask}
              onDelete={onDeleteTask}
              onViewDetails={onViewDetails}
            />
          ))}
        </div>
      </SortableContext>
    </div>
  );
}
