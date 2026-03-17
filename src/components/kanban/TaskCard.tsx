import { format, differenceInDays, parseISO } from 'date-fns';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import type { Task } from '@/lib/models';
import { RiTimeLine, RiEditLine, RiDeleteBinLine } from '@remixicon/react';

interface TaskCardProps {
  task: Task;
  totalTime: number;
  onEdit: (task: Task) => void;
  onDelete: (taskId: number) => void;
}

export function TaskCard({ task, totalTime, onEdit, onDelete }: TaskCardProps) {
  const startDate = parseISO(task.startDate);
  const endDate = parseISO(task.endDate);
  const days = differenceInDays(endDate, startDate) + 1;

  const formatDuration = (hours: number) => {
    const h = Math.floor(hours);
    const m = Math.round((hours - h) * 60);
    if (h === 0) return `${m}m`;
    if (m === 0) return `${h}h`;
    return `${h}h ${m}m`;
  };

  return (
    <Card className="group cursor-move transition-all hover:shadow-md">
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
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>
            {format(startDate, 'MMM d')}
            {days > 1 && ` - ${format(endDate, 'MMM d')}`}
          </span>
          <div className="flex items-center gap-1">
            <RiTimeLine className="h-3 w-3" />
            <span>{formatDuration(totalTime)}</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
