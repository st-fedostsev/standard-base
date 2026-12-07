import { Navigate } from 'react-router-dom';

import { PageLayout } from '@/App/PageLayout';
import { ProfileAvatar } from '@/components/Profile/ProfileAvatar';
import { ProfileForm } from '@/components/Profile/ProfileForm';
import { ProfileFrame } from '@/components/Profile/ProfileFrame';
import { useAuth } from '@/utils/hooks/useAuth';

export function ProfilePage() {
  const { user, isPending, isError, retryAuth } = useAuth();

  if (isPending) {
    return (
      <PageLayout title='Личный кабинет' isLoading>
        {null}
      </PageLayout>
    );
  }

  if (isError) {
    return (
      <PageLayout
        title='Личный кабинет'
        isError
        onRetry={() => void retryAuth()}
      >
        {null}
      </PageLayout>
    );
  }

  if (!user) {
    return <Navigate to='/login' replace />;
  }

  return (
    <PageLayout title='Личный кабинет'>
      <ProfileFrame avatar={<ProfileAvatar user={user} />}>
        <ProfileForm user={user} />
      </ProfileFrame>
    </PageLayout>
  );
}
