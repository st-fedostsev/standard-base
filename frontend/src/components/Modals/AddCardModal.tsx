import { useEffect, useRef, useState, type FormEvent } from 'react';

import { CardDraftForm } from '@/components/Modals/CardDraftForm';
import { ModalLayout } from '@/components/Modals/ModalLayout';
import { Toggle, type ToggleOption } from '@/components/Modals/Toggle';
import {
  createEmptyForm,
  getValidationMessage,
  toCreateCardRequest,
  validate,
  type FormErrors,
  type FormValues,
} from '@/components/Modals/cardDraft';
import { useToast, type ToastOptions } from '@/components/Toast';
import type {
  CardCategory,
  CardVisibility,
  CreateCardRequest,
} from '@/utils/types/cards';
import { Box, Button, Typography } from '@mui/material';

type AddCardModalProps = {
  open: boolean;
  onClose: () => void;
  categories: CardCategory[];
  onSubmit: (payload: CreateCardRequest, photo: File | null) => Promise<void>;
};

const VISIBILITY_OPTIONS: ToggleOption<CardVisibility>[] = [
  { value: 'public', label: 'ПУБЛИЧНАЯ' },
  { value: 'protected', label: 'ЗАЩИЩЁННАЯ' },
  { value: 'private', label: 'ПРИВАТНАЯ' },
];

export function AddCardModal({
  open,
  onClose,
  categories,
  onSubmit,
}: AddCardModalProps) {
  const { showToast, dismissToast } = useToast();
  const formRef = useRef<HTMLFormElement>(null);
  const lastToastId = useRef<string | null>(null);
  const [values, setValues] = useState<FormValues>(createEmptyForm);
  const [errors, setErrors] = useState<FormErrors>({});
  const [showErrors, setShowErrors] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [focusRequest, setFocusRequest] = useState(0);

  const replaceToast = (options: ToastOptions) => {
    if (lastToastId.current) {
      dismissToast(lastToastId.current);
    }

    lastToastId.current = showToast(options);
  };

  // Ошибки уже в DOM: можно перевести фокус к первому невалидному полю.
  useEffect(() => {
    if (focusRequest === 0) {
      return;
    }

    const form = formRef.current;

    if (!form) {
      return;
    }

    const target =
      form.querySelector<HTMLElement>('[aria-invalid="true"]') ??
      form.querySelector<HTMLElement>('[role="combobox"]');

    if (!target) {
      return;
    }

    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, [focusRequest]);

  const applyValues = (next: FormValues) => {
    setValues(next);

    if (showErrors) {
      setErrors(validate(next));
    }

    if (submitError) {
      setSubmitError(null);
    }
  };

  const resetForm = () => {
    setValues(createEmptyForm());
    setErrors({});
    setShowErrors(false);
    setSubmitError(null);
  };

  const handleClose = () => {
    if (isSubmitting) {
      return;
    }

    if (lastToastId.current) {
      dismissToast(lastToastId.current);
      lastToastId.current = null;
    }

    resetForm();
    onClose();
  };

  const submitForm = async () => {
    if (isSubmitting) {
      return;
    }

    const nextErrors = validate(values);

    setErrors(nextErrors);
    setShowErrors(true);

    if (Object.keys(nextErrors).length > 0) {
      replaceToast({
        title: 'Проверьте форму',
        message: getValidationMessage(nextErrors),
        use: 'warning',
      });
      setFocusRequest((request) => request + 1);
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      await onSubmit(toCreateCardRequest(values), values.files[0] ?? null);

      replaceToast({
        message: 'Карточка отправлена на модерацию',
        use: 'success',
      });

      resetForm();
      onClose();
    } catch {
      const message = 'Не удалось создать карточку. Попробуйте ещё раз.';

      setSubmitError(message);
      replaceToast({ message, use: 'error' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void submitForm();
  };

  return (
    <ModalLayout
      open={open}
      onClose={handleClose}
      maxWidth='md'
      titleId='add-card-title'
      title={
        <>
          <Box
            component='span'
            sx={{ fontWeight: 600, textTransform: 'uppercase' }}
          >
            Создание карточки
          </Box>

          <Toggle
            value={values.visibility}
            options={VISIBILITY_OPTIONS}
            onChange={(visibility) => applyValues({ ...values, visibility })}
            ariaLabel='Видимость карточки'
            disabled={isSubmitting}
          />
        </>
      }
      actions={
        <>
          <Button variant='text' onClick={handleClose} disabled={isSubmitting}>
            Отмена
          </Button>

          <Button
            type='button'
            variant='contained'
            onClick={() => void submitForm()}
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Отправка...' : 'Отправить на модерацию'}
          </Button>
        </>
      }
    >
      <CardDraftForm
        values={values}
        errors={errors}
        categories={categories}
        disabled={isSubmitting}
        formRef={formRef}
        onSubmit={handleSubmit}
        onChange={applyValues}
      />

      {submitError && (
        <Typography role='alert' color='error' sx={{ mt: 2 }}>
          {submitError}
        </Typography>
      )}
    </ModalLayout>
  );
}
