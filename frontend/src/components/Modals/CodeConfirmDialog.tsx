import {
  useEffect,
  useId,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react';

import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  TextField,
  Typography,
} from '@mui/material';

type CodeConfirmDialogProps = {
  title: string;
  description: ReactNode;
  pending: boolean;
  error: string | null;
  /** Момент истечения кода в миллисекундах (Date.now()). */
  expiresAt?: number;
  onClose: () => void;
  onBack?: () => void;
  onCodeChange?: () => void;
  onSubmit: (code: string) => void;
};

function formatRemaining(seconds: number): string {
  const minutes = Math.floor(seconds / 60)
    .toString()
    .padStart(2, '0');
  const rest = (seconds % 60).toString().padStart(2, '0');

  return `${minutes}:${rest}`;
}

/** Общий диалог подтверждения действия шестизначным кодом из письма. */
export function CodeConfirmDialog({
  title,
  description,
  pending,
  error,
  expiresAt,
  onClose,
  onBack,
  onCodeChange,
  onSubmit,
}: CodeConfirmDialogProps) {
  const titleId = useId();
  const [code, setCode] = useState('');
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (expiresAt === undefined || Date.now() >= expiresAt) return;

    let intervalId: number | undefined;

    const tick = () => {
      const current = Date.now();

      setNow(current);

      if (current >= expiresAt && intervalId !== undefined) {
        window.clearInterval(intervalId);
        intervalId = undefined;
      }
    };

    intervalId = window.setInterval(tick, 1000);

    return () => {
      if (intervalId !== undefined) {
        window.clearInterval(intervalId);
      }
    };
  }, [expiresAt]);

  const remainingSeconds =
    expiresAt === undefined
      ? null
      : Math.max(0, Math.ceil((expiresAt - now) / 1000));
  const isExpired = remainingSeconds !== null && remainingSeconds <= 0;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (
      pending ||
      code.length !== 6 ||
      (expiresAt !== undefined && Date.now() >= expiresAt)
    ) {
      return;
    }

    onSubmit(code);
  };

  const handleClose = () => {
    if (!pending) {
      onClose();
    }
  };

  const handleBack = () => {
    if (!pending && onBack) {
      onBack();
    }
  };

  return (
    <Dialog
      open
      onClose={handleClose}
      fullWidth
      maxWidth='xs'
      aria-labelledby={titleId}
    >
      <Box component='form' onSubmit={handleSubmit} noValidate>
        <DialogTitle id={titleId}>{title}</DialogTitle>

        <DialogContent>
          <DialogContentText sx={{ mb: 2 }}>{description}</DialogContentText>

          {remainingSeconds !== null && (
            <Typography
              variant='body2'
              color={isExpired ? 'error' : 'text.secondary'}
              sx={{ mb: 2 }}
            >
              {isExpired
                ? 'Срок действия кода истёк. Запросите новый код.'
                : `Код действителен ещё ${formatRemaining(remainingSeconds)}`}
            </Typography>
          )}

          <TextField
            autoFocus
            fullWidth
            size='small'
            label='Код подтверждения'
            value={code}
            disabled={pending}
            error={Boolean(error)}
            helperText={error}
            onChange={(event) => {
              // Код храним строкой, чтобы сохранить начальные нули.
              setCode(event.target.value.replace(/\D/g, '').slice(0, 6));
              onCodeChange?.();
            }}
            slotProps={{
              htmlInput: {
                inputMode: 'numeric',
                autoComplete: 'one-time-code',
                maxLength: 6,
              },
            }}
          />
        </DialogContent>

        <DialogActions>
          {onBack && (
            <Button onClick={handleBack} disabled={pending} sx={{ mr: 'auto' }}>
              Назад
            </Button>
          )}

          <Button onClick={handleClose} disabled={pending}>
            Отмена
          </Button>

          <Button
            type='submit'
            variant='contained'
            disabled={code.length !== 6 || pending || isExpired}
          >
            {pending ? 'Проверка...' : 'Подтвердить'}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}
