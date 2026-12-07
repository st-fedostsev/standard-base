import { useRef, useState, type ChangeEvent } from 'react';

import { useToast } from '@/components/Toast';
import { api } from '@/utils/api';
import { getApiErrorMessage } from '@/utils/api/errors';
import { useAuth } from '@/utils/hooks/useAuth';
import type { CurrentUser } from '@/utils/types/user';
import PhotoCameraOutlined from '@mui/icons-material/PhotoCameraOutlined';
import { Avatar, Box, CircularProgress } from '@mui/material';

type ProfileAvatarProps = {
  user: CurrentUser;
};

const MAX_AVATAR_SIZE = 5 * 1024 * 1024;
const ALLOWED_AVATAR_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

export function ProfileAvatar({ user }: ProfileAvatarProps) {
  const { refreshUser } = useAuth();
  const { showToast } = useToast();

  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const lastName = user.lastName?.trim() ?? '';
  const firstName = user.firstName?.trim() ?? '';
  const initials = `${lastName.charAt(0)}${firstName.charAt(0)}`.toUpperCase();

  const openFilePicker = () => {
    if (!uploading) {
      inputRef.current?.click();
    }
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];

    event.target.value = '';

    if (!file) return;

    if (!ALLOWED_AVATAR_TYPES.has(file.type)) {
      showToast({
        message: 'Выберите изображение в формате JPG, PNG или WebP',
        use: 'error',
      });
      return;
    }

    if (file.size > MAX_AVATAR_SIZE) {
      showToast({
        message: 'Файл слишком большой. Максимальный размер — 5 МБ',
        use: 'error',
      });
      return;
    }

    setUploading(true);

    try {
      await api.Profile.changeAvatar(file);
    } catch (error) {
      showToast({
        message: getApiErrorMessage(error, 'Не удалось загрузить фото'),
        use: 'error',
      });
      setUploading(false);
      return;
    }

    showToast({ message: 'Фото профиля обновлено', use: 'success' });
    setUploading(false);

    // Спиннер не должен ждать повторный /users/me.
    void refreshUser().catch(() => {
      showToast({
        message:
          'Фото загружено, но профиль не обновился. Перезагрузите страницу.',
        use: 'warning',
      });
    });
  };

  return (
    <Box
      sx={{
        display: 'flex',
        justifyContent: { xs: 'center', md: 'flex-start' },
      }}
    >
      <Box
        component='button'
        type='button'
        aria-label='Изменить фото профиля'
        disabled={uploading}
        onClick={openFilePicker}
        sx={{
          position: 'relative',
          width: { xs: 120, md: 180 },
          height: { xs: 120, md: 180 },
          p: 0,
          border: 0,
          borderRadius: '50%',
          bgcolor: 'transparent',
          cursor: uploading ? 'default' : 'pointer',
          '&:focus-visible': {
            outline: '2px solid',
            outlineColor: 'primary.main',
            outlineOffset: 4,
          },
          '&:hover .profile-avatar-overlay, &:focus-visible .profile-avatar-overlay':
            {
              opacity: 1,
            },
        }}
      >
        <Avatar
          src={user.avatarUrl ?? undefined}
          alt=''
          sx={{
            width: '100%',
            height: '100%',
            bgcolor: '#C8C8C8',
            color: '#FFFFFF',
            fontSize: { xs: 40, md: 56 },
            fontWeight: 400,
            lineHeight: 1,
          }}
        >
          {initials || undefined}
        </Avatar>

        <Box
          className='profile-avatar-overlay'
          aria-hidden='true'
          sx={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: '50%',
            bgcolor: 'rgba(0, 0, 0, 0.35)',
            opacity: uploading ? 1 : 0,
            transition: 'opacity 150ms ease',
            '@media (prefers-reduced-motion: reduce)': {
              transition: 'none',
            },
          }}
        >
          {uploading ? (
            <CircularProgress size={36} sx={{ color: '#FFFFFF' }} />
          ) : (
            <PhotoCameraOutlined
              aria-hidden='true'
              sx={{ color: '#FFFFFF', fontSize: 36 }}
            />
          )}
        </Box>
      </Box>

      <input
        ref={inputRef}
        type='file'
        accept='image/jpeg,image/png,image/webp'
        hidden
        onChange={handleFileChange}
      />
    </Box>
  );
}
