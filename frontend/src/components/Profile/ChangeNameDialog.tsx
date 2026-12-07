import { useState, type FormEvent } from 'react';

import { Input } from '@/components/Input';
import { useToast } from '@/components/Toast';
import { api } from '@/utils/api';
import { getApiErrorMessage } from '@/utils/api/errors';
import { useAuth } from '@/utils/hooks/useAuth';
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
} from '@mui/material';

import {
  validateProfileName,
  type ProfileNameErrors,
  type ProfileNameValues,
} from '@/utils/validation/auth';

type ChangeNameDialogProps = {
  values: ProfileNameValues;
  onClose: () => void;
};

export function ChangeNameDialog({ values, onClose }: ChangeNameDialogProps) {
  const { refreshUser } = useAuth();
  const { showToast } = useToast();

  const [formValues, setFormValues] = useState<ProfileNameValues>(values);
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [requestError, setRequestError] = useState<string | null>(null);

  const errors: ProfileNameErrors = submitted
    ? validateProfileName(formValues)
    : {};

  const updateField = (key: keyof ProfileNameValues, value: string) => {
    setFormValues((previous) => ({ ...previous, [key]: value }));
    setRequestError(null);
  };

  const closeDialog = () => {
    if (!saving) {
      onClose();
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (saving) return;

    setSubmitted(true);

    if (Object.keys(validateProfileName(formValues)).length > 0) return;

    const nextValues: ProfileNameValues = {
      lastName: formValues.lastName.trim(),
      firstName: formValues.firstName.trim(),
      patronymic: formValues.patronymic.trim(),
    };

    setRequestError(null);
    setSaving(true);

    try {
      await api.Profile.changeName({
        last_name: nextValues.lastName,
        first_name: nextValues.firstName,
        patronymic: nextValues.patronymic || null,
      });
    } catch (error) {
      setSaving(false);
      setRequestError(getApiErrorMessage(error, 'Не удалось сохранить данные'));
      return;
    }

    showToast({ message: 'Данные сохранены', use: 'success' });
    setSaving(false);
    onClose();

    // Обновление профиля не должно задерживать закрытие диалога.
    void refreshUser().catch(() => {
      showToast({
        message:
          'Данные сохранены, но профиль не обновился. Перезагрузите страницу.',
        use: 'warning',
      });
    });
  };

  return (
    <Dialog
      open
      onClose={closeDialog}
      fullWidth
      maxWidth='xs'
      aria-labelledby='change-name-title'
    >
      <Box component='form' onSubmit={handleSubmit} noValidate>
        <DialogTitle id='change-name-title'>Изменение ФИО</DialogTitle>

        <DialogContent>
          <Box
            sx={{
              display: 'flex',
              flexDirection: 'column',
              gap: 2,
            }}
          >
            <Input
              label='Фамилия'
              name='lastName'
              value={formValues.lastName}
              onChange={(value) => updateField('lastName', value)}
              autoComplete='family-name'
              errorText={errors.lastName}
              required
              disabled={saving}
            />

            <Input
              label='Имя'
              name='firstName'
              value={formValues.firstName}
              onChange={(value) => updateField('firstName', value)}
              autoComplete='given-name'
              errorText={errors.firstName}
              required
              disabled={saving}
            />

            <Input
              label='Отчество'
              name='patronymic'
              value={formValues.patronymic}
              onChange={(value) => updateField('patronymic', value)}
              autoComplete='additional-name'
              errorText={errors.patronymic}
              disabled={saving}
            />

            {requestError && <Alert severity='error'>{requestError}</Alert>}
          </Box>
        </DialogContent>

        <DialogActions>
          <Button onClick={closeDialog} disabled={saving}>
            Отмена
          </Button>

          <Button type='submit' variant='contained' disabled={saving}>
            {saving ? 'Сохранение...' : 'Применить'}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}
