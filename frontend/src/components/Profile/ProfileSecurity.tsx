import { Box, Button, Typography } from '@mui/material';

type ProfileSecurityProps = {
  onChangePassword: () => void;
};

export function ProfileSecurity({ onChangePassword }: ProfileSecurityProps) {
  return (
    <Box>
      <Typography
        component='h2'
        sx={{
          mb: 1.5,
          fontSize: '24px',
          fontWeight: 700,
          lineHeight: 1.25,
        }}
      >
        Безопасность
      </Typography>

      <Box
        sx={{
          display: 'flex',
          flexDirection: { xs: 'column', sm: 'row' },
          alignItems: { xs: 'stretch', sm: 'center' },
          justifyContent: 'space-between',
          gap: 2,
          p: { xs: 2, sm: 2.5 },
          border: '1px solid',
          borderColor: 'divider',
          borderRadius: 2,
          bgcolor: 'background.paper',
        }}
      >
        <Box sx={{ minWidth: 0 }}>
          <Typography
            sx={{
              mb: 0.5,
              fontSize: '20px',
              fontWeight: 600,
              lineHeight: 1.4,
            }}
          >
            Пароль
          </Typography>

          <Typography
            sx={{
              color: 'text.secondary',
              fontSize: '16px',
              lineHeight: 1.5,
            }}
          >
            Пароль не отображается в профиле. Чтобы сменить его, задайте новый.
          </Typography>
        </Box>

        <Button
          type='button'
          variant='outlined'
          onClick={onChangePassword}
          sx={{
            flexShrink: 0,
            minWidth: { xs: 0, sm: 200 },
            minHeight: 48,
            borderRadius: '4px',
            fontSize: '16px',
          }}
        >
          Изменить пароль
        </Button>
      </Box>
    </Box>
  );
}
