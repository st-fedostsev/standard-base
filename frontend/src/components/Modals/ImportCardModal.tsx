import { useState, type FormEvent } from 'react';

import { FileUpload } from '@/components/Modals/FileUpload';
import { ModalLayout } from '@/components/Modals/ModalLayout';
import {
  SlidesPreviewModal,
  type SlidePreviewData,
} from '@/components/Modals/SlidesPreviewModal';
import { Toggle, type ToggleOption } from '@/components/Modals/Toggle';
import { NonModalTextFieldSelect } from '@/components/NonModalSelect';
import { useToast } from '@/components/Toast/useToast';
import { api } from '@/utils/api';
import type {
  CardCategory,
  CardImportFileError,
  CardImportPreviewResponse,
  CardVisibility,
} from '@/utils/types/cards';
import { Alert, Box, Button, MenuItem, Typography } from '@mui/material';

type ImportCardModalProps = {
  open: boolean;
  categories: CardCategory[];
  onClose: () => void;
  onImported: () => void;
};

const VISIBILITY_OPTIONS: ToggleOption<CardVisibility>[] = [
  { value: 'public', label: 'ПУБЛИЧНАЯ' },
  { value: 'protected', label: 'ЗАЩИЩЁННАЯ' },
  { value: 'private', label: 'ПРИВАТНАЯ' },
];

function formatFileErrors(errors: CardImportFileError[]): string | null {
  if (errors.length === 0) {
    return null;
  }

  return errors.map((error) => `${error.fileName}: ${error.msg}`).join('\n');
}

type SlideSettings = {
  categoryId: string;
  visibility: CardVisibility;
};

