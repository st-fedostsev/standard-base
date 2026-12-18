import { Navigate } from 'react-router-dom';

import { PageLayout } from '@/App/PageLayout';
import { useAuth } from '@/utils/hooks/useAuth';
import { ROLES } from '@/utils/types/roles';

import { EventsContent } from './EventsContent';

export function EventsPage() {
  const { user, isPending } = useAuth();

  if (isPending) {
    return (
      <PageLayout title='Журнал событий' isLoading>
        {null}
      </PageLayout>
    );
  }

  if (user?.role !== ROLES.Admin) {
    return <Navigate to='/base' replace />;
  }

  return <EventsContent />;
}
