import type { ReactNode } from 'react';

import { Box, Paper, Typography } from '@mui/material';

type SectionCardProps = {
  title: string;
  subtitle?: ReactNode;
  children: ReactNode;
};

/** Карточка раздела главной с заголовком и пояснением. */
export function SectionCard({ title, subtitle, children }: SectionCardProps) {
  return (
    <Paper
      component='section'
      elevation={0}
      sx={{
        display: 'flex',
        flexDirection: 'column',
        gap: 2,
        height: '100%',
        minWidth: 0,
        p: { xs: 2, sm: 2.5 },
        borderRadius: 2,
        border: '1px solid',
        borderColor: 'divider',
        boxShadow: '0 12px 36px rgba(25, 118, 210, 0.06)',
      }}
    >
      <Box sx={{ minWidth: 0 }}>
        <Typography
          component='h2'
          sx={{
            fontFamily: 'Raleway, sans-serif',
            fontSize: 18,
            fontWeight: 600,
            lineHeight: 1.3,
            color: '#111111',
          }}
        >
          {title}
        </Typography>

        {subtitle != null && (
          <Typography variant='body2' sx={{ mt: 0.5, color: 'text.secondary' }}>
            {subtitle}
          </Typography>
        )}
      </Box>

      <Box sx={{ flexGrow: 1, minWidth: 0 }}>{children}</Box>
    </Paper>
  );
}
