import { useState, type FormEvent } from 'react';

import { AppForm } from '@/components/AppForm';
import { useToast } from '@/components/Toast';
import { api } from '@/utils/api';
import { getApiErrorMessage } from '@/utils/api/errors';
import { useAuth } from '@/utils/hooks/useAuth';
import type { CurrentUser } from '@/utils/types/user';
import { Box, Button, Divider } from '@mui/material';

import { ChangeEmailDialog } from './ChangeEmailDialog';
import { ChangeNameDialog } from './ChangeNameDialog';
import { ChangePasswordDialog } from './ChangePasswordDialog';
import { ProfileField } from './ProfileField';
import { ProfileSecurity } from './ProfileSecurity';
import {
  validateProfileName,
  type ProfileNameErrors,
  type ProfileNameValues,
} from './validation';

type ProfileFormProps = {
  user: CurrentUser;
};

export function ProfileForm({ user }: ProfileFormProps) {
  const { refreshUser } = useAuth();
  const { showToast } = useToast();

  const [values, setValues] = useState<ProfileNameValues>({
    lastName: user.lastName ?? '',
    firstName: user.firstName ?? '',
    patronymic: user.patronymic ?? '',
  });
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);

  const [nameDialogOpen, setNameDialogOpen] = useState(false);
  const [emailDialogOpen, setEmailDialogOpen] = useState(false);
  const [passwordDialogOpen, setPasswordDialogOpen] = useState(false);

  const errors: ProfileNameErrors = submitted
    ? validateProfileName(values)
    : {};

  const isDirty =
    values.lastName !== (user.lastName ?? '') ||
    values.firstName !== (user.firstName ?? '') ||
    values.patronymic !== (user.patronymic ?? '');

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (saving) return;

    setSubmitted(true);

    if (Object.keys(validateProfileName(values)).length > 0) return;

    setSaving(true);

    const nextValues: ProfileNameValues = {
      lastName: values.lastName.trim(),
      firstName: values.firstName.trim(),
      patronymic: values.patronymic.trim(),
    };

    try {
      await api.Profile.changeName({
        last_name: nextValues.lastName,
        first_name: nextValues.firstName,
        patronymic: nextValues.patronymic,
      });

      setValues(nextValues);
      await refreshUser();
      setSubmitted(false);

      showToast({ message: 'Данные сохранены', use: 'success' });
    } catch (error) {
      showToast({
        message: getApiErrorMessage(error, 'Не удалось сохранить данные'),
        use: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <AppForm onSubmit={handleSubmit}>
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
            value={values.lastName}
            autoComplete='family-name'
            readOnly
            errorText={errors.lastName}
            required
          />

          <ProfileField
            label='Имя'
            name='firstName'
            value={values.firstName}
            autoComplete='given-name'
            readOnly
            errorText={errors.firstName}
            required
          />

          <ProfileField
            label='Отчество'
            name='patronymic'
            value={values.patronymic}
            autoComplete='additional-name'
            readOnly
            errorText={errors.patronymic}
            action={{
              label: 'Изменить ФИО',
              onClick: () => setNameDialogOpen(true),
            }}
          />

          <ProfileField
            label='Email'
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

        <Box
          sx={{
            display: 'flex',
            justifyContent: 'flex-end',
            mt: 3,
          }}
        >
          <Button
            type='submit'
            variant='contained'
            disabled={saving || !isDirty}
            sx={{
              minWidth: 160,
              minHeight: 48,
              borderRadius: '4px',
              fontSize: '16px',
              fontWeight: 600,
              textTransform: 'uppercase',
            }}
          >
            {saving ? 'Сохранение...' : 'Сохранить'}
          </Button>
        </Box>
      </AppForm>

      {nameDialogOpen && (
        <ChangeNameDialog
          values={values}
          onApply={(nextValues) => {
            setValues(nextValues);
            setSubmitted(false);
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
