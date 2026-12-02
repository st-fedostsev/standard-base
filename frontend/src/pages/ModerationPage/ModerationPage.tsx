import { Navigate, useSearchParams } from 'react-router-dom';

import { PageLayout } from '@/App/PageLayout';
import { PageHeaderTabs } from '@/components/PageHeaderTabs';
import { useAuth } from '@/utils/hooks/useAuth';
import { ROLES } from '@/utils/types/roles';
import DescriptionOutlined from '@mui/icons-material/DescriptionOutlined';
import PeopleOutlined from '@mui/icons-material/PeopleOutlined';

import { ModerationCardsTab } from './components/ModerationCardsTab';
import { ModerationUsersTab } from './components/ModerationUsersTab';

type ModerationTab = 'cards' | 'users';

export function ModerationPage() {
  const { user, isPending } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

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
    searchParams.get('tab') === 'cards' ? 'cards' : 'users';

  const changeTab = (next: string) => {
    setSearchParams(next === 'users' ? {} : { tab: next }, { replace: true });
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
              icon: <DescriptionOutlined />,
            },
            {
              value: 'users',
              label: 'Пользователи',
              icon: <PeopleOutlined />,
            },
          ]}
        />
      }
    >
      {tab === 'cards' ? <ModerationCardsTab /> : <ModerationUsersTab />}
    </PageLayout>
  );
}
