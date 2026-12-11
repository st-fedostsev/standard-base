import { useState, type ReactNode } from 'react';

import {
  Alert,
  Box,
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Typography,
} from '@mui/material';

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
  onConfirm: (selectedKeys: string[]) => void;
  renderSlideDetails?: (slide: SlidePreviewData) => ReactNode;
};

type PreviewState = {
  key: string;
  index: number;
  selected: Set<string>;
};

function createInitialState(slides: SlidePreviewData[]): PreviewState {
  return {
    key: slides.map((slide) => slide.key).join('|'),
    index: 0,
    selected: new Set(slides.map((slide) => slide.key)),
  };
}

/** Выбор и предпросмотр слайдов перед импортом или экспортом. */
export function SlidesPreviewModal({
  open,
  slides,
  title = 'Предпросмотр слайдов',
  confirmLabel,
  isSubmitting = false,
  error,
  onClose,
  onConfirm,
  renderSlideDetails,
}: SlidesPreviewModalProps) {
  const [state, setState] = useState<PreviewState>(() =>
    createInitialState(slides)
  );

  const slidesKey = slides.map((slide) => slide.key).join('|');
  const currentState =
    state.key === slidesKey ? state : createInitialState(slides);

  if (state.key !== slidesKey) {
    setState(currentState);
  }

  const { index, selected } = currentState;
  const current = slides[index] ?? null;

  const setIndex = (nextIndex: number) => {
    setState({
      key: slidesKey,
      index: nextIndex,
      selected,
    });
  };

  const toggleSelected = (key: string) => {
    const nextSelected = new Set(selected);

    if (nextSelected.has(key)) {
      nextSelected.delete(key);
    } else {
      nextSelected.add(key);
    }

    setState({
      key: slidesKey,
      index,
      selected: nextSelected,
    });
  };

  const handleConfirm = () => {
    if (selected.size > 0) {
      onConfirm([...selected]);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth='md'
      aria-labelledby='slides-preview-title'
      slotProps={{
        paper: {
          sx: {
            width: '100%',
            maxWidth: 640,
            bgcolor: '#E8E8E8',
            backgroundImage: 'none',
            borderRadius: 1,
            m: 2,
          },
        },
      }}
    >
      <DialogTitle
        id='slides-preview-title'
        sx={{
          px: 2,
          pt: 2,
          pb: 0,
          color: '#4A4A4A',
          fontSize: 22,
          fontWeight: 500,
          lineHeight: 1.2,
          textTransform: 'uppercase',
        }}
      >
        {title}
      </DialogTitle>

      <DialogContent sx={{ p: 2 }}>
        {error && (
          <Alert severity='warning' sx={{ mb: 2, whiteSpace: 'pre-line' }}>
            {error}
          </Alert>
        )}

        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: '148px minmax(0, 1fr)',
            gap: 2,
            alignItems: 'stretch',
          }}
        >
          <Box
            sx={{
              display: 'flex',
              flexDirection: 'column',
              gap: 1.5,
              maxHeight: 340,
              pr: 0.5,
              overflowY: 'auto',
            }}
          >
            {slides.map((slide, slideIndex) => (
              <Box
                key={slide.key}
                role='button'
                tabIndex={0}
                aria-label={`Открыть слайд ${slideIndex + 1}`}
                onClick={() => setIndex(slideIndex)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    setIndex(slideIndex);
                  }
                }}
                sx={{
                  position: 'relative',
                  flex: '0 0 auto',
                  width: '100%',
                  aspectRatio: '16 / 10',
                  overflow: 'hidden',
                  bgcolor: '#FFFFFF',
                  border: '2px solid',
                  borderColor:
                    slideIndex === index ? 'primary.main' : 'transparent',
                  borderRadius: 1,
                  cursor: 'pointer',
                  boxShadow: '0 1px 3px rgba(0, 0, 0, 0.12)',
                }}
              >
                {slide.photo ? (
                  <Box
                    component='img'
                    src={`data:image/jpeg;base64,${slide.photo}`}
                    alt={slide.title}
                    sx={{
                      display: 'block',
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                    }}
                  />
                ) : (
                  <Box
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      height: '100%',
                      p: 1,
                      textAlign: 'center',
                    }}
                  >
                    <Typography
                      variant='caption'
                      color='text.secondary'
                      sx={{
                        display: '-webkit-box',
                        overflow: 'hidden',
                        WebkitBoxOrient: 'vertical',
                        WebkitLineClamp: 2,
                        lineHeight: 1.25,
                      }}
                    >
                      {slide.title || 'Слайд'}
                    </Typography>
                  </Box>
                )}

                <Checkbox
                  size='small'
                  checked={selected.has(slide.key)}
                  onChange={() => toggleSelected(slide.key)}
                  onClick={(event) => event.stopPropagation()}
                  slotProps={{
                    input: {
                      'aria-label': `Выбрать слайд ${slideIndex + 1}`,
                    },
                  }}
                  sx={{
                    position: 'absolute',
                    top: 2,
                    right: 2,
                    p: 0.25,
                    color: 'primary.main',
                    '&.Mui-checked': { color: 'primary.main' },
                  }}
                />
              </Box>
            ))}
          </Box>

          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              minWidth: 0,
              minHeight: 260,
              p: 1,
              bgcolor: '#FFFFFF',
              border: '3px solid',
              borderColor: 'primary.main',
              borderRadius: 2,
            }}
          >
            {current === null ? (
              <Typography variant='body2' color='text.secondary'>
                Нет слайдов для предпросмотра.
              </Typography>
            ) : (
              <SlidePreview slide={current} flat />
            )}
          </Box>
        </Box>

        {renderSlideDetails && current !== null && (
          <Box sx={{ mt: 2 }}>{renderSlideDetails(current)}</Box>
        )}

        {current?.sourceLabel && (
          <Typography
            variant='caption'
            color='text.secondary'
            sx={{ display: 'block', mt: 1 }}
          >
            {current.sourceLabel}
          </Typography>
        )}
      </DialogContent>

      <DialogActions
        sx={{
          px: 2,
          pt: 0,
          pb: 2,
          justifyContent: 'space-between',
        }}
      >
        <Button
          variant='outlined'
          onClick={onClose}
          disabled={isSubmitting}
          sx={{
            minWidth: 100,
            bgcolor: '#FFFFFF',
            textTransform: 'uppercase',
          }}
        >
          Отмена
        </Button>
        <Button
          variant='contained'
          onClick={handleConfirm}
          disabled={isSubmitting || selected.size === 0}
          sx={{ minWidth: 100, textTransform: 'uppercase' }}
        >
          {isSubmitting ? 'Подождите…' : confirmLabel}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
