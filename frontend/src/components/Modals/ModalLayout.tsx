import type { ReactNode, Ref, WheelEvent } from 'react';

import {
  Box,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  type DialogProps,
} from '@mui/material';

type ModalLayoutProps = {
  open: boolean;
  onClose: () => void;
  /** Заголовок. Может содержать дополнительные элементы, например переключатель. */
  title: ReactNode;
  /** Кнопки в нижней части диалога. */
  actions: ReactNode;
  children: ReactNode;
  maxWidth?: DialogProps['maxWidth'];
  fullWidth?: boolean;
  titleId?: string;
  /** Кнопки, закреплённые у левого края диалога. */
  leftRail?: ReactNode;
  /** Кнопки, закреплённые у правого края диалога. */
  rightRail?: ReactNode;
  /** Ссылка на прокручиваемую область содержимого. */
  contentRef?: Ref<HTMLDivElement>;
};

/** Отступ боковых кнопок от края диалога. */
const RAIL_GAP = { xs: -20, sm: -30 };

const railSx = (side: 'left' | 'right') => ({
  position: 'absolute',
  top: '50%',
  [side]: RAIL_GAP,
  transform: {
    xs: 'translateY(-50%)',
    sm: side === 'left' ? 'translate(-100%, -50%)' : 'translate(100%, -50%)',
  },
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: 1.5,
  zIndex: 1,
});

/** Общий каркас модального окна: заголовок, содержимое и область действий. */
export function ModalLayout({
  open,
  onClose,
  title,
  actions,
  children,
  maxWidth,
  fullWidth = true,
  titleId,
  leftRail,
  rightRail,
  contentRef,
}: ModalLayoutProps) {
  // Кнопки на рейлах лежат вне прокручиваемой области: пробрасываем колесо в контент,
  // иначе наведение на кнопку блокирует прокрутку формы.
  const scrollContentOnWheel = (event: WheelEvent<HTMLDivElement>) => {
    if (typeof contentRef !== 'object' || contentRef === null) {
      return;
    }

    const content = contentRef.current;

    if (!content) {
      return;
    }

    const delta = event.deltaMode === 1 ? event.deltaY * 16 : event.deltaY;
    content.scrollTop += delta;
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth={fullWidth}
      maxWidth={maxWidth}
      aria-labelledby={titleId}
      slotProps={{ paper: { sx: { overflow: 'visible' } } }}
    >
      <DialogTitle
        id={titleId}
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'nowrap',
          gap: 2,
        }}
      >
        {title}
      </DialogTitle>

      <DialogContent ref={contentRef}>{children}</DialogContent>

      <DialogActions sx={{ px: 3 }}>{actions}</DialogActions>

      {leftRail && (
        <Box onWheel={scrollContentOnWheel} sx={railSx('left')}>
          {leftRail}
        </Box>
      )}

      {rightRail && (
        <Box onWheel={scrollContentOnWheel} sx={railSx('right')}>
          {rightRail}
        </Box>
      )}
    </Dialog>
  );
}
