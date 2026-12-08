import { useState } from 'react';

import { useToast } from '@/components/Toast';
import { api } from '@/utils/api';
import type { InviteUserRequest } from '@/utils/types/moderation';
import AddIcon from '@mui/icons-material/Add';
import { Button } from '@mui/material';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { getInviteErrorMessage } from '../utils/inviteErrors';
import { InviteUserModal } from './InviteUserModal';

export function InviteUserAction() {
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);

  const inviteMutation = useMutation({
    mutationFn: (payload: InviteUserRequest) => api.Admin.inviteUser(payload),
    onSuccess: async () => {
      setOpen(false);

      await queryClient.invalidateQueries({ queryKey: ['invites'] });

      showToast({ message: 'Приглашение отправлено', use: 'success' });
    },
    onError: (error) => {
      showToast({
        message: getInviteErrorMessage(
          error,
          'Не удалось отправить приглашение'
        ),
        use: 'error',
      });
    },
  });

  const close = () => {
    if (!inviteMutation.isPending) {
      setOpen(false);
    }
  };

  return (
    <>
      <Button
        variant='contained'
        startIcon={<AddIcon />}
        onClick={() => setOpen(true)}
      >
        Пригласить пользователя
      </Button>

      <InviteUserModal
        key={open ? 'open' : 'closed'}
        open={open}
        pending={inviteMutation.isPending}
        onClose={close}
        onSubmit={(payload) => inviteMutation.mutate(payload)}
      />
    </>
  );
}
