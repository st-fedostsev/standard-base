import { formatPracticeCount } from '@/pages/HomePage/utils/analyticsFormat';
import { NUMERIC_FONT_FAMILY } from '@/pages/HomePage/utils/typography';
import type { AnalyticsAuthor } from '@/utils/types/analytics';
import { Box, Typography } from '@mui/material';

type TopAuthorsProps = {
  authors: AnalyticsAuthor[];
};

/** Авторы с наибольшим числом опубликованных практик. */
export function TopAuthors({ authors }: TopAuthorsProps) {
  if (authors.length === 0) {
    return (
      <Typography variant='body2' sx={{ color: 'text.secondary' }}>
        Пока нет авторов опубликованных практик.
      </Typography>
    );
  }

  return (
    <Box
      component='ol'
      sx={{
        listStyle: 'none',
        m: 0,
        p: 0,
        display: 'flex',
        flexDirection: 'column',
        gap: 1,
      }}
    >
      {authors.map((author, index) => (
        <Box
          component='li'
          key={author.id}
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1.5,
            minWidth: 0,
            py: 0.5,
          }}
        >
          <Box
            aria-hidden='true'
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              width: 28,
              height: 28,
              borderRadius: '50%',
              bgcolor: index === 0 ? 'primary.main' : 'action.hover',
              color: index === 0 ? 'primary.contrastText' : 'text.secondary',
              fontFamily: NUMERIC_FONT_FAMILY,
              fontVariantNumeric: 'tabular-nums',
              fontSize: 13,
              fontWeight: 600,
            }}
          >
            {index + 1}
          </Box>

          <Box sx={{ flexGrow: 1, minWidth: 0 }}>
            <Typography
              variant='body2'
              noWrap
              title={author.name}
              sx={{ fontWeight: 500 }}
            >
              {author.name}
            </Typography>

            <Typography
              variant='caption'
              sx={{ display: 'block', color: 'text.secondary' }}
            >
              {formatPracticeCount(author.count)}
            </Typography>
          </Box>
        </Box>
      ))}
    </Box>
  );
}
