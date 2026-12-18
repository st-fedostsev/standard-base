import {
  Navigate,
  Outlet,
  Route,
  createBrowserRouter,
  createRoutesFromElements,
} from 'react-router-dom';

import { AcceptInvitePage } from '@/pages/AuthPage/AcceptInvitePage';
import { LoginPage } from '@/pages/AuthPage/LoginPage';
import { RegisterPage } from '@/pages/AuthPage/RegisterPage';
import { GlobalRouterErrorPage } from '@/pages/ErrorPage/GlobalRouterErrorPage';
import { EventsPage } from '@/pages/EventsPage/EventsPage';
import { ModerationPage } from '@/pages/ModerationPage/ModerationPage';
import { ProfilePage } from '@/pages/ProfilePage/ProfilePage';
import { UsersPage } from '@/pages/UsersPage/UsersPage';

import { CardsPage } from '../pages/CardPage/CardsPage';
import { ContentLayout } from './ContentLayout';

export const router = createBrowserRouter(
  createRoutesFromElements(
    <Route element={<Outlet />} errorElement={<GlobalRouterErrorPage />}>
      <Route element={<Navigate to='/base' replace />} />

      {/* Публичные маршруты */}
      <Route path='/login' element={<LoginPage />} />
      <Route path='/register' element={<RegisterPage />} />
      <Route path='/accept-invite' element={<AcceptInvitePage />} />

      {/* Маршруты приложения */}
      <Route element={<ContentLayout />}>
        <Route path='base' element={<CardsPage />} />
        <Route path='moderation' element={<ModerationPage />} />
        <Route path='users' element={<UsersPage />} />
        <Route path='events' element={<EventsPage />} />
        <Route path='profile' element={<ProfilePage />} />
      </Route>
    </Route>
  )
);
