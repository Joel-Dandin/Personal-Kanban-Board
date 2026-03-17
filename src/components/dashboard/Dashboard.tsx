import { useState, useEffect, useMemo } from 'react';
import { format, eachDayOfInterval, subDays, startOfWeek, endOfWeek, isSameDay, subMonths, startOfMonth, endOfMonth } from 'date-fns';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { RiTimeLine, RiCheckLine, RiProgress3Line, RiArchiveLine, RiCalendarLine } from '@remixicon/react';
import type { Task, TimeEntry, Plan } from '@/lib/models';
import { getAllTasks, getAllTimeEntries, getAllPlans, getSetting } from '@/lib/db';

export function Dashboard() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [timeEntries, setTimeEntries] = useState<TimeEntry[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [workHoursPerDay, setWorkHoursPerDay] = useState(8.5);

  useEffect(() => {
    const load = async () => {
      const allTasks = await getAllTasks() as Task[];
      const allEntries = await getAllTimeEntries() as TimeEntry[];
      const allPlans = await getAllPlans() as Plan[];
      const hours = await getSetting('workHoursPerDay');
      
      setTasks(allTasks);
      setTimeEntries(allEntries);
      setPlans(allPlans);
      setWorkHoursPerDay(parseFloat(hours || '8.5'));
    };
    load();
  }, []);

  const stats = useMemo(() => {
    const totalTasks = tasks.length;
    const completedTasks = tasks.filter(t => t.status === 'done').length;
    const inProgressTasks = tasks.filter(t => t.status === 'in_progress').length;
    const todoTasks = tasks.filter(t => t.status === 'todo').length;
    
    const totalTime = timeEntries.reduce((sum, e) => sum + e.duration, 0);
    const totalPlans = plans.length;
    
    const today = new Date();
    const todayStr = format(today, 'yyyy-MM-dd');
    const todayEntries = timeEntries.filter(e => e.date === todayStr);
    const todayTime = todayEntries.reduce((sum, e) => sum + e.duration, 0);
    
    const thisWeekStart = startOfWeek(today);
    const thisWeekEnd = endOfWeek(today);
    const weekEntries = timeEntries.filter(e => {
      const date = new Date(e.date);
      return date >= thisWeekStart && date <= thisWeekEnd;
    });
    const weekTime = weekEntries.reduce((sum, e) => sum + e.duration, 0);
    
    const thisMonthStart = startOfMonth(today);
    const thisMonthEnd = endOfMonth(today);
    const monthEntries = timeEntries.filter(e => {
      const date = new Date(e.date);
      return date >= thisMonthStart && date <= thisMonthEnd;
    });
    const monthTime = monthEntries.reduce((sum, e) => sum + e.duration, 0);
    
    return {
      totalTasks,
      completedTasks,
      inProgressTasks,
      todoTasks,
      totalTime,
      totalPlans,
      todayTime,
      weekTime,
      monthTime,
    };
  }, [tasks, timeEntries, plans]);

  const weeklyData = useMemo(() => {
    const today = new Date();
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const date = subDays(today, i);
      const dateStr = format(date, 'yyyy-MM-dd');
      const dayEntries = timeEntries.filter(e => e.date === dateStr);
      const dayTime = dayEntries.reduce((sum, e) => sum + e.duration, 0);
      days.push({
        date,
        name: format(date, 'EEE'),
        hours: dayTime,
      });
    }
    return days;
  }, [timeEntries]);

  const taskDistribution = useMemo(() => {
    const todo = tasks.filter(t => t.status === 'todo').length;
    const inProgress = tasks.filter(t => t.status === 'in_progress').length;
    const done = tasks.filter(t => t.status === 'done').length;
    return [
      { label: 'To Do', value: todo, color: '#6b7280' },
      { label: 'In Progress', value: inProgress, color: '#3b82f6' },
      { label: 'Done', value: done, color: '#22c55e' },
    ];
  }, [tasks]);

  const formatDuration = (hours: number) => {
    const h = Math.floor(hours);
    const m = Math.round((hours - h) * 60);
    if (h === 0) return `${m}m`;
    if (m === 0) return `${h}h`;
    return `${h}h ${m}m`;
  };

  const maxWeeklyHours = Math.max(...weeklyData.map(d => d.hours), 1);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="text-muted-foreground">Overview of your productivity</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <RiProgress3Line className="h-4 w-4" />
              Total Tasks
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalTasks}</div>
            <p className="text-xs text-muted-foreground">
              {stats.completedTasks} completed
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <RiTimeLine className="h-4 w-4" />
              Today
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatDuration(stats.todayTime)}</div>
            <p className="text-xs text-muted-foreground">
              {formatDuration(workHoursPerDay)} target
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <RiCalendarLine className="h-4 w-4" />
              This Week
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatDuration(stats.weekTime)}</div>
            <p className="text-xs text-muted-foreground">
              {formatDuration(workHoursPerDay * 5)} target
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <RiArchiveLine className="h-4 w-4" />
              Total Plans
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalPlans}</div>
            <p className="text-xs text-muted-foreground">
              This month
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Weekly Time Tracked</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-end justify-between gap-2 h-40">
              {weeklyData.map((day, idx) => (
                <div key={idx} className="flex-1 flex flex-col items-center gap-2">
                  <div className="w-full bg-primary rounded-t transition-all" style={{ height: `${(day.hours / maxWeeklyHours) * 100}%`, minHeight: day.hours > 0 ? '4px' : '0' }} />
                  <span className="text-xs text-muted-foreground">{day.name}</span>
                </div>
              ))}
            </div>
            <div className="mt-4 text-center">
              <span className="text-lg font-semibold">{formatDuration(stats.weekTime)}</span>
              <span className="text-muted-foreground text-sm"> this week</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Task Status</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {taskDistribution.map((item, idx) => (
                <div key={idx}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-muted-foreground">{item.label}</span>
                    <span className="font-medium">{item.value}</span>
                  </div>
                  <div className="h-2 bg-muted rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${stats.totalTasks > 0 ? (item.value / stats.totalTasks) * 100 : 0}%`,
                        backgroundColor: item.color,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-6 grid grid-cols-3 gap-4 text-center">
              <div>
                <div className="text-lg font-semibold">{stats.todoTasks}</div>
                <div className="text-xs text-muted-foreground">To Do</div>
              </div>
              <div>
                <div className="text-lg font-semibold">{stats.inProgressTasks}</div>
                <div className="text-xs text-muted-foreground">In Progress</div>
              </div>
              <div>
                <div className="text-lg font-semibold">{stats.completedTasks}</div>
                <div className="text-xs text-muted-foreground">Done</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid md:grid-cols-3 gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Time This Month</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{formatDuration(stats.monthTime)}</div>
            <p className="text-sm text-muted-foreground mt-2">
              {stats.totalTasks > 0 ? formatDuration(stats.monthTime / stats.totalTasks) : '0'} avg per task
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Total Time</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{formatDuration(stats.totalTime)}</div>
            <p className="text-sm text-muted-foreground mt-2">
              Across all tasks
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Completion Rate</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">
              {stats.totalTasks > 0 ? Math.round((stats.completedTasks / stats.totalTasks) * 100) : 0}%
            </div>
            <p className="text-sm text-muted-foreground mt-2">
              {stats.completedTasks} of {stats.totalTasks} tasks
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
