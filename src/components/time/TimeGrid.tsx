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
import { RiArrowLeftSLine, RiArrowRightSLine, RiTimeLine } from '@remixicon/react';
import type { Task, TimeEntry } from '@/lib/models';
import { getAllTasks, getTimeEntriesInRange, getSetting } from '@/lib/db';

export function TimeGrid() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [timeEntries, setTimeEntries] = useState<TimeEntry[]>([]);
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
      const end = format(
        addDays(viewStartDate, viewDays - 1),
        'yyyy-MM-dd'
      );
      const entries = await getTimeEntriesInRange(start, end) as TimeEntry[];
      setTimeEntries(entries);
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

  const calculatePosition = (startTime: string, duration: number) => {
    const [hours, minutes] = startTime.split(':').map(Number);
    const startMinutes = hours * 60 + minutes;
    const workStartMinutes = workStartHour * 60;
    const PIXELS_PER_MINUTE = 1;
    const top = (startMinutes - workStartMinutes) * PIXELS_PER_MINUTE;
    const height = duration * 60 * PIXELS_PER_MINUTE;
    return { top, height: Math.max(height, 20) };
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

  const formatDuration = (hours: number) => {
    const h = Math.floor(hours);
    const m = Math.round((hours - h) * 60);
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

            {days.map((day) => (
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

                {getEntriesForDay(day).map((entry) => {
                  const task = tasks.find((t) => t.id === entry.taskId);
                  if (!task) return null;
                  const { top, height } = calculatePosition(
                    entry.startTime,
                    entry.duration
                  );
                  return (
                    <div
                      key={entry.id}
                      className="absolute left-1 right-1 rounded px-1 py-0.5 text-xs text-white overflow-hidden"
                      style={{
                        top: `${top}px`,
                        height: `${height}px`,
                        backgroundColor: task.color,
                      }}
                    >
                      <div className="font-medium truncate">{task.title}</div>
                      <div className="opacity-80 truncate">
                        {entry.startTime} - {formatDuration(entry.duration)}
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}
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
