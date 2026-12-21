import type { HomeFeature } from '@/pages/HomePage/utils/homeFeatures';
import ArrowForwardRounded from '@mui/icons-material/ArrowForwardRounded';
import { Box, Button, Typography } from '@mui/material';

type FeatureCardProps = {
  feature: HomeFeature;
  onDetails: (feature: HomeFeature) => void;
};

/** Блок возможности на главной странице. */
export function FeatureCard({ feature, onDetails }: FeatureCardProps) {
  const Icon = feature.icon;

  return (
    <Box
      component='article'
      sx={{
        display: 'flex',
        alignItems: 'flex-start',
        gap: { xs: 1.5, sm: 2 },
        height: '100%',
        p: { xs: 2, sm: 2.5, lg: 3 },
        border: '1px solid',
        borderColor: 'rgba(25, 118, 210, 0.1)',
        borderRadius: 3,
        bgcolor: '#FBFCFE',
        transition: 'border-color 160ms ease, box-shadow 160ms ease',
        '&:hover': {
          borderColor: 'rgba(25, 118, 210, 0.3)',
          boxShadow: '0 10px 28px rgba(25, 118, 210, 0.08)',
        },
        '@media (prefers-reduced-motion: reduce)': {
          transition: 'none',
        },
      }}
    >
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
          width: { xs: 46, sm: 54 },
          height: { xs: 46, sm: 54 },
          borderRadius: 2.5,
          bgcolor: '#EAF3FD',
          color: 'primary.main',
        }}
      >
        <Icon sx={{ fontSize: { xs: 25, sm: 29 } }} />
      </Box>

      <Box sx={{ minWidth: 0 }}>
        <Typography
          component='h2'
          sx={{
            m: 0,
            mb: 1,
            fontFamily: 'Raleway, sans-serif',
            fontSize: { xs: 17, sm: 20 },
            fontWeight: 600,
            lineHeight: 1.25,
            color: '#1D2B3A',
          }}
        >
          {feature.title}
        </Typography>

        <Typography
          sx={{
            mb: 1.25,
            fontSize: { xs: 14, sm: 15 },
            lineHeight: 1.55,
            color: 'text.secondary',
          }}
        >
          {feature.description}
        </Typography>

        <Button
          variant='text'
          size='small'
          onClick={() => onDetails(feature)}
          endIcon={<ArrowForwardRounded sx={{ fontSize: 18 }} />}
          aria-haspopup='dialog'
          sx={{
            ml: -1,
            px: 1,
            py: 0.5,
            fontSize: 14,
            fontWeight: 600,
            color: 'primary.main',
          }}
        >
          Подробнее
        </Button>
      </Box>
    </Box>
  );
}
