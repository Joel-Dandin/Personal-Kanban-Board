import { createFileRoute } from '@tanstack/react-router';
import { AppLayout } from '@/components/layout/AppLayout';
import { TimeGrid } from '@/components/time/TimeGrid';

export const Route = createFileRoute('/time')({
  component: TimePage,
});

function TimePage() {
  return (
    <AppLayout>
      <TimeGrid />
    </AppLayout>
  );
}
