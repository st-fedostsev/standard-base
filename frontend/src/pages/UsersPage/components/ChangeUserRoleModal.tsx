import { useState } from 'react';

import { ModalLayout } from '@/components/Modals/ModalLayout';
import type { AdminUser } from '@/utils/types/moderation';
import { ROLE_LABELS, ROLES, type Role } from '@/utils/types/roles';
import {
  Button,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  Typography,
} from '@mui/material';

import { getUserName } from '../utils/userUtils';

const ROLE_OPTIONS: Role[] = Object.values(ROLES);

type ChangeUserRoleModalProps = {
  user: AdminUser | null;
  pending: boolean;
  onClose: () => void;
  onSave: (role: Role) => void;
};

export function ChangeUserRoleModal({
  user,
  pending,
  onClose,
  onSave,
}: ChangeUserRoleModalProps) {
  const [role, setRole] = useState<Role>(user?.role ?? ROLES.Guest);

  const canSave = user !== null && role !== user.role && !pending;

  return (
    <ModalLayout
      open={user !== null}
      onClose={pending ? () => undefined : onClose}
      maxWidth='xs'
      titleId='change-user-role-title'
      title='Изменить роль'
      actions={
        <>
          <Button variant='text' onClick={onClose} disabled={pending}>
            Отмена
          </Button>

          <Button
            variant='text'
            onClick={() => onSave(role)}
            disabled={!canSave}
          >
            {pending ? 'Сохранение…' : 'Сохранить'}
          </Button>
        </>
      }
    >
      {user && (
        <Stack spacing={2}>
          <Typography variant='body2' sx={{ color: 'text.secondary' }}>
            {getUserName(user)}
          </Typography>

          <FormControl fullWidth size='small' disabled={pending}>
            <InputLabel id='change-user-role-label'>Роль</InputLabel>

            <Select<Role>
              labelId='change-user-role-label'
              label='Роль'
              value={role}
              onChange={(event) => setRole(event.target.value as Role)}
            >
              {ROLE_OPTIONS.map((option) => (
                <MenuItem key={option} value={option}>
                  {ROLE_LABELS[option]}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Stack>
      )}
    </ModalLayout>
  );
}
