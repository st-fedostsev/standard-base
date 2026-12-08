import type { ReactNode } from 'react';

import { Box } from '@mui/material';

type ProfileFrameProps = {
  avatar: ReactNode;
  children: ReactNode;
};

export function ProfileFrame({ avatar, children }: ProfileFrameProps) {
  return (
    <Box
      sx={{
        width: '100%',
        maxWidth: 1400,
        bgcolor: 'background.paper',
        borderRadius: { xs: '24px', md: '48px' },
        p: { xs: 2.5, sm: 3.5, md: '32px 56px' },
        display: 'grid',
        gridTemplateColumns: { xs: '1fr', md: '180px minmax(0, 1fr)' },
        columnGap: { xs: 0, md: 5 },
        rowGap: { xs: 3, md: 0 },
        alignItems: 'start',
      }}
    >
      {avatar}

      <Box sx={{ minWidth: 0 }}>{children}</Box>
    </Box>
  );
}