/** Импорт карточек из PPTX: файлы, предпросмотр и настройки каждого слайда. */
export function ImportCardModal({
  open,
  categories,
  onClose,
  onImported,
}: ImportCardModalProps) {
  const { showToast } = useToast();

  const [files, setFiles] = useState<File[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<CardImportPreviewResponse | null>(
    null
  );
  const [settings, setSettings] = useState<Record<string, SlideSettings>>({});
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [isImporting, setIsImporting] = useState(false);

  const reset = () => {
    setFiles([]);
    setError(null);
    setPreview(null);
    setSettings({});
  };

  const updateSetting = (key: string, patch: Partial<SlideSettings>): void => {
    setSettings((prev) => ({
      ...prev,
      [key]: { ...prev[key], ...patch },
    }));
  };

  const handleClose = () => {
    if (isPreviewing || isImporting) {
      return;
    }

    reset();
    onClose();
  };

  const handlePreviewClose = () => {
    if (isImporting) {
      return;
    }

    setPreview(null);
  };

  const handlePreview = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (files.length === 0) {
      setError('Выберите хотя бы одну презентацию PPTX');
      return;
    }

    if (categories.length === 0) {
      setError('Сначала создайте хотя бы одну категорию');
      return;
    }

    setError(null);
    setIsPreviewing(true);

    try {
      const result = await api.Cards.previewImport(files);

      if (result.items.length === 0) {
        setError(
          formatFileErrors(result.errors) ??
            'Не удалось распознать ни одного слайда с карточкой'
        );
        return;
      }

      const defaultSettings: Record<string, SlideSettings> = {};
      result.items.forEach((item) => {
        defaultSettings[`${item.fileIndex}:${item.slideIndex}`] = {
          categoryId: categories[0].id,
          visibility: 'public',
        };
      });

      setSettings(defaultSettings);
      setPreview(result);
    } catch {
      setError('Не удалось разобрать презентации. Проверьте файлы.');
    } finally {
      setIsPreviewing(false);
    }
  };

  const handleImport = async (selectedKeys: string[]) => {
    if (preview === null || isImporting || selectedKeys.length === 0) {
      return;
    }

    const selected = new Set(selectedKeys);
    const selection = preview.items
      .filter((item) => selected.has(`${item.fileIndex}:${item.slideIndex}`))
      .map((item) => {
        const key = `${item.fileIndex}:${item.slideIndex}`;
        const itemSettings = settings[key];

        return {
          file_index: item.fileIndex,
          slide_index: item.slideIndex,
          category_id: itemSettings?.categoryId ?? '',
          visibility: itemSettings?.visibility ?? 'public',
        };
      });

    if (selection.some((item) => !item.category_id)) {
      showToast({
        message: 'Укажите категорию для каждого выбранного слайда',
        use: 'warning',
      });
      return;
    }

    setIsImporting(true);

    try {
      const result = await api.Cards.importCards({
        files,
        selection,
      });

      if (result.count === 0) {
        setError(
          formatFileErrors(result.errors) ??
            'Не удалось импортировать ни одной карточки'
        );
        setPreview(null);
        return;
      }

      if (result.errors.length > 0) {
        showToast({
          message: `Импортировано карточек: ${result.count}. Не удалось обработать файлов: ${result.errors.length}`,
          use: 'warning',
        });
      } else {
        showToast({
          message: `Импортировано карточек: ${result.count}`,
          use: 'success',
        });
      }

      reset();
      onImported();
      onClose();
    } catch {
      setError('Не удалось импортировать карточки. Проверьте файлы.');
      setPreview(null);
    } finally {
      setIsImporting(false);
    }
  };

  const slides: SlidePreviewData[] =
    preview?.items.map((item) => ({
      key: `${item.fileIndex}:${item.slideIndex}`,
      title: item.title,
      industry: item.industry,
      pilotStream: item.pilotStream,
      results: item.results,
      activities: item.activities,
      photo: item.photo,
      sourceLabel: `${item.fileName} · слайд ${item.slideIndex}`,
    })) ?? [];

  const renderSlideDetails = (slide: SlidePreviewData) => {
    const slideSettings = settings[slide.key];

    if (!slideSettings) {
      return null;
    }

    return (
      <Box>
        <Typography variant='subtitle2' sx={{ mb: 1, fontWeight: 600 }}>
          Настройки выбранного слайда
        </Typography>

        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', sm: 'minmax(0, 1fr) auto' },
            gap: 2,
            alignItems: 'end',
          }}
        >
          <NonModalTextFieldSelect
            fullWidth
            size='small'
            label='Категория'
            value={slideSettings.categoryId}
            onChange={(event) =>
              updateSetting(slide.key, { categoryId: event.target.value })
            }
          >
            {categories.map((category) => (
              <MenuItem key={category.id} value={category.id}>
                {category.name}
              </MenuItem>
            ))}
          </NonModalTextFieldSelect>

          <Box>
            <Typography
              variant='caption'
              color='text.secondary'
              sx={{ display: 'block' }}
            >
              Видимость
            </Typography>
            <Toggle
              value={slideSettings.visibility}
              options={VISIBILITY_OPTIONS}
              onChange={(visibility) =>
                updateSetting(slide.key, { visibility })
              }
              ariaLabel='Видимость карточки'
            />
          </Box>
        </Box>
      </Box>
    );
  };

  if (preview !== null) {
    return (
      <SlidesPreviewModal
        open={open}
        slides={slides}
        title='Импорт: выбор файлов'
        confirmLabel='Готово'
        isSubmitting={isImporting}
        error={formatFileErrors(preview.errors)}
        onClose={handlePreviewClose}
        onConfirm={(selectedKeys) => void handleImport(selectedKeys)}
        renderSlideDetails={renderSlideDetails}
      />
    );
  }

  return (
    <ModalLayout
      open={open}
      onClose={handleClose}
      maxWidth='sm'
      titleId='import-card-title'
      title={
        <Typography
          component='span'
          variant='h6'
          sx={{ display: 'block', fontWeight: 700 }}
        >
          Импорт карточек
        </Typography>
      }
      actions={
        <>
          <Button onClick={handleClose} disabled={isPreviewing}>
            Отмена
          </Button>
          <Button
            type='submit'
            form='import-card-form'
            variant='contained'
            disabled={isPreviewing}
          >
            {isPreviewing ? 'Разбор файлов…' : 'Предпросмотр'}
          </Button>
        </>
      }
    >
      <form
        id='import-card-form'
        onSubmit={(event) => void handlePreview(event)}
      >
        <Box sx={{ mt: 2 }}>
          <Typography
            variant='caption'
            color='text.secondary'
            sx={{ display: 'block' }}
          >
            Презентации *
          </Typography>
          <FileUpload
            value={files}
            onChange={setFiles}
            label='Загрузите презентации'
            hint='PPTX (до 10 файлов, макс. 3 МБ каждый)'
            accept='.pptx,application/vnd.openxmlformats-officedocument.presentationml.presentation'
            maxFiles={10}
            disabled={isPreviewing}
          />
        </Box>

        {error && (
          <Alert sx={{ mt: 2, whiteSpace: 'pre-line' }} severity='error'>
            {error}
          </Alert>
        )}
      </form>
    </ModalLayout>
  );
}
