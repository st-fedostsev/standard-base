import { useEffect, type RefObject } from 'react';

export const NON_MODAL_ROOT_PROPS = {
  disableEnforceFocus: true,
  sx: {
    pointerEvents: 'none',
  },
} as const;

export const NON_MODAL_BACKDROP_SX = {
  pointerEvents: 'none',
} as const;

export const NON_MODAL_PAPER_PROPS = {
  'data-non-modal-layer': '',
  sx: {
    pointerEvents: 'auto',
  },
} as const;

export const NON_MODAL_MENU_SLOT_PROPS = {
  root: NON_MODAL_ROOT_PROPS,
  backdrop: { sx: NON_MODAL_BACKDROP_SX },
  paper: NON_MODAL_PAPER_PROPS,
} as const;

type DismissArgs = {
  open: boolean;
  onClose: () => void;
  anchorEl?: HTMLElement | null;
  ignoreRef?: RefObject<HTMLElement | null>;
};

/**
 * Закрывает non-modal слой по клику вне его содержимого. Backdrop у таких слоёв
 * не перехватывает pointerdown, поэтому клик доходит до элемента под ним.
 */
export function useDismissOnOutsidePointer({
  open,
  onClose,
  anchorEl,
  ignoreRef,
}: DismissArgs) {
  useEffect(() => {
    if (!open) {
      return;
    }

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target;

      if (!(target instanceof Element)) {
        onClose();
        return;
      }

      if (target.closest('[data-non-modal-layer]')) {
        return;
      }

      if (anchorEl?.contains(target)) {
        return;
      }

      if (ignoreRef?.current?.contains(target)) {
        return;
      }

      onClose();
    };

    const handleScroll = (event: Event) => {
      const target = event.target;

      // Скролл внутри самой выпадашки не должен её закрывать.
      if (
        target instanceof Element &&
        target.closest('[data-non-modal-layer]')
      ) {
        return;
      }

      if (!anchorEl) {
        onClose();
        return;
      }

      const rect = anchorEl.getBoundingClientRect();
      const margin = 8;
      const isVisible =
        rect.bottom > margin &&
        rect.top < window.innerHeight - margin &&
        rect.right > margin &&
        rect.left < window.innerWidth - margin;

      if (!isVisible) {
        onClose();
      }
    };

    document.addEventListener('pointerdown', handlePointerDown, true);
    document.addEventListener('scroll', handleScroll, true);

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown, true);
      document.removeEventListener('scroll', handleScroll, true);
    };
  }, [anchorEl, ignoreRef, onClose, open]);
}
