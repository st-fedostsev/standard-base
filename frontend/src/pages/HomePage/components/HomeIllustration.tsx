import CheckCircleRounded from '@mui/icons-material/CheckCircleRounded';
import DescriptionOutlined from '@mui/icons-material/DescriptionOutlined';
import LockOutlined from '@mui/icons-material/LockOutlined';
import SearchRounded from '@mui/icons-material/SearchRounded';
import VerifiedUserRounded from '@mui/icons-material/VerifiedUserRounded';
import { Box, Paper, Typography } from '@mui/material';

const cardShadow = '0 18px 40px rgba(25, 118, 210, 0.14)';

const textLineSx = {
  height: 7,
  borderRadius: 999,
  bgcolor: '#DCE8F5',
} as const;

const checklist = ['Паспорт практики', 'Показатели эффекта', 'План внедрения'];

/** Декоративная иллюстрация для первого экрана главной страницы. */
export function HomeIllustration() {
  return (
    <Box
      aria-hidden='true'
      sx={{
        position: 'relative',
        width: '100%',
        maxWidth: 460,
        aspectRatio: '1.05 / 1',
        mx: 'auto',
        userSelect: 'none',
      }}
    >
      {/* Мягкое цветовое пятно на фоне. */}
      <Box
        sx={{
          position: 'absolute',
          inset: '10% 7% 5% 9%',
          borderRadius: '50%',
          background:
            'radial-gradient(circle at 38% 32%, #D6EAFE 0%, #EAF4FF 48%, rgba(234, 244, 255, 0) 72%)',
        }}
      />

      {/* Точечная сетка. */}
      <Box
        sx={{
          position: 'absolute',
          top: '2%',
          left: '4%',
          width: 82,
          height: 82,
          backgroundImage:
            'radial-gradient(circle, rgba(25, 118, 210, 0.3) 2px, transparent 2.5px)',
          backgroundSize: '14px 14px',
        }}
      />

      {/* Основная карточка материала. */}
      <Paper
        elevation={0}
        sx={{
          position: 'absolute',
          top: '14%',
          left: '7%',
          zIndex: 2,
          width: '58%',
          p: { xs: 1.75, sm: 2.25 },
          border: '1px solid #E3EEF9',
          borderRadius: 3,
          transform: 'rotate(-3deg)',
          boxShadow: cardShadow,
        }}
      >
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1.25,
            mb: 2,
          }}
        >
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: { xs: 36, sm: 42 },
              height: { xs: 36, sm: 42 },
              borderRadius: 2,
              bgcolor: 'primary.main',
              color: '#fff',
              flexShrink: 0,
            }}
          >
            <DescriptionOutlined sx={{ fontSize: { xs: 20, sm: 24 } }} />
          </Box>

          <Box sx={{ flexGrow: 1, minWidth: 0 }}>
            <Typography
              sx={{
                fontSize: { xs: 11, sm: 13 },
                fontWeight: 700,
                lineHeight: 1.2,
                color: '#1D2B3A',
                mb: 0.75,
              }}
            >
              Стандарт практики
            </Typography>
            <Box sx={{ ...textLineSx, width: '62%', height: 5 }} />
          </Box>
        </Box>

        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.1 }}>
          {checklist.map((label) => (
            <Box
              key={label}
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1,
                px: 1,
                py: 0.75,
                borderRadius: 1.5,
                bgcolor: '#F5F9FE',
              }}
            >
              <CheckCircleRounded
                sx={{ fontSize: { xs: 16, sm: 18 }, color: 'primary.main' }}
              />
              <Typography
                noWrap
                sx={{
                  fontSize: { xs: 10, sm: 12 },
                  fontWeight: 500,
                  color: '#3B4A5A',
                }}
              >
                {label}
              </Typography>
            </Box>
          ))}
        </Box>
      </Paper>

      {/* Плашка поиска. */}
      <Paper
        elevation={0}
        sx={{
          position: 'absolute',
          top: '3%',
          right: '1%',
          zIndex: 3,
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          width: '43%',
          p: { xs: 1, sm: 1.25 },
          border: '1px solid #E3EEF9',
          borderRadius: 2.5,
          transform: 'rotate(4deg)',
          boxShadow: '0 12px 28px rgba(25, 118, 210, 0.12)',
        }}
      >
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: { xs: 28, sm: 34 },
            height: { xs: 28, sm: 34 },
            borderRadius: '50%',
            bgcolor: '#EAF3FD',
            color: 'primary.main',
            flexShrink: 0,
          }}
        >
          <SearchRounded sx={{ fontSize: { xs: 17, sm: 20 } }} />
        </Box>

        <Box sx={{ flexGrow: 1, minWidth: 0 }}>
          <Typography
            noWrap
            sx={{
              fontSize: { xs: 10, sm: 12 },
              fontWeight: 600,
              color: '#1D2B3A',
              mb: 0.6,
            }}
          >
            Поиск по базе
          </Typography>
          <Box sx={{ ...textLineSx, width: '70%', height: 5 }} />
        </Box>
      </Paper>

      {/* Плашка доступа. */}
      <Paper
        elevation={0}
        sx={{
          position: 'absolute',
          bottom: '3%',
          left: '1%',
          zIndex: 3,
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          width: '46%',
          p: { xs: 1, sm: 1.25 },
          border: '1px solid #E3EEF9',
          borderRadius: 2.5,
          transform: 'rotate(2deg)',
          boxShadow: '0 12px 28px rgba(25, 118, 210, 0.12)',
        }}
      >
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: { xs: 28, sm: 34 },
            height: { xs: 28, sm: 34 },
            borderRadius: '50%',
            bgcolor: '#EAF3FD',
            color: 'primary.main',
            flexShrink: 0,
          }}
        >
          <LockOutlined sx={{ fontSize: { xs: 17, sm: 20 } }} />
        </Box>

        <Box sx={{ flexGrow: 1, minWidth: 0 }}>
          <Typography
            noWrap
            sx={{
              fontSize: { xs: 10, sm: 12 },
              fontWeight: 600,
              color: '#1D2B3A',
              mb: 0.6,
            }}
          >
            Доступ для коллег
          </Typography>
          <Box sx={{ ...textLineSx, width: '58%', height: 5 }} />
        </Box>
      </Paper>

      {/* Синий значок-печать. */}
      <Box
        sx={{
          position: 'absolute',
          right: '5%',
          bottom: '10%',
          zIndex: 4,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: { xs: 52, sm: 68 },
          height: { xs: 52, sm: 68 },
          borderRadius: '50%',
          bgcolor: 'primary.main',
          color: '#fff',
          boxShadow: '0 14px 30px rgba(25, 118, 210, 0.32)',
          transform: 'rotate(8deg)',
        }}
      >
        <VerifiedUserRounded sx={{ fontSize: { xs: 26, sm: 34 } }} />
      </Box>
    </Box>
  );
}
