import { useEffect, useRef, useState, type FormEvent } from 'react';

import { CardDraftForm } from '@/components/Modals/CardDraftForm';
import { ConfirmDialog } from '@/components/Modals/ConfirmDialog';
import { ModalLayout } from '@/components/Modals/ModalLayout';
import { Toggle, type ToggleOption } from '@/components/Modals/Toggle';
import {
  createEmptyForm,
  getValidationMessage,
  hasDraftContent,
  hasMetricContent,
  isEmptyDraft,
  toCreateCardRequest,
  validate,
  type FormErrors,
  type FormValues,
} from '@/components/Modals/cardDraft';
import { useToast, type ToastOptions } from '@/components/Toast';
import {
  CARD_VISIBILITY_LABELS,
  type CardCategory,
  type CardVisibility,
  type CreateCardRequest,
} from '@/utils/types/cards';
import AddIcon from '@mui/icons-material/Add';
import ChevronLeft from '@mui/icons-material/ChevronLeft';
import ChevronRight from '@mui/icons-material/ChevronRight';
import DeleteOutlined from '@mui/icons-material/DeleteOutlined';
import {
  Box,
  Button,
  Chip,
  IconButton,
  Tooltip,
  Typography,
} from '@mui/material';

type AddCardModalProps = {
  open: boolean;
  onClose: () => void;
  categories: CardCategory[];
  onSubmit: (payload: CreateCardRequest, photo: File | null) => Promise<void>;
  /** Вызывается после отправки хотя бы одной карточки: обновить список. */
  onSent?: () => void;
};

type DraftStatus = 'idle' | 'sending' | 'failed';

type CardDraft = {
  key: string;
  values: FormValues;
  errors: FormErrors;
  showErrors: boolean;
  status: DraftStatus;
};

const VISIBILITY_OPTIONS: ToggleOption<CardVisibility>[] = [
  { value: 'public', label: 'ПУБЛИЧНАЯ' },
  { value: 'protected', label: 'ЗАЩИЩЁННАЯ' },
  { value: 'private', label: 'ПРИВАТНАЯ' },
];

const RAIL_BUTTON_SX = {
  width: 44,
  height: 44,
  bgcolor: 'background.paper',
  border: '1px solid',
  borderColor: 'divider',
  boxShadow: 1,
  '&:hover': { bgcolor: 'action.hover' },
} as const;

const ADD_BUTTON_SX = {
  width: 48,
  height: 48,
  bgcolor: 'primary.main',
  color: 'primary.contrastText',
  boxShadow: 2,
  '&:hover': { bgcolor: 'primary.dark' },
  '&.Mui-disabled': { bgcolor: 'action.disabledBackground' },
} as const;

let draftKeyCounter = 0;

function createDraft(): CardDraft {
  draftKeyCounter += 1;

  return {
    key: `draft-${draftKeyCounter}`,
    values: createEmptyForm(),
    errors: {},
    showErrors: false,
    status: 'idle',
  };
}

function DraftPreview({ draft }: { draft: CardDraft }) {
  const { values } = draft;
  const metricsCount = values.metrics.filter(hasMetricContent).length;
  const eventsCount = values.events.filter((event) => event.trim()).length;
  const industry = values.industry.trim();

  return (
    <Box sx={{ maxWidth: 240, py: 0.5 }}>
      <Typography variant='subtitle2' sx={{ fontWeight: 600 }}>
        {values.title.trim() || 'Без названия'}
      </Typography>

      <Typography variant='caption' component='div' color='inherit'>
        {CARD_VISIBILITY_LABELS[values.visibility]}
        {industry ? ` · ${industry}` : ''}
      </Typography>

      <Typography variant='caption' component='div' color='inherit'>
        Показатели: {metricsCount} из 3 · Мероприятия: {eventsCount}
      </Typography>
    </Box>
  );
}

