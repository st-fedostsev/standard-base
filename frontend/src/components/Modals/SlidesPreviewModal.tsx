import { useState } from 'react';

import ChevronLeft from '@mui/icons-material/ChevronLeft';
import ChevronRight from '@mui/icons-material/ChevronRight';
import { Alert, Box, Button, IconButton, Typography } from '@mui/material';

import { ModalLayout } from './ModalLayout';
import { SlidePreview, type SlidePreviewData } from './SlidePreview';

export type { SlidePreviewData } from './SlidePreview';

type SlidesPreviewModalProps = {
  open: boolean;
  slides: SlidePreviewData[];
  title?: string;
  confirmLabel: string;
  isSubmitting?: boolean;
  error?: string | null;
  onClose: () => void;
  onConfirm: () => void;
};

/** Карусель предпросмотра слайдов перед импортом или экспортом. */
export function SlidesPreviewModal({
  open,
  slides,
  title = 'Предпросмотр слайдов',
  confirmLabel,
  isSubmitting = false,
  error,
  onClose,
  onConfirm,
}: SlidesPreviewModalProps) {
  const [indexState, setIndexState] = useState({ key: '', index: 0 });
  const slidesKey = slides.map((slide) => slide.key).join('|');

  if (indexState.key !== slidesKey) {
    setIndexState({ key: slidesKey, index: 0 });
  }

  const index = indexState.index;
  const setIndex = (next: number | ((value: number) => number)) => {
    setIndexState((state) => ({
      key: slidesKey,
      index: typeof next === 'function' ? next(state.index) : next,
    }));
  };

  const current = slides[index] ?? null;
  const canGoPrev = index > 0;
  const canGoNext = index < slides.length - 1;

  return (
    <ModalLayout
      open={open}
      onClose={onClose}
      maxWidth='lg'
      titleId='slides-preview-title'
      title={
        <Box sx={{ minWidth: 0 }}>
          <Typography
            component='span'
            variant='h6'
            sx={{ display: 'block', fontWeight: 700 }}
          >
            {title}
          </Typography>

          {slides.length > 0 && (
            <Typography
              component='span'
              variant='caption'
              color='text.secondary'
            >
              Слайд {index + 1} из {slides.length}
            </Typography>
          )}
        </Box>
      }
      actions={
        <>
          <Button onClick={onClose} disabled={isSubmitting}>
            Отмена
          </Button>
          <Button
            variant='contained'
            onClick={onConfirm}
            disabled={isSubmitting || slides.length === 0}
          >
            {isSubmitting ? 'Подождите…' : confirmLabel}
          </Button>
        </>
      }
    >
      {error && (
        <Alert severity='warning' sx={{ mb: 2, whiteSpace: 'pre-line' }}>
          {error}
        </Alert>
      )}

      {current === null ? (
        <Typography variant='body2' color='text.secondary'>
          Нет слайдов для предпросмотра.
        </Typography>
      ) : (
        <>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: 'auto minmax(0, 1fr) auto',
              alignItems: 'center',
              gap: 1,
            }}
          >
            <IconButton
              aria-label='Предыдущий слайд'
              onClick={() => setIndex((value) => Math.max(0, value - 1))}
              disabled={!canGoPrev}
            >
              <ChevronLeft />
            </IconButton>

            <Box sx={{ minWidth: 0 }}>
              <SlidePreview slide={current} />

              {current.sourceLabel && (
                <Typography
                  variant='caption'
                  color='text.secondary'
                  sx={{ display: 'block', mt: 1 }}
                >
                  {current.sourceLabel}
                </Typography>
              )}
            </Box>

            <IconButton
              aria-label='Следующий слайд'
              onClick={() =>
                setIndex((value) => Math.min(slides.length - 1, value + 1))
              }
              disabled={!canGoNext}
            >
              <ChevronRight />
            </IconButton>
          </Box>

          {slides.length > 1 && (
            <Box
              sx={{
                display: 'flex',
                gap: 1,
                mt: 2,
                pb: 0.5,
                overflowX: 'auto',
              }}
            >
              {slides.map((slide, slideIndex) => (
                <Button
                  key={slide.key}
                  size='small'
                  variant={slideIndex === index ? 'contained' : 'outlined'}
                  onClick={() => setIndex(slideIndex)}
                  sx={{
                    flex: '0 0 auto',
                    minWidth: 40,
                    px: 1,
                    py: 0.25,
                  }}
                  aria-label={`Открыть слайд ${slideIndex + 1}`}
                >
                  {slideIndex + 1}
                </Button>
              ))}
            </Box>
          )}
        </>
      )}
    </ModalLayout>
  );
}
