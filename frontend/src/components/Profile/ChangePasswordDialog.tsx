import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';

import { Input } from '@/components/Input';
import { CodeConfirmDialog } from '@/components/Modals/CodeConfirmDialog';
import { useToast } from '@/components/Toast';
import { api } from '@/utils/api';
import { getApiErrorMessage, isTerminalOtpError } from '@/utils/api/errors';
import { useAuth } from '@/utils/hooks/useAuth';
import { getPasswordError } from '@/utils/validation/auth';
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
} from '@mui/material';

type ChangePasswordDialogProps = {
  onClose: () => void;
};

type PasswordFormValues = {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
};

type PasswordFormErrors = Partial<Record<keyof PasswordFormValues, string>>;

function validate(values: PasswordFormValues): PasswordFormErrors {
  const errors: PasswordFormErrors = {};

  if (!values.currentPassword) {
    errors.currentPassword = 'Укажите текущий пароль';
  }

  const newPasswordError = getPasswordError(values.newPassword);

  if (newPasswordError) {
    errors.newPassword = newPasswordError;
  }

  if (!values.confirmPassword) {
    errors.confirmPassword = 'Подтвердите пароль';
  } else if (values.newPassword !== values.confirmPassword) {
    errors.confirmPassword = 'Пароли не совпадают';
  }

  return errors;
}

export function ChangePasswordDialog({ onClose }: ChangePasswordDialogProps) {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const { showToast } = useToast();

  const [values, setValues] = useState<PasswordFormValues>({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [submitted, setSubmitted] = useState(false);
  const [requestPending, setRequestPending] = useState(false);
  const [requestError, setRequestError] = useState<string | null>(null);

  const [codeId, setCodeId] = useState<string | null>(null);
  const [codeExpiresAt, setCodeExpiresAt] = useState<number | null>(null);
  const [codePending, setCodePending] = useState(false);
  const [codeError, setCodeError] = useState<string | null>(null);

  const errors: PasswordFormErrors = submitted ? validate(values) : {};

  const updateField = (key: keyof PasswordFormValues, value: string) => {
    setValues((previous) => ({ ...previous, [key]: value }));
    setRequestError(null);
  };

  const closeDialog = () => {
    if (!requestPending && !codePending) {
      onClose();
    }
  };

  const handleRequest = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (requestPending || codeId) return;

    setSubmitted(true);

    if (Object.keys(validate(values)).length > 0) return;

    setRequestError(null);
    setRequestPending(true);

    try {
      const response = await api.Profile.changePassword({
        current_password: values.currentPassword,
        new_password: values.newPassword,
      });

      if (typeof response?.codeId !== 'string' || !response.codeId) {
        throw new Error('Сервер не вернул code_id');
      }

      setCodeId(response.codeId);
      setCodeExpiresAt(Date.now() + response.expiresIn * 1000);
      setCodeError(null);
    } catch (error) {
      setRequestError(
        getApiErrorMessage(
          error,
          'Не удалось изменить пароль. Проверьте данные и попробуйте снова.'
        )
      );
    } finally {
      setRequestPending(false);
    }
  };

  const handleConfirm = async (code: string) => {
    if (!codeId || codePending) return;

    setCodeError(null);
    setCodePending(true);

    try {
      await api.Auth.checkCode({ code_id: codeId, code_otp: code });

      showToast({
        message: 'Пароль изменён. Войдите с новыми данными.',
        use: 'success',
      });

      // Смена пароля увеличивает credential_updates и отзывает текущий токен.
      logout();
      onClose();
      navigate('/login', { replace: true });
    } catch (error) {
      if (isTerminalOtpError(error)) {
        setCodeId(null);
        setCodeExpiresAt(null);
        setCodeError(null);
        setRequestError(
          getApiErrorMessage(
            error,
            'Код больше не действует. Запросите новый код.'
          )
        );
        return;
      }

      setCodeError(
        getApiErrorMessage(
          error,
          'Не удалось подтвердить код. Попробуйте снова.'
        )
      );
    } finally {
      setCodePending(false);
    }
  };

  const backToPasswordForm = () => {
    setCodeId(null);
    setCodeExpiresAt(null);
    setCodeError(null);
  };

  if (codeId !== null) {
    return (
      <CodeConfirmDialog
        title='Подтверждение пароля'
        description='Введите шестизначный код, отправленный на почту, привязанную к аккаунту.'
        pending={codePending}
        error={codeError}
        expiresAt={codeExpiresAt ?? undefined}
        onClose={closeDialog}
        onBack={backToPasswordForm}
        onCodeChange={() => setCodeError(null)}
        onSubmit={(code) => void handleConfirm(code)}
      />
    );
  }

  return (
    <Dialog
      open
      onClose={closeDialog}
      fullWidth
      maxWidth='xs'
      aria-labelledby='change-password-title'
    >
      <Box component='form' onSubmit={handleRequest} noValidate>
        <DialogTitle id='change-password-title'>Изменение пароля</DialogTitle>

        <DialogContent>
          <Box
            sx={{
              display: 'flex',
              flexDirection: 'column',
              gap: 2,
              pt: 1,
            }}
          >
            <Input
              label='Текущий пароль'
              name='currentPassword'
              type='password'
              value={values.currentPassword}
              onChange={(value) => updateField('currentPassword', value)}
              autoComplete='current-password'
              errorText={errors.currentPassword}
              required
              disabled={requestPending}
            />

            <Input
              label='Новый пароль'
              name='newPassword'
              type='password'
              value={values.newPassword}
              onChange={(value) => updateField('newPassword', value)}
              autoComplete='new-password'
              errorText={errors.newPassword}
              required
              disabled={requestPending}
            />

            <Input
              label='Подтверждение нового пароля'
              name='confirmPassword'
              type='password'
              value={values.confirmPassword}
              onChange={(value) => updateField('confirmPassword', value)}
              autoComplete='new-password'
              errorText={errors.confirmPassword}
              required
              disabled={requestPending}
            />
          </Box>

          {requestError && (
            <Alert severity='error' sx={{ mt: 2 }}>
              {requestError}
            </Alert>
          )}
        </DialogContent>

        <DialogActions>
          <Button onClick={closeDialog} disabled={requestPending}>
            Отмена
          </Button>

          <Button type='submit' variant='contained' disabled={requestPending}>
            {requestPending ? 'Отправка...' : 'Отправить код'}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}
