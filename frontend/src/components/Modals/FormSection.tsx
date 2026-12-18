import type { ReactNode } from 'react';

import { Box, Stack, Typography } from '@mui/material';

type FormSectionProps = {
  title: string;
  description?: string;
  /** Дополнительный элемент справа от заголовка, например счётчик. */
  action?: ReactNode;
  children: ReactNode;
};

/** Смысловой блок формы: заголовок, подсказка и поля. */
export function FormSection({
  title,
  description,
  action,
  children,
}: FormSectionProps) {
  return (
    <Stack
      component='section'
      spacing={1.5}
      sx={{
        '&:not(:first-of-type)': {
          pt: 2,
          borderTop: '1px solid',
          borderColor: 'divider',
        },
      }}
    >
      <Box
        sx={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: 2,
        }}
      >
        <Box>
          <Typography
            component='h3'
            variant='subtitle2'
            sx={{ fontWeight: 600, lineHeight: '22px' }}
          >
            {title}
          </Typography>

          {description && (
            <Typography
              variant='caption'
              color='text.secondary'
              sx={{ display: 'block', mt: 0.25 }}
            >
              {description}
            </Typography>
          )}
        </Box>

        {action}
      </Box>

      {children}
    </Stack>
  );
}