export function AddCardModal({
  open,
  onClose,
  categories,
  onSubmit,
  onSent,
}: AddCardModalProps) {
  const { showToast, dismissToast } = useToast();
  const formRef = useRef<HTMLFormElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const lastToastId = useRef<string | null>(null);
  const [drafts, setDrafts] = useState<CardDraft[]>(() => [createDraft()]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [sendingProgress, setSendingProgress] = useState<{
    done: number;
    total: number;
  } | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [focusRequest, setFocusRequest] = useState(0);
  const [closeConfirmOpen, setCloseConfirmOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<number | null>(null);

  const activeDraft = drafts[activeIndex] ?? drafts[0];
  const hasUnsavedDrafts = drafts.some((draft) =>
    hasDraftContent(draft.values)
  );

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
    setDrafts((current) =>
      current.map((draft, index) =>
        index === activeIndex
          ? {
              ...draft,
              values: next,
              errors: draft.showErrors ? validate(next) : draft.errors,
              status: draft.status === 'failed' ? 'idle' : draft.status,
            }
          : draft
      )
    );

    if (submitError) {
      setSubmitError(null);
    }
  };

  const resetDrafts = () => {
    setDrafts([createDraft()]);
    setActiveIndex(0);
    setSubmitError(null);
    setSendingProgress(null);
  };

  const switchTo = (index: number) => {
    if (isSubmitting || index === activeIndex) {
      return;
    }

    if (index < 0 || index >= drafts.length) {
      return;
    }

    setActiveIndex(index);
    setSubmitError(null);
    contentRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const addDraft = () => {
    if (isSubmitting) {
      return;
    }

    setDrafts((current) => [...current, createDraft()]);
    setActiveIndex(drafts.length);
    setSubmitError(null);
    contentRef.current?.scrollTo({ top: 0 });
  };

  const removeDraftAt = (index: number) => {
    const next = drafts.filter((_, currentIndex) => currentIndex !== index);

    setDrafts(next);
    setActiveIndex(Math.min(index, next.length - 1));
    setSubmitError(null);
  };

  const requestDelete = () => {
    if (isSubmitting) {
      return;
    }

    if (drafts.length === 1) {
      if (!isEmptyDraft(activeDraft.values)) {
        setDeleteTarget(activeIndex);
      }

      return;
    }

    if (isEmptyDraft(activeDraft.values)) {
      removeDraftAt(activeIndex);
      return;
    }

    setDeleteTarget(activeIndex);
  };

  const confirmDelete = () => {
    if (deleteTarget === null) {
      return;
    }

    if (drafts.length === 1) {
      setDrafts((current) => [
        {
          ...current[deleteTarget],
          values: createEmptyForm(),
          errors: {},
          showErrors: false,
          status: 'idle',
        },
      ]);
    } else {
      removeDraftAt(deleteTarget);
    }

    setDeleteTarget(null);
  };

  const requestClose = () => {
    if (isSubmitting) {
      return;
    }

    if (hasUnsavedDrafts) {
      setCloseConfirmOpen(true);
      return;
    }

    closeAndReset();
  };

  const closeAndReset = () => {
    setCloseConfirmOpen(false);
    setDeleteTarget(null);

    if (lastToastId.current) {
      dismissToast(lastToastId.current);
      lastToastId.current = null;
    }

    resetDrafts();
    onClose();
  };

  const submitAll = async () => {
    if (isSubmitting) {
      return;
    }

    const validated = drafts.map((draft) => ({
      ...draft,
      errors: validate(draft.values),
      showErrors: true,
    }));
    const firstInvalidIndex = validated.findIndex(
      (draft) => Object.keys(draft.errors).length > 0
    );

    setDrafts(validated);

    if (firstInvalidIndex !== -1) {
      const invalidDraft = validated[firstInvalidIndex];
      const title = invalidDraft.values.title.trim();

      setActiveIndex(firstInvalidIndex);
      setSubmitError(null);
      contentRef.current?.scrollTo({ top: 0 });
      replaceToast({
        title: `Проверьте карточку ${firstInvalidIndex + 1}`,
        message: `${title ? `«${title}»: ` : ''}${getValidationMessage(
          invalidDraft.errors
        )}`,
        use: 'warning',
      });
      setFocusRequest((request) => request + 1);
      return;
    }

    const batch = validated;
    let sent = 0;
    let failure: string | null = null;

    setIsSubmitting(true);
    setSubmitError(null);
    setSendingProgress({ done: 0, total: batch.length });

    for (let index = 0; index < batch.length; index += 1) {
      const draft = batch[index];

      setDrafts((current) =>
        current.map((item, currentIndex) =>
          currentIndex === index ? { ...item, status: 'sending' } : item
        )
      );

      try {
        await onSubmit(
          toCreateCardRequest(draft.values),
          draft.values.files[0] ?? null
        );
        sent += 1;
        setSendingProgress({ done: sent, total: batch.length });
      } catch {
        const title = draft.values.title.trim();

        failure = `Карточку ${index + 1}${
          title ? ` «${title}»` : ''
        } не удалось отправить`;
        break;
      }
    }

    setIsSubmitting(false);
    setSendingProgress(null);

    if (sent > 0) {
      onSent?.();
    }

    if (sent === batch.length) {
      replaceToast({
        message:
          sent === 1
            ? 'Карточка отправлена на модерацию'
            : `Отправлено карточек: ${sent}`,
        use: 'success',
      });

      resetDrafts();
      onClose();
      return;
    }

    const remaining = batch.slice(sent).map((draft, index) => ({
      ...draft,
      status: index === 0 ? ('failed' as const) : ('idle' as const),
    }));

    setDrafts(remaining);
    setActiveIndex(0);
    setSubmitError(failure);
    replaceToast({
      title: 'Отправка остановлена',
      message: `${failure}. Отправлено ${sent} из ${batch.length}.`,
      use: 'error',
    });
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void submitAll();
  };

  const submitLabel = sendingProgress
    ? `Отправляем ${Math.min(
        sendingProgress.done + 1,
        sendingProgress.total
      )} из ${sendingProgress.total}…`
    : 'Отправить на модерацию';

  return (
    <>
      <ModalLayout
        open={open}
        onClose={requestClose}
        maxWidth='md'
        titleId='add-card-title'
        contentRef={contentRef}
        title={
          <>
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1.5,
                minWidth: 0,
                flexWrap: 'wrap',
              }}
            >
              <Box
                component='span'
                sx={{ fontWeight: 600, textTransform: 'uppercase' }}
              >
                Создание карточки
              </Box>

              <Typography
                variant='caption'
                color='text.secondary'
                sx={{ whiteSpace: 'nowrap' }}
              >
                Карточка {activeIndex + 1} из {drafts.length}
              </Typography>

              <Tooltip placement='bottom' arrow title='Удалить карточку'>
                <span>
                  <IconButton
                    size='small'
                    onClick={requestDelete}
                    disabled={isSubmitting}
                    aria-label='Удалить карточку'
                    sx={{ ml: -1, color: 'text.secondary' }}
                  >
                    <DeleteOutlined fontSize='small' />
                  </IconButton>
                </span>
              </Tooltip>

              {activeDraft.status === 'failed' && (
                <Chip size='small' color='error' label='Не отправлена' />
              )}
            </Box>

            <Toggle
              value={activeDraft.values.visibility}
              options={VISIBILITY_OPTIONS}
              onChange={(visibility) =>
                applyValues({ ...activeDraft.values, visibility })
              }
              ariaLabel='Видимость карточки'
              disabled={isSubmitting}
            />
          </>
        }
        actions={
          <>
            <Button
              variant='outlined'
              onClick={requestClose}
              disabled={isSubmitting}
              sx={{ mr: 'auto' }}
            >
              Отмена
            </Button>

            <Button
              type='button'
              variant='contained'
              onClick={() => void submitAll()}
              disabled={isSubmitting}
            >
              {submitLabel}
            </Button>
          </>
        }
        leftRail={
          activeIndex > 0 ? (
            <Tooltip
              placement='right'
              arrow
              title={<DraftPreview draft={drafts[activeIndex - 1]} />}
            >
              <span>
                <IconButton
                  onClick={() => switchTo(activeIndex - 1)}
                  disabled={isSubmitting}
                  aria-label='Предыдущая карточка'
                  sx={RAIL_BUTTON_SX}
                >
                  <ChevronLeft />
                </IconButton>
              </span>
            </Tooltip>
          ) : undefined
        }
        rightRail={
          activeIndex < drafts.length - 1 ? (
            <Tooltip
              placement='left'
              arrow
              title={<DraftPreview draft={drafts[activeIndex + 1]} />}
            >
              <span>
                <IconButton
                  onClick={() => switchTo(activeIndex + 1)}
                  disabled={isSubmitting}
                  aria-label='Следующая карточка'
                  sx={RAIL_BUTTON_SX}
                >
                  <ChevronRight />
                </IconButton>
              </span>
            </Tooltip>
          ) : (
            <Tooltip placement='left' arrow title='Добавить карточку'>
              <span>
                <IconButton
                  onClick={addDraft}
                  disabled={isSubmitting}
                  aria-label='Добавить карточку'
                  sx={ADD_BUTTON_SX}
                >
                  <AddIcon />
                </IconButton>
              </span>
            </Tooltip>
          )
        }
      >
        <CardDraftForm
          key={activeDraft.key}
          values={activeDraft.values}
          errors={activeDraft.errors}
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

      <ConfirmDialog
        open={deleteTarget !== null}
        title={drafts.length === 1 ? 'Очистить карточку?' : 'Удалить карточку?'}
        description={
          drafts.length === 1
            ? 'Все поля карточки будут очищены. Вернуть данные не получится.'
            : `Карточка «${
                deleteTarget !== null
                  ? drafts[deleteTarget]?.values.title.trim() || 'Без названия'
                  : ''
              }» будет удалена из списка.`
        }
        confirmLabel={drafts.length === 1 ? 'Очистить' : 'Удалить'}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />

      <ConfirmDialog
        open={closeConfirmOpen}
        title='Закрыть без сохранения?'
        description={`Не отправлено карточек: ${
          drafts.filter((draft) => hasDraftContent(draft.values)).length
        }. Несохранённые данные и загруженные обложки будут потеряны.`}
        confirmLabel='Закрыть'
        onCancel={() => setCloseConfirmOpen(false)}
        onConfirm={closeAndReset}
      />
    </>
  );
}
