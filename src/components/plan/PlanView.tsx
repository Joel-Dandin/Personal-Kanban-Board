import { useState, useEffect, useCallback, useRef } from 'react';
import { format, eachDayOfInterval, startOfMonth, endOfMonth, addMonths, subMonths, isSameMonth, isToday, parseISO, startOfWeek, endOfWeek } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RiArrowLeftSLine, RiArrowRightSLine, RiCloseLine, RiArchiveLine, RiTimeLine, RiAddLine, RiDeleteBinLine } from '@remixicon/react';
import type { Task, Plan } from '@/lib/models';
import { getAllTasks, createPlan, deletePlan, getPlansInRange, getSetting } from '@/lib/db';

export function PlanView() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [currentDate, setCurrentDate] = useState(() => new Date());
  const [calendarDays, setCalendarDays] = useState<Date[]>([]);
  const [selectedPlan, setSelectedPlan] = useState<Plan | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [newPlanName, setNewPlanName] = useState('');
  const [newPlanTaskId, setNewPlanTaskId] = useState<number | null>(null);
  const [newPlanDate, setNewPlanDate] = useState<string>('');
  const [newPlanStartTime, setNewPlanStartTime] = useState('09:00');
  const [newPlanEndTime, setNewPlanEndTime] = useState('17:30');
  const [dragStart, setDragStart] = useState<string | null>(null);
  const [dragEnd, setDragEnd] = useState<string | null>(null);
  const calendarRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    const monthStart = startOfMonth(currentDate);
    const monthEnd = endOfMonth(currentDate);
    const calStart = startOfWeek(monthStart);
    const calEnd = endOfWeek(monthEnd);
    setCalendarDays(eachDayOfInterval({ start: calStart, end: calEnd }));
    loadPlans();
  }, [currentDate]);

  const loadData = async () => {
    const allTasks = await getAllTasks() as Task[];
    setTasks(allTasks);
  };

  const loadPlans = async () => {
    const monthStart = startOfMonth(currentDate);
    const monthEnd = endOfMonth(currentDate);
    const start = format(monthStart, 'yyyy-MM-dd');
    const end = format(monthEnd, 'yyyy-MM-dd');
    const allPlans = await getPlansInRange(start, end) as Plan[];
    setPlans(allPlans);
  };

  const getPlansForDay = useCallback((day: Date) => {
    const dateStr = format(day, 'yyyy-MM-dd');
    return plans.filter(plan => plan.date === dateStr);
  }, [plans]);

  const getTaskForPlan = (plan: Plan) => {
    return tasks.find(t => t.id === plan.taskId);
  };

  const handleMouseDown = (day: Date) => {
    const dateStr = format(day, 'yyyy-MM-dd');
    setDragStart(dateStr);
    setDragEnd(dateStr);
    setNewPlanDate(dateStr);
    setIsCreating(true);
    setNewPlanName('');
    setNewPlanTaskId(null);
  };

  const handleMouseEnter = (day: Date) => {
    if (isCreating && dragStart) {
      const dateStr = format(day, 'yyyy-MM-dd');
      setDragEnd(dateStr);
    }
  };

  const handleMouseUp = () => {
    if (isCreating && dragStart && dragEnd) {
      setIsCreating(true);
    }
  };

  const createNewPlan = async () => {
    if (!newPlanName.trim() || !newPlanTaskId || !newPlanDate) return;

    await createPlan({
      taskId: newPlanTaskId,
      name: newPlanName,
      date: newPlanDate,
      startTime: newPlanStartTime,
      endTime: newPlanEndTime,
    });

    await loadPlans();
    setIsCreating(false);
    setDragStart(null);
    setDragEnd(null);
    setNewPlanName('');
    setNewPlanTaskId(null);
  };

  const handleDeletePlan = async (planId: number) => {
    if (confirm('Are you sure you want to delete this plan?')) {
      await deletePlan(planId);
      await loadPlans();
      setSelectedPlan(null);
    }
  };

  const cancelCreate = () => {
    setIsCreating(false);
    setDragStart(null);
    setDragEnd(null);
    setNewPlanName('');
    setNewPlanTaskId(null);
  };

  const getTaskColor = (taskId: number) => {
    const task = tasks.find(t => t.id === taskId);
    return task?.color || '#3b82f6';
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Plan Calendar</h1>
          <p className="text-muted-foreground">Click to add plans for tasks</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={() => setCurrentDate(subMonths(currentDate, 1))}>
            <RiArrowLeftSLine className="h-4 w-4" />
          </Button>
          <span className="text-lg font-semibold min-w-[140px] text-center">
            {format(currentDate, 'MMMM yyyy')}
          </span>
          <Button variant="outline" size="icon" onClick={() => setCurrentDate(addMonths(currentDate, 1))}>
            <RiArrowRightSLine className="h-4 w-4" />
          </Button>
          <Button variant="outline" size="sm" onClick={() => setCurrentDate(new Date())}>
            Today
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-px bg-border border rounded-lg overflow-hidden">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
          <div key={day} className="bg-muted/30 p-2 text-center text-sm font-medium">
            {day}
          </div>
        ))}
      </div>

      <div 
        ref={calendarRef}
        className="grid grid-cols-7 gap-px bg-border border rounded-lg overflow-hidden"
        onMouseUp={handleMouseUp}
      >
        {calendarDays.map((day, idx) => {
          const dateStr = format(day, 'yyyy-MM-dd');
          const dayPlans = getPlansForDay(day);
          const isCurrentMonth = isSameMonth(day, currentDate);
          const isInDrag = dragStart && dragEnd && dateStr >= (dragStart < dragEnd ? dragStart : dragEnd) && dateStr <= (dragStart < dragEnd ? dragEnd : dragStart);

          return (
            <div
              key={idx}
              className={`min-h-[120px] p-1 bg-background transition-colors cursor-pointer ${
                !isCurrentMonth ? 'bg-muted/30' : ''
              } ${isToday(day) ? 'bg-blue-50 dark:bg-blue-950' : ''} ${
                isInDrag ? 'bg-blue-100 dark:bg-blue-900/30' : ''
              }`}
              onMouseDown={() => handleMouseDown(day)}
              onMouseEnter={() => handleMouseEnter(day)}
            >
              <div className={`text-sm font-medium mb-1 ${
                isToday(day) ? 'text-blue-600 font-bold' : ''
              } ${!isCurrentMonth ? 'text-muted-foreground' : ''}`}>
                {format(day, 'd')}
              </div>
              <div className="space-y-1">
                {dayPlans.slice(0, 4).map((plan) => {
                  const task = getTaskForPlan(plan);
                  return (
                    <div
                      key={plan.id}
                      className="text-xs px-1.5 py-0.5 rounded truncate text-white cursor-pointer hover:opacity-80"
                      style={{ backgroundColor: getTaskColor(plan.taskId) }}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedPlan(plan);
                      }}
                      title={`${plan.name} - ${task?.title || 'Unknown'}`}
                    >
                      <div className="font-medium truncate">{plan.name}</div>
                      <div className="text-[10px] opacity-80 flex items-center gap-0.5">
                        <RiTimeLine className="h-2 w-2" />
                        {plan.startTime} - {plan.endTime}
                      </div>
                    </div>
                  );
                })}
                {dayPlans.length > 4 && (
                  <div className="text-xs text-muted-foreground">+{dayPlans.length - 4} more</div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {isCreating && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={cancelCreate}>
          <div className="bg-background p-4 rounded-lg shadow-lg max-w-md w-full mx-4" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Create New Plan</h3>
              <Button variant="ghost" size="icon" onClick={cancelCreate}>
                <RiCloseLine className="h-4 w-4" />
              </Button>
            </div>
            <div className="space-y-4">
              <div className="text-sm text-muted-foreground">
                Date: {newPlanDate && format(parseISO(newPlanDate), 'MMM d, yyyy')}
              </div>
              <div className="grid gap-2">
                <Label>Select Task</Label>
                <select 
                  className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                  value={newPlanTaskId || ''}
                  onChange={e => setNewPlanTaskId(Number(e.target.value))}
                >
                  <option value="">Select a task...</option>
                  {tasks.map(task => (
                    <option key={task.id} value={task.id}>{task.title}</option>
                  ))}
                </select>
              </div>
              <div className="grid gap-2">
                <Label>Plan Name</Label>
                <Input
                  value={newPlanName}
                  onChange={e => setNewPlanName(e.target.value)}
                  placeholder="e.g., Morning session, Sprint 1"
                  autoFocus
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label>Start Time</Label>
                  <Input
                    type="time"
                    value={newPlanStartTime}
                    onChange={e => setNewPlanStartTime(e.target.value)}
                  />
                </div>
                <div className="grid gap-2">
                  <Label>End Time</Label>
                  <Input
                    type="time"
                    value={newPlanEndTime}
                    onChange={e => setNewPlanEndTime(e.target.value)}
                  />
                </div>
              </div>
              <div className="flex gap-2 justify-end">
                <Button variant="outline" onClick={cancelCreate}>Cancel</Button>
                <Button onClick={createNewPlan} disabled={!newPlanName.trim() || !newPlanTaskId}>Create Plan</Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {selectedPlan && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={() => setSelectedPlan(null)}>
          <div className="bg-background p-4 rounded-lg shadow-lg max-w-md w-full mx-4" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: getTaskColor(selectedPlan.taskId) }} />
                <h3 className="text-lg font-semibold">{selectedPlan.name}</h3>
              </div>
              <Button variant="ghost" size="icon" onClick={() => setSelectedPlan(null)}>
                <RiCloseLine className="h-4 w-4" />
              </Button>
            </div>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Task:</span>
                <span>{getTaskForPlan(selectedPlan)?.title || 'Unknown'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Date:</span>
                <span>{format(parseISO(selectedPlan.date), 'MMM d, yyyy')}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Time:</span>
                <span>{selectedPlan.startTime} - {selectedPlan.endTime}</span>
              </div>
              <div className="flex justify-end gap-2 mt-4">
                <Button variant="destructive" size="sm" onClick={() => handleDeletePlan(selectedPlan.id)}>
                  <RiDeleteBinLine className="h-4 w-4 mr-1" />
                  Delete Plan
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="text-sm text-muted-foreground">
        Click on a day to create a plan for a task
      </div>
    </div>
  );
}
