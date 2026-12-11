import type { CardResult } from '@/utils/types/cards';
import ArrowDownward from '@mui/icons-material/ArrowDownward';
import ArrowUpward from '@mui/icons-material/ArrowUpward';
import ImageOutlined from '@mui/icons-material/ImageOutlined';
import { Box, Typography } from '@mui/material';

/** Данные одного слайда для окна предпросмотра. */
export type SlidePreviewData = {
  key: string;
  title: string;
  industry: string;
  pilotStream: string;
  results: CardResult[];
  activities: string[];
  photo: string | null;
  sourceLabel?: string;
};

function ResultPreview({ result }: { result: CardResult }) {
  const isUp = result.after >= result.before;
  const Arrow = isUp ? ArrowUpward : ArrowDownward;

  return (
    <Box
      sx={{
        minWidth: 0,
        p: 1,
        border: '1px solid',
        borderColor: 'divider',
        borderRadius: 1,
        bgcolor: '#F7F9FB',
      }}
    >
      <Typography
        variant='caption'
        sx={{
          display: 'block',
          minHeight: 32,
          fontWeight: 700,
          lineHeight: 1.2,
          overflow: 'hidden',
        }}
      >
        {result.title || 'Показатель'}
      </Typography>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: '1fr auto 1fr',
          alignItems: 'center',
          gap: 0.5,
          mt: 0.5,
        }}
      >
        <Typography variant='caption' color='text.secondary'>
          {result.before}
        </Typography>
        <Arrow
          sx={{
            fontSize: 16,
            color: result.isPositive ? 'success.main' : 'error.main',
          }}
        />
        <Typography
          variant='caption'
          sx={{ textAlign: 'right', fontWeight: 700 }}
        >
          {result.after}
        </Typography>
      </Box>
    </Box>
  );
}

/** Превью слайда карточки в стиле презентации. */
export function SlidePreview({
  slide,
  flat = false,
}: {
  slide: SlidePreviewData;
  flat?: boolean;
}) {
  return (
    <Box
      sx={{
        display: 'flex',
        width: '100%',
        aspectRatio: '16 / 9',
        overflow: 'hidden',
        border: flat ? 'none' : '1px solid',
        borderColor: 'divider',
        borderRadius: 1,
        bgcolor: '#FFFFFF',
        boxShadow: flat ? 'none' : 1,
      }}
    >
      <Box
        sx={{
          position: 'relative',
          flex: '0 0 38%',
          minWidth: 0,
          bgcolor: '#E9EEF3',
        }}
      >
        {slide.photo ? (
          <Box
            component='img'
            src={`data:image/jpeg;base64,${slide.photo}`}
            alt={slide.title}
            sx={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
            }}
          />
        ) : (
          <Box
            sx={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 1,
              height: '100%',
              color: 'text.secondary',
              textAlign: 'center',
              px: 1,
            }}
          >
            <ImageOutlined sx={{ fontSize: 36 }} />
            <Typography variant='caption'>Изображение не загружено</Typography>
          </Box>
        )}
      </Box>

      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          flex: '1 1 auto',
          minWidth: 0,
          p: { xs: 1.5, sm: 2 },
        }}
      >
        <Typography
          sx={{
            fontSize: { xs: 14, sm: 18 },
            fontWeight: 800,
            lineHeight: 1.15,
            textTransform: 'uppercase',
            overflow: 'hidden',
            display: '-webkit-box',
            WebkitBoxOrient: 'vertical',
            WebkitLineClamp: 2,
          }}
        >
          {slide.title || 'Без названия'}
        </Typography>

        <Typography
          variant='caption'
          color='text.secondary'
          sx={{ display: 'block', mt: 0.5 }}
        >
          {slide.industry || 'Отрасль не указана'}
        </Typography>

        <Typography
          variant='caption'
          sx={{ display: 'block', mt: 1, fontWeight: 700 }}
        >
          Пилотный поток: {slide.pilotStream || '—'}
        </Typography>

        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
            gap: 1,
            mt: 1.5,
          }}
        >
          {slide.results.slice(0, 3).map((result, index) => (
            <ResultPreview key={`${result.title}-${index}`} result={result} />
          ))}
        </Box>

        <Box sx={{ minHeight: 0, mt: 1.5 }}>
          <Typography variant='caption' sx={{ fontWeight: 700 }}>
            Мероприятия
          </Typography>

          <Box
            component='ul'
            sx={{
              m: 0,
              mt: 0.5,
              pl: 2.5,
              maxHeight: 72,
              overflow: 'hidden',
              '& li': { fontSize: 12, lineHeight: 1.3 },
            }}
          >
            {slide.activities.slice(0, 4).map((activity, index) => (
              <li key={`${activity}-${index}`}>{activity}</li>
            ))}
          </Box>

          {slide.activities.length === 0 && (
            <Typography variant='caption' color='text.secondary'>
              Мероприятия не указаны
            </Typography>
          )}
        </Box>
      </Box>
    </Box>
  );
}
