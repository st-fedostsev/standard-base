import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';

import { Input } from '@/components/Input';
import { CodeConfirmDialog } from '@/components/Modals/CodeConfirmDialog';
import { useToast } from '@/components/Toast';
import { api } from '@/utils/api';
import { getApiErrorMessage, isTerminalOtpError } from '@/utils/api/errors';
import { useAuth } from '@/utils/hooks/useAuth';
import { getEmailError } from '@/utils/validation/auth';
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
} from '@mui/material';

type ChangeEmailDialogProps = {
  currentEmail: string;
  onClose: () => void;
};

export function ChangeEmailDialog({
  currentEmail,
  onClose,
}: ChangeEmailDialogProps) {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const { showToast } = useToast();

  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [requestPending, setRequestPending] = useState(false);
  const [requestError, setRequestError] = useState<string | null>(null);

  const [codeId, setCodeId] = useState<string | null>(null);
  const [codeStage, setCodeStage] = useState<'current' | 'new'>('current');
  const [codeExpiresAt, setCodeExpiresAt] = useState<number | null>(null);
  const [codePending, setCodePending] = useState(false);
  const [codeError, setCodeError] = useState<string | null>(null);

  const emailError = submitted ? getEmailError(email) : null;

  const closeDialog = () => {
    if (!requestPending && !codePending) {
      onClose();
    }
  };

  const handleRequest = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (requestPending || codeId) return;

    setSubmitted(true);

    const validationError = getEmailError(email);

    if (validationError) return;

    const nextEmail = email.trim();

    if (nextEmail === currentEmail.trim()) {
      setRequestError('Новая почта совпадает с текущей');
      return;
    }

    setRequestError(null);
    setRequestPending(true);

    try {
      const response = await api.Profile.changeEmail({
        new_email: nextEmail,
      });

      if (typeof response?.codeId !== 'string' || !response.codeId) {
        throw new Error('Сервер не вернул code_id');
      }

      setCodeId(response.codeId);
      setCodeStage('current');
      setCodeExpiresAt(Date.now() + response.expiresIn * 1000);
      setCodeError(null);
    } catch (error) {
      setRequestError(
        getApiErrorMessage(
          error,
          'Не удалось изменить почту. Проверьте данные и попробуйте снова.'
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
      const response = await api.Profile.confirmEmailChange({
        code_id: codeId,
        code_otp: code,
      });

      if (response.codeId) {
        // Старая почта подтверждена — переходим к коду на новую почту.
        setCodeId(response.codeId);
        setCodeStage('new');
        setCodeExpiresAt(
          typeof response.expiresIn === 'number'
            ? Date.now() + response.expiresIn * 1000
            : null
        );
        setCodeError(null);
        return;
      }

      showToast({
        message: 'Почта изменена. Войдите с новыми данными.',
        use: 'success',
      });

      // Смена почты увеличивает credential_updates и отзывает текущий токен.
      logout();
      onClose();
      navigate('/login', { replace: true });
    } catch (error) {
      if (isTerminalOtpError(error)) {
        setCodeId(null);
        setCodeStage('current');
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

  const backToEmailForm = () => {
    setCodeId(null);
    setCodeStage('current');
    setCodeExpiresAt(null);
    setCodeError(null);
  };

  if (codeId !== null) {
    const isNewEmail = codeStage === 'new';

    return (
      <CodeConfirmDialog
        key={codeId}
        title={
          isNewEmail
            ? 'Подтверждение новой почты'
            : 'Подтверждение текущей почты'
        }
        description={
          isNewEmail
            ? `Введите шестизначный код, отправленный на новую почту ${email.trim()}.`
            : `Введите шестизначный код, отправленный на текущую почту ${currentEmail}.`
        }
        pending={codePending}
        error={codeError}
        expiresAt={codeExpiresAt ?? undefined}
        onClose={closeDialog}
        onBack={backToEmailForm}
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
      aria-labelledby='change-email-title'
    >
      <Box component='form' onSubmit={handleRequest} noValidate>
        <DialogTitle id='change-email-title'>Изменение почты</DialogTitle>

        <DialogContent>
          <Input
            label='Новая почта'
            name='email'
            type='email'
            value={email}
            onChange={(value) => {
              setEmail(value);
              setRequestError(null);
            }}
            autoComplete='email'
            errorText={emailError ?? undefined}
            required
            disabled={requestPending}
          />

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
