import { useState, type FormEvent } from 'react';

import { Input } from '@/components/Input';
import { ModalLayout } from '@/components/Modals/ModalLayout';
import type { InviteUserRequest } from '@/utils/types/moderation';
import { ROLE_LABELS, ROLES, type Role } from '@/utils/types/roles';
import {
  Box,
  Button,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  Typography,
} from '@mui/material';

const INVITE_ROLE_OPTIONS: Role[] = [
  ROLES.AuthGuest,
  ROLES.Author,
  ROLES.Admin,
];

const INVITE_FORM_ID = 'invite-user-form';

function validateEmail(value: string): string | undefined {
  const email = value.trim();

  if (!email) {
    return 'Укажите почту';
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return 'Введите корректный адрес почты';
  }

  return undefined;
}

type InviteUserModalProps = {
  open: boolean;
  pending: boolean;
  onClose: () => void;
  onSubmit: (payload: InviteUserRequest) => void;
};

export function InviteUserModal({
  open,
  pending,
  onClose,
  onSubmit,
}: InviteUserModalProps) {
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<Role>(ROLES.AuthGuest);
  const [submitted, setSubmitted] = useState(false);

  const emailError = submitted ? validateEmail(email) : undefined;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setSubmitted(true);

    if (pending || validateEmail(email)) {
      return;
    }

    onSubmit({ email: email.trim(), role });
  };

  return (
    <ModalLayout
      open={open}
      onClose={pending ? () => undefined : onClose}
      maxWidth='xs'
      titleId='invite-user-title'
      title='Пригласить пользователя'
      actions={
        <>
          <Button variant='text' onClick={onClose} disabled={pending}>
            Отмена
          </Button>

          <Button
            type='submit'
            form={INVITE_FORM_ID}
            variant='text'
            disabled={pending}
          >
            {pending ? 'Отправка…' : 'Отправить приглашение'}
          </Button>
        </>
      }
    >
      <Box
        component='form'
        id={INVITE_FORM_ID}
        noValidate
        onSubmit={handleSubmit}
      >
        <Stack spacing={2}>
          <Typography variant='body2' sx={{ color: 'text.secondary' }}>
            На указанную почту придёт ссылка для активации аккаунта.
          </Typography>

          <Input
            label='Почта'
            name='email'
            type='email'
            value={email}
            onChange={(value) => {
              setEmail(value);
            }}
            autoComplete='email'
            errorText={emailError}
            required
            disabled={pending}
            autoFocus
          />

          <FormControl fullWidth size='small' disabled={pending}>
            <InputLabel id='invite-user-role-label'>Роль</InputLabel>

            <Select<Role>
              labelId='invite-user-role-label'
              label='Роль'
              value={role}
              onChange={(event) => setRole(event.target.value as Role)}
            >
              {INVITE_ROLE_OPTIONS.map((option) => (
                <MenuItem key={option} value={option}>
                  {ROLE_LABELS[option]}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Stack>
      </Box>
    </ModalLayout>
  );
}
