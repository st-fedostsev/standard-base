import { Navigate } from 'react-router-dom';

import { PageLayout } from '@/App/PageLayout';
import { ProfileAvatar } from '@/components/frame/ProfileAvatar';
import { ProfileForm } from '@/components/frame/ProfileForm';
import { ProfileFrame } from '@/components/frame/ProfileFrame';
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
        <ProfileForm
          key={`${user.id}:${user.lastName}:${user.firstName}:${user.patronymic ?? ''}`}
          user={user}
        />
      </ProfileFrame>
    </PageLayout>
  );
}
