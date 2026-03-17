import { Link, useLocation } from '@tanstack/react-router';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { RiKanbanView, RiTimeLine, RiTimerLine, RiSettings4Line } from '@remixicon/react';

export function AppLayout({ children }: { children: React.ReactNode }) {
  const location = useLocation();

  const getActiveTab = () => {
    const path = location.pathname;
    if (path === '/' || path.includes('kanban')) return 'kanban';
    if (path.includes('time')) return 'time';
    if (path.includes('timer')) return 'timer';
    if (path.includes('settings')) return 'settings';
    return 'kanban';
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-xl font-bold">Task Manager</h1>
              <p className="text-sm text-muted-foreground">Personal Kanban Board</p>
            </div>
          </div>
          <Tabs value={getActiveTab()} className="w-full">
            <TabsList className="grid w-full max-w-md grid-cols-4">
              <TabsTrigger value="kanban" asChild>
                <Link to="/kanban" className="flex items-center gap-2">
                  <RiKanbanView className="h-4 w-4" />
                  <span className="hidden sm:inline">Kanban</span>
                </Link>
              </TabsTrigger>
              <TabsTrigger value="time" asChild>
                <Link to="/time" className="flex items-center gap-2">
                  <RiTimeLine className="h-4 w-4" />
                  <span className="hidden sm:inline">Time Grid</span>
                </Link>
              </TabsTrigger>
              <TabsTrigger value="timer" asChild>
                <Link to="/timer" className="flex items-center gap-2">
                  <RiTimerLine className="h-4 w-4" />
                  <span className="hidden sm:inline">Timer</span>
                </Link>
              </TabsTrigger>
              <TabsTrigger value="settings" asChild>
                <Link to="/settings" className="flex items-center gap-2">
                  <RiSettings4Line className="h-4 w-4" />
                  <span className="hidden sm:inline">Settings</span>
                </Link>
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
      </header>
      <main className="container mx-auto px-4 py-6">
        {children}
      </main>
    </div>
  );
}
