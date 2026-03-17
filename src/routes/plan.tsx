import { createFileRoute } from '@tanstack/react-router';
import { AppLayout } from '@/components/layout/AppLayout';
import { PlanView } from '@/components/plan/PlanView';

export const Route = createFileRoute('/plan')({
  component: PlanPage,
});

function PlanPage() {
  return (
    <AppLayout>
      <PlanView />
    </AppLayout>
  );
}
