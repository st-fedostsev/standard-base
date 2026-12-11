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

/** Импорт карточек из PPTX: файлы, категория, видимость и предпросмотр слайдов. */
export function ImportCardModal({
  open,
  categories,
  onClose,
  onImported,
}: ImportCardModalProps) {
  const { showToast } = useToast();

  const [categoryId, setCategoryId] = useState('');
  const [visibility, setVisibility] = useState<CardVisibility>('public');
  const [files, setFiles] = useState<File[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<CardImportPreviewResponse | null>(
    null
  );
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [isImporting, setIsImporting] = useState(false);

  const reset = () => {
    setCategoryId('');
    setVisibility('public');
    setFiles([]);
    setError(null);
    setPreview(null);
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

    if (!categoryId) {
      setError('Выберите категорию');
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
      .map((item) => ({
        file_index: item.fileIndex,
        slide_index: item.slideIndex,
      }));

    setIsImporting(true);

    try {
      const result = await api.Cards.importCards({
        category_id: categoryId,
        visibility,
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
        <NonModalTextFieldSelect
          fullWidth
          size='small'
          label='Категория'
          value={categoryId}
          onChange={(event) => setCategoryId(event.target.value)}
        >
          {categories.map((category) => (
            <MenuItem key={category.id} value={category.id}>
              {category.name}
            </MenuItem>
          ))}
        </NonModalTextFieldSelect>

        <Box sx={{ mt: 2 }}>
          <Typography
            variant='caption'
            color='text.secondary'
            sx={{ display: 'block' }}
          >
            Видимость
          </Typography>
          <Toggle
            value={visibility}
            options={VISIBILITY_OPTIONS}
            onChange={setVisibility}
            ariaLabel='Видимость карточки'
            disabled={isPreviewing}
          />
        </Box>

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
