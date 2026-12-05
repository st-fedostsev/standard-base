import { Box, Checkbox, Typography } from '@mui/material';

import type { TableViewProps } from '../types';

type CardToolbarProps<T> = Pick<
  TableViewProps<T>,
  'selectable' | 'allSelected' | 'someSelected' | 'onToggleAll' | 'state'
>;

export function CardToolbar<T>({
  selectable,
  allSelected,
  someSelected,
  onToggleAll,
  state,
}: CardToolbarProps<T>) {
  if (!selectable) {
    return null;
  }

  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 1,
        mb: 2,
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center' }}>
        <Checkbox
          checked={allSelected}
          indeterminate={someSelected}
          onChange={onToggleAll}
          disabled={state !== 'data'}
          slotProps={{
            input: {
              'aria-label': 'Выбрать все видимые карточки',
            },
          }}
        />

        <Typography variant='body2'>Выбрать все</Typography>
      </Box>
    </Box>
  );
}
