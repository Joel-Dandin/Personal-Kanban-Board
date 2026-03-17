import { createFileRoute } from '@tanstack/react-router';
import { AppLayout } from '@/components/layout/AppLayout';
import { Timer } from '@/components/timer/Timer';

export const Route = createFileRoute('/timer')({
  component: TimerPage,
});

function TimerPage() {
  return (
    <AppLayout>
      <Timer />
    </AppLayout>
  );
}
