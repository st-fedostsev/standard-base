import { DocsBlockRenderer } from '@/pages/DocsPage/components/DocsBlocks';
import type { DocsSection } from '@/pages/DocsPage/utils/docsContent';
import { Box, Chip, Paper, Typography } from '@mui/material';

type DocsSectionCardProps = {
  section: DocsSection;
};

/** Карточка раздела документации с якорем для содержания. */
export function DocsSectionCard({ section }: DocsSectionCardProps) {
  const Icon = section.icon;

  return (
    <Paper
      component='section'
      id={section.id}
      aria-labelledby={`${section.id}-title`}
      elevation={0}
      sx={{
        minWidth: 0,
        p: { xs: 2, sm: 3 },
        borderRadius: 2,
        border: '1px solid',
        borderColor: 'divider',
        boxShadow: '0 12px 36px rgba(25, 118, 210, 0.06)',
        scrollMarginTop: { xs: 16, md: 24 },
      }}
    >
      <Box
        sx={{
          display: 'flex',
          alignItems: 'flex-start',
          gap: 1.5,
          mb: 1,
        }}
      >
        <Box
          aria-hidden='true'
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            width: 40,
            height: 40,
            borderRadius: 1.5,
            bgcolor: 'action.selected',
            color: 'primary.main',
          }}
        >
          <Icon fontSize='small' />
        </Box>

        <Box sx={{ minWidth: 0 }}>
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 1,
            }}
          >
            <Typography
              id={`${section.id}-title`}
              component='h2'
              sx={{
                fontFamily: 'Raleway, sans-serif',
                fontSize: { xs: 20, sm: 22 },
                fontWeight: 600,
                lineHeight: 1.25,
                color: '#111111',
              }}
            >
              {section.title}
            </Typography>

            {section.adminOnly && (
              <Chip
                label='Для администратора'
                size='small'
                sx={{
                  height: 24,
                  bgcolor: 'action.selected',
                  color: 'primary.main',
                  fontWeight: 500,
                }}
              />
            )}
          </Box>

          <Typography
            variant='body2'
            sx={{ mt: 0.5, color: 'text.secondary', lineHeight: 1.5 }}
          >
            {section.summary}
          </Typography>
        </Box>
      </Box>

      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          gap: 2,
          mt: 2,
          minWidth: 0,
        }}
      >
        {section.blocks.map((block, index) => (
          <DocsBlockRenderer key={index} block={block} />
        ))}
      </Box>
    </Paper>
  );
}
