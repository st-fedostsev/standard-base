import { RowKebab } from '@/components/RowKebab';
import type { CardRenderContext } from '@/components/DataTable';
import { getCardAuthorName } from '@/pages/CardPage/utils/cardUtils';
import { formatRuDate, toIsoDate } from '@/utils/date';
import {
  CARD_STATUS_LABELS,
  CARD_VISIBILITY_LABELS,
  type CardRow,
  type CardStatus,
} from '@/utils/types/cards';
import StickyNote2Outlined from '@mui/icons-material/StickyNote2Outlined';
import { Box, Checkbox, Chip, Stack, Typography } from '@mui/material';

type CardTileProps = {
  card: CardRow;
  context: CardRenderContext;
  statusLabel?: string;
};

const STATUS_CHIP_STYLES: Record<
  CardStatus,
  { bgcolor: string; color: string }
> = {
  draft: { bgcolor: '#E9ECEF', color: '#424242' },
  review: { bgcolor: '#F6E7A9', color: '#5C4A00' },
  published: { bgcolor: '#DDF0DC', color: '#1E5B2A' },
  returned: { bgcolor: '#F8D7DA', color: '#7A1F26' },
  archived: { bgcolor: '#E9ECEF', color: '#424242' },
};

const CHIP_SX = {
  height: 28,
  borderRadius: 14,
  fontWeight: 500,
  '& .MuiChip-label': {
    px: 1.25,
  },
} as const;

function formatCardDate(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return '';
  }

  return formatRuDate(toIsoDate(date));
}

export function CardTile({ card, context, statusLabel }: CardTileProps) {
  const authorName = getCardAuthorName(card.author);
  const dateLabel = formatCardDate(card.createdAt);
  const resultsText =
    card.results
      .map((result) => result.title)
      .filter(Boolean)
      .join(', ') || '—';
  const status = statusLabel ?? CARD_STATUS_LABELS[card.status];

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        minWidth: 0,
      }}
    >
      <Box sx={{ position: 'relative', flexShrink: 0 }}>
        {card.photo ? (
          <Box
            component='img'
            src={`data:image/jpeg;base64,${card.photo}`}
            alt={card.title}
            sx={{
              display: 'block',
              width: '100%',
              aspectRatio: '368 / 198',
              objectFit: 'cover',
            }}
          />
        ) : (
          <Box
            sx={{
              width: '100%',
              aspectRatio: '368 / 198',
              backgroundImage: "url('/background-card.svg')",
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 0.5,
              color: '#4A4A4A',
              textAlign: 'center',
              px: 2,
            }}
          >
            <StickyNote2Outlined sx={{ fontSize: 52 }} />

            <Typography
              sx={{
                fontSize: { xs: 16, sm: 18 },
                fontWeight: 700,
                letterSpacing: '0.02em',
                lineHeight: 1.2,
              }}
            >
              СТАНДАРТЫ И ПРАКТИКИ
            </Typography>
          </Box>
        )}

        {context.selectable && (
          <Checkbox
            checked={context.isSelected}
            onChange={context.onToggle}
            slotProps={{
              input: {
                'aria-label': `Выбрать карточку ${card.title}`,
              },
            }}
            sx={{
              position: 'absolute',
              top: 8,
              left: 8,
              p: 0.25,
              bgcolor: 'rgba(255, 255, 255, 0.9)',
              borderRadius: 1,
              '&:hover': {
                bgcolor: '#fff',
              },
            }}
          />
        )}
      </Box>

      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          flexGrow: 1,
          gap: 1,
          minWidth: 0,
          p: 2,
        }}
      >
        <Box
          sx={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: 1,
            minWidth: 0,
          }}
        >
          <Typography
            variant='body2'
            sx={{
              color: 'primary.main',
              fontWeight: 500,
              minWidth: 0,
              overflowWrap: 'anywhere',
            }}
          >
            {authorName}
            {dateLabel ? ` • ${dateLabel}` : ''}
          </Typography>

          {context.kebabMenu && context.kebabMenu.length > 0 && (
            <RowKebab actions={context.kebabMenu} alwaysVisible />
          )}
        </Box>

        <Box
          sx={{
            minHeight: 78,
            minWidth: 0,
          }}
        >
          <Typography
            component='h3'
            sx={{
              display: '-webkit-box',
              WebkitBoxOrient: 'vertical',
              WebkitLineClamp: 3,
              overflow: 'hidden',
              fontSize: 20,
              fontWeight: 700,
              lineHeight: '26px',
              overflowWrap: 'anywhere',
            }}
          >
            {card.title}
          </Typography>
        </Box>

        <Box
          sx={{
            display: 'flex',
            flexDirection: 'column',
            gap: 1,
            mt: 'auto',
            pt: 1,
            minWidth: 0,
          }}
        >
          <Typography
            variant='body2'
            sx={{
              color: 'text.secondary',
              overflowWrap: 'anywhere',
            }}
          >
            {resultsText}
          </Typography>

          <Stack
            direction='row'
            spacing={1}
            sx={{
              flexWrap: 'wrap',
              gap: 1,
            }}
          >
            <Chip
              size='small'
              label={status}
              sx={{ ...CHIP_SX, ...STATUS_CHIP_STYLES[card.status] }}
            />

            <Chip
              size='small'
              label={CARD_VISIBILITY_LABELS[card.visibility]}
              sx={{ ...CHIP_SX, bgcolor: '#E9ECEF', color: '#424242' }}
            />
          </Stack>
        </Box>
      </Box>
    </Box>
  );
}
