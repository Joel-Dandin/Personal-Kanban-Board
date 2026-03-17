import { createFileRoute } from '@tanstack/react-router';
import { AppLayout } from '@/components/layout/AppLayout';
import { KanbanBoard } from '@/components/kanban/KanbanBoard';

export const Route = createFileRoute('/kanban')({
  component: KanbanPage,
});

function KanbanPage() {
  return (
    <AppLayout>
      <KanbanBoard />
    </AppLayout>
  );
}
