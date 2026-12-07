import { useEffect } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';

import { PageLayout } from '@/App/PageLayout';
import { PageHeaderTabs } from '@/components/PageHeaderTabs';
import { useAuth } from '@/utils/hooks/useAuth';
import { ROLES } from '@/utils/types/roles';
import PeopleAltOutlined from '@mui/icons-material/PeopleAltOutlined';
import StickyNote2Outlined from '@mui/icons-material/StickyNote2Outlined';

import { ModerationCardsTab } from './components/ModerationCardsTab';
import { ModerationUsersTab } from './components/ModerationUsersTab';

type ModerationTab = 'cards' | 'users';

export function ModerationPage() {
  const { user, isPending } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  useEffect(() => {
    const current = searchParams.get('tab');

    if (current !== 'users' && current !== 'cards') {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          next.set('tab', 'cards');
          return next;
        },
        { replace: true }
      );
    }
  }, [searchParams, setSearchParams]);

  if (isPending) {
    return (
      <PageLayout title='Согласование' isLoading>
        {null}
      </PageLayout>
    );
  }

  if (user?.role !== ROLES.Admin) {
    return <Navigate to='/base' replace />;
  }

  const tab: ModerationTab =
    searchParams.get('tab') === 'users' ? 'users' : 'cards';

  const changeTab = (next: string) => {
    setSearchParams({ tab: next }, { replace: true });
  };

  return (
    <PageLayout
      title='Согласование'
      headerTabs={
        <PageHeaderTabs
          value={tab}
          onChange={changeTab}
          ariaLabel='Разделы согласования'
          tabs={[
            {
              value: 'cards',
              label: 'Карточки',
              icon: <StickyNote2Outlined />,
            },
            {
              value: 'users',
              label: 'Пользователи',
              icon: <PeopleAltOutlined />,
            },
          ]}
        />
      }
    >
      {tab === 'cards' ? <ModerationCardsTab /> : <ModerationUsersTab />}
    </PageLayout>
  );
}
