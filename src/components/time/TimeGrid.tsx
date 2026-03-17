import { useState, useEffect, useMemo } from 'react';
import {
  format,
  eachDayOfInterval,
  addDays,
} from 'date-fns';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { RiArrowLeftSLine, RiArrowRightSLine, RiTimeLine, RiArchiveLine } from '@remixicon/react';
import type { Task, TimeEntry, Plan } from '@/lib/models';
import { getAllTasks, getTimeEntriesInRange, getPlansInRange, getSetting } from '@/lib/db';

export function TimeGrid() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [timeEntries, setTimeEntries] = useState<TimeEntry[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [viewStartDate, setViewStartDate] = useState(() => {
    const today = new Date();
    const dayOfWeek = today.getDay();
    const monday = new Date(today);
    monday.setDate(today.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1));
    return monday;
  });
  const [viewDays, setViewDays] = useState(7);
  const [workStartHour, setWorkStartHour] = useState(9);
  const [workEndHour, setWorkEndHour] = useState(17.5);

  useEffect(() => {
    const load = async () => {
      const allTasks = await getAllTasks() as Task[];
      setTasks(allTasks);
      setWorkStartHour(parseFloat(await getSetting('workStartHour') || '9'));
      setWorkEndHour(parseFloat(await getSetting('workEndHour') || '17.5'));
    };
    load();
  }, []);

  useEffect(() => {
    const loadEntries = async () => {
      const start = format(viewStartDate, 'yyyy-MM-dd');
      const end = format(addDays(viewStartDate, viewDays - 1), 'yyyy-MM-dd');
      const entries = await getTimeEntriesInRange(start, end) as TimeEntry[];
      setTimeEntries(entries);
      const allPlans = await getPlansInRange(start, end) as Plan[];
      setPlans(allPlans);
    };
    loadEntries();
  }, [viewStartDate, viewDays]);

  const days = useMemo(() => {
    const end = addDays(viewStartDate, viewDays - 1);
    return eachDayOfInterval({ start: viewStartDate, end });
  }, [viewStartDate, viewDays]);

  const hours = useMemo(() => {
    const result = [];
    for (let h = Math.floor(workStartHour); h < Math.ceil(workEndHour); h++) {
      result.push(h);
    }
    return result;
  }, [workStartHour, workEndHour]);

  const getEntriesForDay = (day: Date) => {
    const dateStr = format(day, 'yyyy-MM-dd');
    return timeEntries.filter((entry) => entry.date === dateStr);
  };

  const getPlansForDay = (day: Date) => {
    const dateStr = format(day, 'yyyy-MM-dd');
    return plans.filter(plan => plan.date === dateStr);
  };

  const getTaskForEntry = (taskId: number) => {
    return tasks.find(t => t.id === taskId);
  };

  const calculatePosition = (startTime: string, duration: number) => {
    if (!startTime) return { top: 0, height: 20 };
    const [h, minutes] = startTime.split(':').map(Number);
    const startMinutes = h * 60 + minutes;
    const workStartMinutes = workStartHour * 60;
    const PIXELS_PER_MINUTE = 1;
    const top = (startMinutes - workStartMinutes) * PIXELS_PER_MINUTE;
    const height = duration * 60 * PIXELS_PER_MINUTE;
    return { top, height: Math.max(height, 20) };
  };

  const calculatePlanPosition = (plan: Plan) => {
    if (!plan.startTime || !plan.endTime) {
      return { top: 0, height: 60 };
    }
    const [startH, startM] = plan.startTime.split(':').map(Number);
    const [endH, endM] = plan.endTime.split(':').map(Number);
    const startMinutes = startH * 60 + startM;
    const endMinutes = endH * 60 + endM;
    const workStartMinutes = workStartHour * 60;
    const PIXELS_PER_MINUTE = 1;
    
    const top = startMinutes - workStartMinutes;
    const height = endMinutes - startMinutes;
    
    return {
      top: Math.max(top, 0),
      height: Math.max(height - 4, 20),
    };
  };

  const calculateParallelPositions = <T extends { startTime: string; endTime: string }>(items: T[]) => {
    if (items.length === 0) return [];
    
    const validItems = items.filter(item => item.startTime && item.endTime);
    if (validItems.length === 0) return [];
    
    const sorted = [...validItems].sort((a, b) => {
      const [aH, aM] = (a.startTime || '09:00').split(':').map(Number);
      const [bH, bM] = (b.startTime || '09:00').split(':').map(Number);
      return (aH * 60 + aM) - (bH * 60 + bM);
    });
    
    const positions: { item: T; top: number; height: number; column: number }[] = [];
    const columns: { endTime: string }[] = [];
    
    for (const item of sorted) {
      const [startH, startM] = (item.startTime || '09:00').split(':').map(Number);
      const [endH, endM] = (item.endTime || '17:30').split(':').map(Number);
      const startMinutes = startH * 60 + startM;
      const endMinutes = endH * 60 + endM;
      
      let column = 0;
      for (let i = 0; i < columns.length; i++) {
        const [colEndH, colEndM] = (columns[i].endTime || '17:30').split(':').map(Number);
        const colEndMinutes = colEndH * 60 + colEndM;
        if (colEndMinutes <= startMinutes) {
          column = i;
          break;
        }
        column = i + 1;
      }
      
      if (columns[column]) {
        columns[column] = { endTime: item.endTime || '17:30' };
      } else {
        columns.push({ endTime: item.endTime || '17:30' });
      }
      
      const workStartMinutes = workStartHour * 60;
      const PIXELS_PER_MINUTE = 1;
      
      positions.push({
        item,
        top: startMinutes - workStartMinutes,
        height: endMinutes - startMinutes,
        column,
      });
    }
    
    return positions;
  };

  const navigateWeek = (direction: 'prev' | 'next') => {
    const daysToAdd = direction === 'next' ? 7 : -7;
    setViewStartDate(addDays(viewStartDate, daysToAdd));
  };

  const goToToday = () => {
    const today = new Date();
    const dayOfWeek = today.getDay();
    const monday = new Date(today);
    monday.setDate(today.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1));
    setViewStartDate(monday);
  };

  const formatDuration = (hrs: number) => {
    const h = Math.floor(hrs);
    const m = Math.round((hrs - h) * 60);
    if (h === 0) return `${m}m`;
    if (m === 0) return `${h}h`;
    return `${h}h ${m}m`;
  };

  const getTotalForDay = (day: Date) => {
    const entries = getEntriesForDay(day);
    return entries.reduce((sum, entry) => sum + entry.duration, 0);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Time Grid</h1>
          <p className="text-muted-foreground">View time spent on tasks</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={goToToday}>
            Today
          </Button>
          <Button variant="outline" size="icon" onClick={() => navigateWeek('prev')}>
            <RiArrowLeftSLine className="h-4 w-4" />
          </Button>
          <Button variant="outline" size="icon" onClick={() => navigateWeek('next')}>
            <RiArrowRightSLine className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="flex gap-2 items-center">
        <Label>View:</Label>
        <Select value={viewDays.toString()} onValueChange={(v) => setViewDays(parseInt(v))}>
          <SelectTrigger className="w-[120px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="3">3 Days</SelectItem>
            <SelectItem value="5">5 Days</SelectItem>
            <SelectItem value="7">7 Days</SelectItem>
            <SelectItem value="14">14 Days</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="border rounded-lg overflow-x-auto">
        <div className="flex border-b bg-muted/30 min-w-[800px]">
          <div className="w-16 flex-shrink-0 p-2 text-xs font-medium text-muted-foreground border-r">
            Time
          </div>
          {days.map((day) => (
            <div
              key={day.toISOString()}
              className="flex-1 p-2 text-center border-r last:border-r-0 min-w-[100px]"
            >
              <div className="text-xs text-muted-foreground">
                {format(day, 'EEE')}
              </div>
              <div className="text-sm font-medium">{format(day, 'd')}</div>
              <div className="text-xs text-muted-foreground flex items-center justify-center gap-1">
                <RiTimeLine className="h-3 w-3" />
                {formatDuration(getTotalForDay(day))}
              </div>
            </div>
          ))}
        </div>

        <div className="relative overflow-auto max-h-[600px] min-w-[800px]">
          <div className="flex">
            <div className="w-16 flex-shrink-0 border-r">
              {hours.map((hour) => (
                <div
                  key={hour}
                  className="border-b h-[60px] text-xs text-muted-foreground p-1"
                >
                  {hour}:00
                </div>
              ))}
            </div>

            {days.map((day) => {
              const dayPlans = getPlansForDay(day);
              const dayEntries = getEntriesForDay(day);
              const planPositions = calculateParallelPositions(dayPlans);
              const entryPositions = calculateParallelPositions(dayEntries);
              const maxColumns = Math.max(
                planPositions.length > 0 ? Math.max(...planPositions.map(p => p.column)) + 1 : 0,
                entryPositions.length > 0 ? Math.max(...entryPositions.map(p => p.column)) + 1 : 0
              );
              
              return (
                <div key={day.toISOString()} className="flex-1 border-r last:border-r-0 relative min-w-[100px]">
                  {hours.map((hour) => (
                    <div
                      key={hour}
                      className="border-b h-[60px] bg-background/50"
                      style={{
                        backgroundImage:
                          hour === Math.floor(workStartHour)
                            ? 'linear-gradient(to bottom, transparent 50%, var(--muted) 50%)'
                            : undefined,
                      }}
                    />
                  ))}

                  {planPositions.map((pos, idx) => {
                    const task = getTaskForEntry(pos.item.taskId);
                    const columnWidth = maxColumns > 1 ? 100 / maxColumns : 100;
                    const left = pos.column * columnWidth;
                    const width = columnWidth - 2;
                    
                    return (
                      <div
                        key={`plan-${idx}`}
                        className="absolute rounded border-2 border-dashed px-1 py-0.5 text-xs overflow-hidden"
                        style={{
                          top: `${pos.top}px`,
                          height: `${pos.height}px`,
                          left: `${left}%`,
                          width: `${width}%`,
                          backgroundColor: `${task?.color || '#3b82f6'}20`,
                          borderColor: task?.color || '#3b82f6',
                        }}
                        title={pos.item.name}
                      >
                        <div className="font-medium truncate flex items-center gap-1" style={{ color: task?.color || '#3b82f6' }}>
                          <RiArchiveLine className="h-3 w-3 flex-shrink-0" />
                          <span className="truncate">{pos.item.name}</span>
                        </div>
                      </div>
                    );
                  })}

                  {entryPositions.map((pos, idx) => {
                    const task = getTaskForEntry(pos.item.taskId);
                    const columnWidth = maxColumns > 1 ? 100 / maxColumns : 100;
                    const left = pos.column * columnWidth;
                    const width = columnWidth - 2;
                    
                    return (
                      <div
                        key={`entry-${idx}`}
                        className="absolute rounded px-1 py-0.5 text-xs text-white overflow-hidden z-10"
                        style={{
                          top: `${pos.top}px`,
                          height: `${pos.height}px`,
                          left: `${left}%`,
                          width: `${width}%`,
                          backgroundColor: task?.color || '#3b82f6',
                        }}
                      >
                        <div className="font-medium truncate">{task?.title || 'Unknown'}</div>
                        <div className="opacity-80 truncate text-[10px]">
                          {pos.item.startTime} - {formatDuration(pos.item.duration)}
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {tasks.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Task Legend</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {tasks.map((task) => (
                <div
                  key={task.id}
                  className="flex items-center gap-1.5 text-xs"
                >
                  <div
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: task.color }}
                  />
                  <span>{task.title}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
