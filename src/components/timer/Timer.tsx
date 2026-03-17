import { useState, useEffect, useRef } from 'react';
import { format } from 'date-fns';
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
import {
  RiPlayFill,
  RiStopFill,
  RiTimerLine,
} from '@remixicon/react';
import type { Task } from '@/lib/models';
import {
  getAllTasks,
  createTimeEntry,
  updateTimeEntry,
  getSetting,
} from '@/lib/db';

interface ActiveTimer {
  taskId: number;
  startTime: Date;
  entryId: number;
}

export function Timer() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [activeTimer, setActiveTimer] = useState<ActiveTimer | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [selectedTaskId, setSelectedTaskId] = useState<string>('');
  const [workStartHour, setWorkStartHour] = useState(9);
  const [workEndHour, setWorkEndHour] = useState(17.5);
  const intervalRef = useRef<number | null>(null);

  useEffect(() => {
    const load = async () => {
      const allTasks = await getAllTasks() as Task[];
      setTasks(allTasks.filter((t) => t.status !== 'done'));
      setWorkStartHour(parseFloat(await getSetting('workStartHour') || '9'));
      setWorkEndHour(parseFloat(await getSetting('workEndHour') || '17.5'));
    };
    load();
    loadActiveTimer();
  }, []);

  const loadActiveTimer = () => {
    const saved = localStorage.getItem('activeTimer');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        const startTime = new Date(parsed.startTime);
        setActiveTimer({
          taskId: parsed.taskId,
          startTime,
          entryId: parsed.entryId,
        });
        setSelectedTaskId(parsed.taskId.toString());
        setElapsed(Math.floor((Date.now() - startTime.getTime()) / 1000));
      } catch {
        localStorage.removeItem('activeTimer');
      }
    }
  };

  useEffect(() => {
    if (activeTimer) {
      intervalRef.current = window.setInterval(() => {
        setElapsed(Math.floor((Date.now() - activeTimer.startTime.getTime()) / 1000));
      }, 1000);
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    }
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [activeTimer]);

  const isWithinWorkHours = () => {
    const now = new Date();
    const currentHour = now.getHours() + now.getMinutes() / 60;
    const dayOfWeek = now.getDay();
    return dayOfWeek >= 1 && dayOfWeek <= 5 && currentHour >= workStartHour && currentHour <= workEndHour;
  };

  const formatTime = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const handleStart = async () => {
    if (!selectedTaskId) return;

    if (!isWithinWorkHours()) {
      alert(`Timer can only be started within work hours (${workStartHour}:00 - ${workEndHour}:00)`);
      return;
    }

    const now = new Date();
    const today = format(now, 'yyyy-MM-dd');
    const timeStr = format(now, 'HH:mm');

    const entryId = await createTimeEntry({
      taskId: parseInt(selectedTaskId),
      date: today,
      startTime: timeStr,
      endTime: null,
      duration: 0,
    });

    const timer: ActiveTimer = {
      taskId: parseInt(selectedTaskId),
      startTime: now,
      entryId,
    };

    setActiveTimer(timer);
    setElapsed(0);

    localStorage.setItem('activeTimer', JSON.stringify({
      taskId: timer.taskId,
      startTime: now.toISOString(),
      entryId: timer.entryId,
    }));

    const task = tasks.find((t) => t.id === parseInt(selectedTaskId));
    if (task && task.status === 'todo') {
      const allTasks = await getAllTasks() as Task[];
      setTasks(allTasks.filter((t) => t.status !== 'done'));
    }
  };

  const handleStop = async () => {
    if (!activeTimer) return;

    const now = new Date();
    const duration = (now.getTime() - activeTimer.startTime.getTime()) / (1000 * 60 * 60);

    const today = format(now, 'yyyy-MM-dd');
    const endTime = format(now, 'HH:mm');

    await updateTimeEntry(activeTimer.entryId, {
      endTime,
      duration: Math.round(duration * 100) / 100,
    });

    setActiveTimer(null);
    setElapsed(0);
    setSelectedTaskId('');
    localStorage.removeItem('activeTimer');
    
    const allTasks = await getAllTasks() as Task[];
    setTasks(allTasks.filter((t) => t.status !== 'done'));
  };

  const activeTask = activeTimer ? tasks.find((t) => t.id === activeTimer.taskId) : null;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Timer</h1>
        <p className="text-muted-foreground">Track time spent on tasks</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <RiTimerLine className="h-5 w-5" />
            {activeTask ? 'Running' : 'Start Timer'}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {activeTask && (
            <div className="flex items-center gap-2 p-3 rounded-lg bg-primary/10">
              <div
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: activeTask.color }}
              />
              <span className="font-medium">{activeTask.title}</span>
            </div>
          )}

          <div className="text-4xl font-mono text-center py-4">
            {formatTime(elapsed)}
          </div>

          {!activeTask && (
            <div className="space-y-2">
              <Label>Select Task</Label>
              <Select
                value={selectedTaskId}
                onValueChange={setSelectedTaskId}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Choose a task..." />
                </SelectTrigger>
                <SelectContent>
                  {tasks.map((task) => (
                    <SelectItem key={task.id} value={task.id.toString()}>
                      <div className="flex items-center gap-2">
                        <div
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: task.color }}
                        />
                        {task.title}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="flex gap-2">
            {!activeTask ? (
              <Button
                className="w-full"
                onClick={handleStart}
                disabled={!selectedTaskId || !isWithinWorkHours()}
              >
                <RiPlayFill className="h-4 w-4 mr-2" />
                Start
              </Button>
            ) : (
              <Button
                className="w-full"
                variant="destructive"
                onClick={handleStop}
              >
                <RiStopFill className="h-4 w-4 mr-2" />
                Stop
              </Button>
            )}
          </div>

          {!isWithinWorkHours() && !activeTask && (
            <p className="text-xs text-muted-foreground text-center">
              Timer can only be used within work hours ({workStartHour}:00 - {workEndHour}:00)
            </p>
          )}
        </CardContent>
      </Card>

      {tasks.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Available Tasks</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {tasks.slice(0, 5).map((task) => (
              <div key={task.id} className="flex items-center gap-2 text-sm">
                <div
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: task.color }}
                />
                <span className="truncate">{task.title}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
