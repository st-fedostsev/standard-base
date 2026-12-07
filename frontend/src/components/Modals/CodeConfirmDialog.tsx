import { useId, useState, type FormEvent, type ReactNode } from 'react';

import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  TextField,
} from '@mui/material';

type CodeConfirmDialogProps = {
  title: string;
  description: ReactNode;
  pending: boolean;
  error: string | null;
  onClose: () => void;
  onCodeChange?: () => void;
  onSubmit: (code: string) => void;
};

/** Общий диалог подтверждения действия шестизначным кодом из письма. */
export function CodeConfirmDialog({
  title,
  description,
  pending,
  error,
  onClose,
  onCodeChange,
  onSubmit,
}: CodeConfirmDialogProps) {
  const titleId = useId();
  const [code, setCode] = useState('');

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (pending || code.length !== 6) return;

    onSubmit(code);
  };

  const handleClose = () => {
    if (!pending) {
      onClose();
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
          <Button onClick={handleClose} disabled={pending}>
            Отмена
          </Button>

          <Button
            type='submit'
            variant='contained'
            disabled={code.length !== 6 || pending}
          >
            {pending ? 'Проверка...' : 'Подтвердить'}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}
