import { useEffect } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';

import { PageLayout } from '@/App/PageLayout';
import { PageHeaderTabs } from '@/components/PageHeaderTabs';
import { useAuth } from '@/utils/hooks/useAuth';
import { ROLES } from '@/utils/types/roles';
import MailOutlineOutlined from '@mui/icons-material/MailOutlineOutlined';
import PeopleOutlined from '@mui/icons-material/PeopleOutlined';

import { InviteUserAction } from './components/InviteUserAction';
import { InvitesContent } from './InvitesContent';
import { UsersContent } from './UsersContent';

type UsersTab = 'active' | 'invited';

export function UsersPage() {
  const { user, isPending } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  useEffect(() => {
    const current = searchParams.get('tab');

    if (current !== 'active' && current !== 'invited') {
      setSearchParams({ tab: 'active' }, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  if (isPending) {
    return (
      <PageLayout title='Пользователи' isLoading>
        {null}
      </PageLayout>
    );
  }

  if (user?.role !== ROLES.Admin) {
    return <Navigate to='/base' replace />;
  }

  const tab: UsersTab =
    searchParams.get('tab') === 'invited' ? 'invited' : 'active';

  const changeTab = (next: string) => {
    setSearchParams({ tab: next }, { replace: true });
  };

  return (
    <PageLayout
      title='Пользователи'
      headerTabs={
        <PageHeaderTabs
          value={tab}
          onChange={changeTab}
          ariaLabel='Разделы пользователей'
          tabs={[
            {
              value: 'active',
              label: 'Активные',
              icon: <PeopleOutlined />,
            },
            {
              value: 'invited',
              label: 'Приглашённые',
              icon: <MailOutlineOutlined />,
            },
          ]}
        />
      }
      actions={<InviteUserAction />}
    >
      {tab === 'active' ? <UsersContent /> : <InvitesContent />}
    </PageLayout>
  );
}
