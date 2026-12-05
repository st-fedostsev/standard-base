import { CellLines, SORT_LABELS, type Column } from '@/components/DataTable';
import { getCardAuthorName } from '@/pages/CardPage/utils/cardUtils';
import { formatRuDate, toIsoDate } from '@/utils/date';
import {
  CARD_VISIBILITY_LABELS,
  type CardAuthor,
  type CardRow,
} from '@/utils/types/cards';
import { Avatar, Chip, Stack } from '@mui/material';

function getAuthorInitials(author: CardAuthor): string {
  return `${author.firstName.charAt(0)}${author.lastName.charAt(0)}`.toUpperCase();
}

function getCardDate(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return '';
  }

  return formatRuDate(toIsoDate(date));
}

export const MODERATION_CARD_COLUMNS: Column<CardRow>[] = [
  {
    key: 'author',
    title: 'Автор',
    width: 360,
    sortValue: (card) => getCardAuthorName(card.author),
    sortLabels: SORT_LABELS.text,
    render: (card) => (
      <Stack direction='row' spacing={1.5} sx={{ alignItems: 'center' }}>
        <Avatar
          alt=''
          sx={{
            width: 32,
            height: 32,
            bgcolor: '#E0E0E0',
            color: '#616161',
            fontSize: 12,
            fontWeight: 600,
          }}
        >
          {getAuthorInitials(card.author)}
        </Avatar>

        <CellLines
          primary={getCardAuthorName(card.author)}
          secondary={`ID ${card.author.id}`}
        />
      </Stack>
    ),
  },
  {
    key: 'title',
    title: 'Заголовок',
    width: 460,
    sortValue: (card) => card.title,
    sortLabels: SORT_LABELS.text,
    render: (card) => (
      <CellLines primary={card.title} secondary={`ID ${card.id}`} />
    ),
  },
  {
    key: 'category',
    title: 'Категория',
    width: 170,
    sortValue: (card) => card.category.name,
    sortLabels: SORT_LABELS.text,
    render: (card) => (
      <Chip size='small' variant='filled' label={card.category.name} />
    ),
  },
  {
    key: 'visibility',
    title: 'Доступ',
    width: 170,
    sortValue: (card) => CARD_VISIBILITY_LABELS[card.visibility],
    sortLabels: SORT_LABELS.text,
    render: (card) => (
      <Chip
        size='small'
        variant='filled'
        label={CARD_VISIBILITY_LABELS[card.visibility]}
      />
    ),
  },
  {
    key: 'created',
    title: 'Дата',
    width: 140,
    sortValue: (card) => new Date(card.createdAt).getTime(),
    sortLabels: SORT_LABELS.dateNewFirst,
    render: (card) => getCardDate(card.createdAt),
  },
];
