import type { ReactNode } from 'react';

import { ModalLayout } from '@/components/Modals/ModalLayout';
import { Button, DialogContentText } from '@mui/material';

type ConfirmDialogProps = {
  open: boolean;
  title: string;
  description?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  pendingLabel?: string;
  pending?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

/** Диалог подтверждения действия. */
export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'OK',
  cancelLabel = 'Отмена',
  pendingLabel = 'Подождите…',
  pending = false,
  onCancel,
  onConfirm,
}: ConfirmDialogProps) {
  return (
    <ModalLayout
      open={open}
      onClose={pending ? () => undefined : onCancel}
      maxWidth='xs'
      titleId='confirm-dialog-title'
      title={title}
      actions={
        <>
          <Button variant='text' onClick={onCancel} disabled={pending}>
            {cancelLabel}
          </Button>

          <Button variant='text' onClick={onConfirm} disabled={pending}>
            {pending ? pendingLabel : confirmLabel}
          </Button>
        </>
      }
    >
      {description != null && (
        <DialogContentText component='div'>{description}</DialogContentText>
      )}
    </ModalLayout>
  );
}
