import { useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';

import { FeatureCard } from '@/pages/HomePage/components/FeatureCard';
import { FeatureDetailsDialog } from '@/pages/HomePage/components/FeatureDetailsDialog';
import { HomeIllustration } from '@/pages/HomePage/components/HomeIllustration';
import {
  HOME_FEATURES,
  type HomeFeature,
} from '@/pages/HomePage/utils/homeFeatures';
import { useCurrentRole } from '@/utils/hooks/useCurrentRole';
import { hasAccess } from '@/utils/types/roles';
import ArrowForwardRounded from '@mui/icons-material/ArrowForwardRounded';
import { Box, Button, Divider, Typography } from '@mui/material';

export function HomePage() {
  const navigate = useNavigate();
  const role = useCurrentRole();
  const [selectedFeature, setSelectedFeature] = useState<HomeFeature | null>(
    null
  );

  const selectedAction =
    selectedFeature?.action && hasAccess(role, selectedFeature.action.roles)
      ? {
          to: selectedFeature.action.to,
          label: selectedFeature.action.label,
        }
      : null;

  const handleAction = (to: string) => {
    setSelectedFeature(null);
    navigate(to);
  };

  return (
    <>
      <Box
        sx={{
          width: '100%',
          maxWidth: 1280,
          mx: 'auto',
        }}
      >
        <Box
          component='section'
          aria-labelledby='home-title'
          sx={{
            px: { xs: 2.5, sm: 4, lg: 6 },
            py: { xs: 3, sm: 4, lg: 5 },
            bgcolor: 'background.paper',
            borderRadius: { xs: '20px', md: '32px' },
            boxShadow: '0 12px 36px rgba(25, 118, 210, 0.06)',
          }}
        >
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: {
                xs: 'minmax(0, 1fr)',
                md: 'minmax(0, 1.05fr) minmax(320px, 0.95fr)',
              },
              alignItems: 'center',
              columnGap: { md: 4, lg: 6 },
              rowGap: { xs: 1, md: 0 },
            }}
          >
            <Box sx={{ minWidth: 0 }}>
              <Typography
                id='home-title'
                component='h1'
                sx={{
                  m: 0,
                  mb: 2,
                  maxWidth: 620,
                  fontFamily: 'Raleway, sans-serif',
                  fontSize: { xs: 30, sm: 38, lg: 46 },
                  fontWeight: 600,
                  lineHeight: 1.15,
                  letterSpacing: '-0.01em',
                  color: '#111827',
                  overflowWrap: 'anywhere',
                }}
              >
                Это главная страница вашей базы знаний
              </Typography>

              <Typography
                sx={{
                  maxWidth: 560,
                  mb: 3,
                  fontSize: { xs: 15, sm: 17 },
                  lineHeight: 1.6,
                  color: 'text.secondary',
                }}
              >
                Собирайте проверенные стандарты и лучшие практики в одном месте:
                создавайте карточки, находите нужные решения и делитесь опытом с
                коллегами.
              </Typography>

              <Button
                component={RouterLink}
                to='/base'
                variant='contained'
                size='large'
                endIcon={<ArrowForwardRounded />}
                sx={{
                  minHeight: 48,
                  px: 2.5,
                  py: 1.25,
                  fontSize: 16,
                  fontWeight: 600,
                  borderRadius: 2,
                  boxShadow: '0 10px 24px rgba(25, 118, 210, 0.24)',
                  '&:hover': {
                    boxShadow: '0 12px 28px rgba(25, 118, 210, 0.32)',
                  },
                }}
              >
                Продолжить
              </Button>
            </Box>

            <HomeIllustration />
          </Box>

          <Divider
            sx={{
              my: { xs: 3.5, sm: 4, lg: 5 },
              borderColor: 'rgba(25, 118, 210, 0.1)',
            }}
          />

          <Box
            component='section'
            aria-label='Возможности базы знаний'
            sx={{
              display: 'grid',
              gridTemplateColumns: {
                xs: 'minmax(0, 1fr)',
                md: 'repeat(2, minmax(0, 1fr))',
              },
              gap: { xs: 1.5, sm: 2 },
            }}
          >
            {HOME_FEATURES.map((feature) => (
              <FeatureCard
                key={feature.id}
                feature={feature}
                onDetails={setSelectedFeature}
              />
            ))}
          </Box>
        </Box>
      </Box>

      <FeatureDetailsDialog
        feature={selectedFeature}
        action={selectedAction}
        onAction={handleAction}
        onClose={() => setSelectedFeature(null)}
      />
    </>
  );
}
