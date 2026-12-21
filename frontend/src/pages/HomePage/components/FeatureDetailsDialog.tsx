import type { HomeFeature } from '@/pages/HomePage/utils/homeFeatures';
import { ModalLayout } from '@/components/Modals/ModalLayout';
import { Box, Button, Typography } from '@mui/material';

type FeatureDetailsDialogProps = {
  feature: HomeFeature | null;
  /**
   * Куда перейти по основной кнопке. Кнопка показывается, только если действие
   * доступно.
   */
  action?: { to: string; label: string } | null;
  onAction: (to: string) => void;
  onClose: () => void;
};

/** Окно с подробностями о возможности и переходом в нужный раздел. */
export function FeatureDetailsDialog({
  feature,
  action,
  onAction,
  onClose,
}: FeatureDetailsDialogProps) {
  if (!feature) {
    return null;
  }

  const Icon = feature.icon;

  return (
    <ModalLayout
      open
      onClose={onClose}
      maxWidth='sm'
      titleId='home-feature-dialog-title'
      title={
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              width: 42,
              height: 42,
              borderRadius: 2,
              bgcolor: '#EAF3FD',
              color: 'primary.main',
            }}
          >
            <Icon sx={{ fontSize: 24 }} />
          </Box>

          <Typography
            component='span'
            sx={{
              fontFamily: 'Raleway, sans-serif',
              fontSize: { xs: 18, sm: 20 },
              fontWeight: 600,
              lineHeight: 1.25,
              color: '#1D2B3A',
            }}
          >
            {feature.title}
          </Typography>
        </Box>
      }
      actions={
        <>
          <Button variant='text' onClick={onClose}>
            Закрыть
          </Button>

          {action && (
            <Button variant='contained' onClick={() => onAction(action.to)}>
              {action.label}
            </Button>
          )}
        </>
      }
    >
      <Typography
        sx={{
          fontSize: 15,
          lineHeight: 1.65,
          color: 'text.secondary',
        }}
      >
        {feature.details}
      </Typography>
    </ModalLayout>
  );
}
