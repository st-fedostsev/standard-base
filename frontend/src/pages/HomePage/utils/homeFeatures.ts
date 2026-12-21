import type { ElementType } from 'react';

import { ROLES, type Role } from '@/utils/types/roles';
import FactCheckOutlined from '@mui/icons-material/FactCheckOutlined';
import GroupAddOutlined from '@mui/icons-material/GroupAddOutlined';
import LockOutlined from '@mui/icons-material/LockOutlined';
import NoteAddOutlined from '@mui/icons-material/NoteAddOutlined';
import SearchRounded from '@mui/icons-material/SearchRounded';
import SlideshowOutlined from '@mui/icons-material/SlideshowOutlined';

type HomeFeatureAction = {
  /** Маршрут, куда ведёт кнопка в окне подробностей. */
  to: string;
  label: string;
  /** Роли, которым доступно действие. */
  roles: readonly Role[];
};

export type HomeFeature = {
  id: string;
  title: string;
  description: string;
  details: string;
  icon: ElementType;
  action?: HomeFeatureAction;
};

export const HOME_FEATURES: HomeFeature[] = [
  {
    id: 'create-cards',
    title: 'Создавайте карточки стандартов',
    description:
      'Описывайте проверенные решения в единой структуре: категория, поток, отрасль, показатели «было → стало», мероприятия и обложка.',
    details:
      'Карточку можно заполнить вручную или загрузить готовую презентацию PPTX. Материал появится в базе с выбранным уровнем доступа. Создавать и импортировать карточки могут авторы и администраторы.',
    icon: NoteAddOutlined,
    action: {
      to: '/base',
      label: 'Перейти к созданию',
      roles: [ROLES.Author, ROLES.Admin],
    },
  },
  {
    id: 'find-practices',
    title: 'Находите нужные практики',
    description:
      'Ищите по названию, категории и дате создания. Авторы дополнительно видят статус, а администраторы — автора и доступ.',
    details:
      'Переключайте таблицу и карточки, чтобы выбрать удобный формат просмотра. Фильтры сохраняются в адресе страницы, поэтому ссылкой на найденную подборку можно поделиться с коллегой.',
    icon: SearchRounded,
    action: {
      to: '/base',
      label: 'Открыть базу',
      roles: Object.values(ROLES),
    },
  },
  {
    id: 'presentations',
    title: 'Обменивайтесь презентациями',
    description:
      'Импортируйте стандарты из PPTX и экспортируйте карточки обратно в презентацию — например, для совещания или рассылки.',
    details:
      'При импорте выберите файл PPTX, категорию и доступ к будущей карточке. Экспорт доступен из предпросмотра или меню карточки в базе. Импорт и экспорт доступны авторам и администраторам.',
    icon: SlideshowOutlined,
    action: {
      to: '/base',
      label: 'Перейти в базу',
      roles: [ROLES.Author, ROLES.Admin],
    },
  },
  {
    id: 'access',
    title: 'Управляйте доступом',
    description:
      'Выбирайте, кому доступна карточка: публичная, защищённая или приватная. Роли пользователей помогают разграничить чтение и редактирование.',
    details:
      'Гости видят только опубликованные публичные карточки, авторизованные пользователи — ещё и защищённые, авторы — свои материалы в любом статусе, администраторы — все карточки. Уровень доступа выбирается при создании или импорте материала.',
    icon: LockOutlined,
    action: {
      to: '/base',
      label: 'Открыть базу',
      roles: Object.values(ROLES),
    },
  },
  {
    id: 'moderation',
    title: 'Согласовывайте материалы',
    description:
      'Администратор может просматривать карточки и пользователей в разделе согласования, чтобы поддерживать порядок в базе знаний.',
    details:
      'Раздел «Согласование» доступен только администратору. Вкладки помогают отдельно работать с карточками и пользователями. Если вам нужно опубликовать материал, обратитесь к администратору.',
    icon: FactCheckOutlined,
    action: {
      to: '/moderation',
      label: 'Открыть согласование',
      roles: [ROLES.Admin],
    },
  },
  {
    id: 'invites',
    title: 'Приглашайте коллег',
    description:
      'Администратор приглашает пользователей по email и назначает роль. Приглашённый активирует аккаунт по ссылке из письма.',
    details:
      'В разделе «Пользователи» можно пригласить коллегу, изменить его роль или отозвать отправленное приглашение. Ссылка из письма действует семь дней. Управление приглашениями доступно администраторам.',
    icon: GroupAddOutlined,
    action: {
      to: '/users',
      label: 'Открыть пользователей',
      roles: [ROLES.Admin],
    },
  },
];
