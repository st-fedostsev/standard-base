import type { DocsQuickLink } from '@/pages/DocsPage/utils/docsContent';
import ArrowForwardRounded from '@mui/icons-material/ArrowForwardRounded';
import { Box, ButtonBase, Typography } from '@mui/material';

type DocsQuickStartProps = {
  links: DocsQuickLink[];
  onNavigate: (id: string) => void;
};

/** Блок «С чего начать» с быстрыми переходами к разделам документации. */
export function DocsQuickStart({ links, onNavigate }: DocsQuickStartProps) {
  return (
    <Box
      component='section'
      aria-labelledby='docs-quick-start-title'
      sx={{ minWidth: 0 }}
    >
      <Typography
        id='docs-quick-start-title'
        component='h2'
        sx={{
          mb: 1.5,
          fontFamily: 'Raleway, sans-serif',
          fontSize: 20,
          fontWeight: 600,
          lineHeight: 1.3,
          color: '#111111',
        }}
      >
        С чего начать
      </Typography>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: {
            xs: 'minmax(0, 1fr)',
            md: 'repeat(3, minmax(0, 1fr))',
          },
          gap: 2,
        }}
      >
        {links.map((link) => {
          const Icon = link.icon;

          return (
            <ButtonBase
              key={link.id}
              type='button'
              onClick={() => onNavigate(link.targetId)}
              sx={{
                display: 'flex',
                alignItems: 'flex-start',
                justifyContent: 'flex-start',
                gap: 1.5,
                width: '100%',
                height: '100%',
                minWidth: 0,
                p: 2.5,
                borderRadius: 2,
                border: '1px solid',
                borderColor: 'divider',
                bgcolor: 'background.paper',
                boxShadow: '0 12px 36px rgba(25, 118, 210, 0.06)',
                textAlign: 'left',
                transition:
                  'border-color 0.15s ease, background-color 0.15s ease',
                '&:hover': {
                  borderColor: 'primary.main',
                  bgcolor: 'action.hover',
                },
                '&:focus-visible': {
                  outline: '2px solid',
                  outlineColor: 'primary.main',
                  outlineOffset: 2,
                },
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

              <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                <Typography variant='subtitle1' sx={{ fontWeight: 600 }}>
                  {link.title}
                </Typography>

                <Typography
                  variant='body2'
                  sx={{ mt: 0.5, color: 'text.secondary', lineHeight: 1.5 }}
                >
                  {link.description}
                </Typography>
              </Box>

              <ArrowForwardRounded
                aria-hidden='true'
                sx={{ flexShrink: 0, mt: 0.25, color: 'text.secondary' }}
              />
            </ButtonBase>
          );
        })}
      </Box>
    </Box>
  );
}
