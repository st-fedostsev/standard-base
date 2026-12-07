import { useRef, useState } from 'react';

import {
  Box,
  Select,
  TextField,
  type SelectProps,
  type TextFieldProps,
} from '@mui/material';

import {
  NON_MODAL_MENU_SLOT_PROPS,
  useDismissOnOutsidePointer,
} from './nonModal';

type NonModalSelectProps<T = unknown> = Omit<
  SelectProps<T>,
  'open' | 'onOpen' | 'onClose'
> & {
  open?: boolean;
  onOpen?: () => void;
  onClose?: () => void;
};

export function NonModalSelect<T = unknown>({
  open: openProp,
  onOpen,
  onClose,
  MenuProps,
  ...props
}: NonModalSelectProps<T>) {
  const [internalOpen, setInternalOpen] = useState(false);
  const anchorRef = useRef<HTMLDivElement>(null);
  const open = openProp ?? internalOpen;

  const handleOpen = () => {
    setInternalOpen(true);
    onOpen?.();
  };

  const handleClose = () => {
    setInternalOpen(false);
    onClose?.();
  };

  useDismissOnOutsidePointer({
    open,
    onClose: handleClose,
    ignoreRef: anchorRef,
  });

  return (
    <Box ref={anchorRef} sx={{ minWidth: 0, width: '100%' }}>
      <Select<T>
        open={open}
        onOpen={handleOpen}
        onClose={handleClose}
        MenuProps={{
          ...MenuProps,
          disableScrollLock: true,
          transitionDuration: 0,
          slotProps: {
            ...MenuProps?.slotProps,
            ...NON_MODAL_MENU_SLOT_PROPS,
          },
        }}
        {...props}
      />
    </Box>
  );
}

export function NonModalTextFieldSelect({
  slotProps,
  ...props
}: TextFieldProps) {
  const [open, setOpen] = useState(false);
  const anchorRef = useRef<HTMLDivElement>(null);

  const handleClose = () => {
    setOpen(false);
  };

  useDismissOnOutsidePointer({
    open,
    onClose: handleClose,
    ignoreRef: anchorRef,
  });

  return (
    <Box ref={anchorRef} sx={{ minWidth: 0, width: '100%' }}>
      <TextField
        select
        {...props}
        slotProps={{
          ...slotProps,
          select: {
            open,
            onOpen: () => setOpen(true),
            onClose: handleClose,
            MenuProps: {
              disableScrollLock: true,
              transitionDuration: 0,
              slotProps: NON_MODAL_MENU_SLOT_PROPS,
            },
          },
        }}
      />
    </Box>
  );
}
