import { useState } from 'react';

import type { CurrentUser } from '@/utils/types/user';
import { Box, Divider } from '@mui/material';

import { ChangeEmailDialog } from './ChangeEmailDialog';
import { ChangeNameDialog } from './ChangeNameDialog';
import { ChangePasswordDialog } from './ChangePasswordDialog';
import { ProfileField } from './ProfileField';
import { ProfileSecurity } from './ProfileSecurity';

type ProfileFormProps = {
  user: CurrentUser;
};

export function ProfileForm({ user }: ProfileFormProps) {
  const [nameDialogOpen, setNameDialogOpen] = useState(false);
  const [emailDialogOpen, setEmailDialogOpen] = useState(false);
  const [passwordDialogOpen, setPasswordDialogOpen] = useState(false);

  return (
    <>
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          gap: 1.5,
        }}
      >
        <ProfileField
          label='Фамилия'
          name='lastName'
          value={user.lastName ?? ''}
          autoComplete='family-name'
          readOnly
        />

        <ProfileField
          label='Имя'
          name='firstName'
          value={user.firstName ?? ''}
          autoComplete='given-name'
          readOnly
        />

        <ProfileField
          label='Отчество'
          name='patronymic'
          value={user.patronymic ?? ''}
          autoComplete='additional-name'
          readOnly
          action={{
            label: 'Изменить ФИО',
            onClick: () => setNameDialogOpen(true),
          }}
        />

        <ProfileField
          label='Почта'
          name='email'
          type='email'
          value={user.email}
          autoComplete='email'
          readOnly
          action={{
            label: 'Изменить почту',
            onClick: () => setEmailDialogOpen(true),
          }}
        />
      </Box>

      <Divider sx={{ my: 3 }} />

      <ProfileSecurity onChangePassword={() => setPasswordDialogOpen(true)} />

      {nameDialogOpen && (
        <ChangeNameDialog
          values={{
            lastName: user.lastName ?? '',
            firstName: user.firstName ?? '',
            patronymic: user.patronymic ?? '',
          }}
          onClose={() => setNameDialogOpen(false)}
        />
      )}

      {emailDialogOpen && (
        <ChangeEmailDialog
          currentEmail={user.email}
          onClose={() => setEmailDialogOpen(false)}
        />
      )}

      {passwordDialogOpen && (
        <ChangePasswordDialog onClose={() => setPasswordDialogOpen(false)} />
      )}
    </>
  );
}
