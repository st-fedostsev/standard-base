import type { ReactNode, Ref } from 'react';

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

const railSx = (side: 'left' | 'right') => ({
  position: 'absolute',
  top: '50%',
  transform: 'translateY(-50%)',
  [side]: { xs: -14, sm: -22 },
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

      <DialogActions>{actions}</DialogActions>

      {leftRail && <Box sx={railSx('left')}>{leftRail}</Box>}
      {rightRail && <Box sx={railSx('right')}>{rightRail}</Box>}
    </Dialog>
  );
}
