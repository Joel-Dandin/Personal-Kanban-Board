import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { format, parseISO } from 'date-fns';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { RiTimeLine, RiEditLine, RiDeleteBinLine, RiInformationLine } from '@remixicon/react';
import type { Task } from '@/lib/models';

interface TaskCardProps {
  task: Task;
  totalTime: number;
  onEdit: (task: Task) => void;
  onDelete: (taskId: number) => void;
  onViewDetails: (task: Task) => void;
}

export function TaskCard({ task, totalTime, onEdit, onDelete, onViewDetails }: TaskCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: task.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const formatDuration = (hours: number) => {
    if (!hours || hours === 0) return '0m';
    const h = Math.floor(hours);
    const m = Math.round((hours - h) * 60);
    if (h === 0) return `${m}m`;
    if (m === 0) return `${h}h`;
    return `${h}h ${m}m`;
  };

  const hasTimeTracked = totalTime > 0;
  const isOverPlanned = task.estimatedHours && totalTime > task.estimatedHours;
  const progressPercent = task.estimatedHours 
    ? Math.min(100, (totalTime / task.estimatedHours) * 100) 
    : 0;

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className="cursor-grab active:cursor-grabbing"
    >
      <Card 
        className={`group transition-all hover:shadow-md ${!hasTimeTracked ? 'bg-muted/50' : ''}`}
      >
        <CardHeader className="pb-2">
          <div className="flex items-start justify-between">
            <div
              className="w-3 h-3 rounded-full flex-shrink-0 mt-1"
              style={{ backgroundColor: task.color }}
            />
            <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                onClick={(e) => {
                  e.stopPropagation();
                  onViewDetails(task);
                }}
              >
                <RiInformationLine className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                onClick={(e) => {
                  e.stopPropagation();
                  onEdit(task);
                }}
              >
                <RiEditLine className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-destructive hover:text-destructive"
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete(task.id);
                }}
              >
                <RiDeleteBinLine className="h-4 w-4" />
              </Button>
            </div>
          </div>
          <CardTitle className="text-sm font-medium line-clamp-2">{task.title}</CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          {task.description && (
            <p className="text-xs text-muted-foreground line-clamp-2 mb-2">
              {task.description}
            </p>
          )}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span className="capitalize">{task.status.replace('_', ' ')}</span>
              <div className="flex items-center gap-1">
                <RiTimeLine className="h-3 w-3" />
                <span className={isOverPlanned ? 'text-red-500 font-medium' : ''}>
                  {formatDuration(totalTime)}
                </span>
              </div>
            </div>
            
            {task.estimatedHours && (
              <div className="relative h-1.5 bg-muted rounded-full overflow-hidden">
                <div
                  className={`absolute h-full rounded-full transition-all ${
                    isOverPlanned ? 'bg-red-500' : 'bg-primary'
                  }`}
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            )}
            
            {task.estimatedHours && (
              <div className="text-xs text-muted-foreground/70 flex justify-between">
                <span>Est: {formatDuration(task.estimatedHours)}</span>
                {isOverPlanned && (
                  <span className="text-red-500 font-medium">
                    +{formatDuration(totalTime - task.estimatedHours)} over
                  </span>
                )}
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
