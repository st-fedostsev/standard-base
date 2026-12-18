import type { FormEvent, RefObject } from 'react';

import { AppForm } from '@/components/AppForm';
import { FieldRow } from '@/components/FieldRow';
import { FileUpload } from '@/components/FileUpload';
import { Input } from '@/components/Input';
import {
  EVENT_MAX_LENGTH,
  MAX_EVENTS,
  METRIC_TITLE_MAX_LENGTH,
  SHORT_TEXT_MAX_LENGTH,
  TITLE_MAX_LENGTH,
  hasMetricContent,
  parseMetricNumber,
  sanitizeDecimal,
  type FormErrors,
  type FormValues,
} from '@/components/Modals/cardDraft';
import { FormSection } from '@/components/Modals/FormSection';
import { SwitchField } from '@/components/Modals/SwitchField';
import { NonModalSelect } from '@/components/NonModalSelect';
import { TruncatedText } from '@/components/TruncatedText';
import type { CardCategory } from '@/utils/types/cards';
import { ALL_FILE_TYPES } from '@/utils/types/fileTypes';
import {
  Box,
  Button,
  FormControl,
  FormHelperText,
  InputLabel,
  MenuItem,
  Stack,
  Typography,
} from '@mui/material';

type CardDraftFormProps = {
  values: FormValues;
  errors: FormErrors;
  categories: CardCategory[];
  /** Блокирует поля на время отправки. */
  disabled?: boolean;
  formRef: RefObject<HTMLFormElement | null>;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onChange: (values: FormValues) => void;
};

/** Поля одной карточки. Состояние и валидация живут в родителе. */
export function CardDraftForm({
  values,
  errors,
  categories,
  disabled = false,
  formRef,
  onSubmit,
  onChange,
}: CardDraftFormProps) {
  const applyValues = (next: FormValues) => {
    onChange(next);
  };

  const updateField = <K extends keyof FormValues>(
    key: K,
    value: FormValues[K]
  ) => {
    applyValues({ ...values, [key]: value });
  };

  const updateMetricTitle = (index: number, title: string) => {
    applyValues({
      ...values,
      metrics: values.metrics.map((metric, currentIndex) =>
        currentIndex === index ? { ...metric, title } : metric
      ),
    });
  };

  const updateMetricValue = (
    index: number,
    key: 'before' | 'after',
    value: string
  ) => {
    applyValues({
      ...values,
      metrics: values.metrics.map((metric, currentIndex) => {
        if (currentIndex !== index) {
          return metric;
        }

        const next = {
          ...metric,
          [key]: sanitizeDecimal(value),
        };

        if (
          parseMetricNumber(next.before) === null ||
          parseMetricNumber(next.after) === null
        ) {
          next.enabled = false;
        }

        return next;
      }),
    });
  };

  const updateMetricSwitch = (index: number, enabled: boolean) => {
    applyValues({
      ...values,
      metrics: values.metrics.map((metric, currentIndex) =>
        currentIndex === index ? { ...metric, enabled } : metric
      ),
    });
  };

  const clearMetric = (index: number) => {
    applyValues({
      ...values,
      metrics: values.metrics.map((metric, currentIndex) =>
        currentIndex === index
          ? { title: '', enabled: false, before: '', after: '' }
          : metric
      ),
    });
  };

  const updateEvent = (index: number, value: string) => {
    const events = values.events.map((event, currentIndex) =>
      currentIndex === index ? value : event
    );

    const isLast = index === values.events.length - 1;

    if (isLast && value.trim() && events.length < MAX_EVENTS) {
      events.push('');
    }

    while (
      events.length > 1 &&
      !events[events.length - 1].trim() &&
      !events[events.length - 2].trim()
    ) {
      events.pop();
    }

    applyValues({ ...values, events });
  };

  const filledEventsCount = values.events.filter((event) =>
    event.trim()
  ).length;

  return (
    <AppForm onSubmit={onSubmit} formRef={formRef}>
      <FormSection title='Основное'>
        <FieldRow columns='minmax(0, 2fr) minmax(0, 1fr)'>
          <Input
            label='Заголовок'
            name='title'
            value={values.title}
            onChange={(title) => updateField('title', title)}
            errorText={errors.title}
            helperText='Название карточки в таблице.'
            required
            autoFocus
            multiline
            minRows={1}
            maxRows={3}
            maxLength={TITLE_MAX_LENGTH}
            placeholder='Например: Программа наставничества'
            disabled={disabled}
          />

          <FormControl
            fullWidth
            size='small'
            error={Boolean(errors.categoryId)}
            disabled={disabled}
            required
          >
            <InputLabel id='add-card-category-label'>Категория</InputLabel>

            <NonModalSelect<string>
              fullWidth
              labelId='add-card-category-label'
              label='Категория'
              name='categoryId'
              value={values.categoryId}
              onChange={(event) =>
                updateField('categoryId', event.target.value)
              }
              renderValue={(selected) => {
                const category = categories.find(
                  (item) => item.id === selected
                );

                return category ? <TruncatedText value={category.name} /> : '';
              }}
            >
              {categories.map((category) => (
                <MenuItem key={category.id} value={category.id}>
                  {category.name}
                </MenuItem>
              ))}
            </NonModalSelect>

            {errors.categoryId && (
              <FormHelperText>{errors.categoryId}</FormHelperText>
            )}
          </FormControl>
        </FieldRow>

        <FieldRow>
          <Input
            label='Отрасль'
            name='industry'
            value={values.industry}
            onChange={(industry) => updateField('industry', industry)}
            errorText={errors.industry}
            required
            multiline
            minRows={1}
            maxRows={2}
            maxLength={SHORT_TEXT_MAX_LENGTH}
            placeholder='Например: Финансы'
            disabled={disabled}
          />

          <Input
            label='Пилотный поток'
            name='personalFlow'
            value={values.personalFlow}
            onChange={(personalFlow) =>
              updateField('personalFlow', personalFlow)
            }
            errorText={errors.personalFlow}
            helperText='Показатель личного потока.'
            required
            multiline
            minRows={1}
            maxRows={2}
            maxLength={SHORT_TEXT_MAX_LENGTH}
            placeholder='Например: 10 000'
            disabled={disabled}
          />
        </FieldRow>
      </FormSection>

      <FormSection
        title='Показатели'
        description='Заполните все три показателя: название, «Было» и «Стало».'
      >
        <Stack spacing={1.5}>
          {values.metrics.map((metric, index) => (
            <Box
              key={index}
              sx={{
                p: 2,
                border: '1px solid',
                borderColor: 'divider',
                borderRadius: 1.5,
              }}
            >
              <Stack spacing={1.5}>
                <Box
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 1,
                  }}
                >
                  <Typography
                    variant='caption'
                    color='text.secondary'
                    sx={{ fontWeight: 600 }}
                  >
                    Показатель {index + 1}
                  </Typography>

                  {hasMetricContent(metric) && (
                    <Button
                      size='small'
                      variant='text'
                      onClick={() => clearMetric(index)}
                      disabled={disabled}
                    >
                      Очистить
                    </Button>
                  )}
                </Box>

                <Input
                  label='Название показателя'
                  ariaLabel={`Название показателя ${index + 1}`}
                  name={`metric-${index}-title`}
                  value={metric.title}
                  onChange={(title) => updateMetricTitle(index, title)}
                  errorText={errors.metrics?.[index]?.title}
                  multiline
                  minRows={1}
                  maxRows={2}
                  maxLength={METRIC_TITLE_MAX_LENGTH}
                  placeholder='Например: Конверсия'
                  disabled={disabled}
                />

                <Box
                  sx={{
                    display: 'grid',
                    gridTemplateColumns: {
                      xs: '1fr',
                      sm: '1fr 1fr',
                      md: 'minmax(0, 1fr) minmax(0, 1fr) auto',
                    },
                    alignItems: 'start',
                    gap: 1.5,
                  }}
                >
                  <Input
                    label='Было'
                    name={`metric-${index}-before`}
                    value={metric.before}
                    onChange={(before) =>
                      updateMetricValue(index, 'before', before)
                    }
                    errorText={errors.metrics?.[index]?.before}
                    placeholder='0'
                    disabled={disabled}
                  />

                  <Input
                    label='Стало'
                    name={`metric-${index}-after`}
                    value={metric.after}
                    onChange={(after) =>
                      updateMetricValue(index, 'after', after)
                    }
                    errorText={errors.metrics?.[index]?.after}
                    placeholder='0'
                    disabled={disabled}
                  />

                  {parseMetricNumber(metric.before) !== null &&
                    parseMetricNumber(metric.after) !== null && (
                      <Box
                        sx={{
                          display: 'flex',
                          alignItems: 'center',
                          minHeight: 40,
                        }}
                      >
                        <SwitchField
                          label='Положительный результат'
                          checked={metric.enabled}
                          onChange={(enabled) =>
                            updateMetricSwitch(index, enabled)
                          }
                          disabled={disabled}
                        />
                      </Box>
                    )}
                </Box>
              </Stack>
            </Box>
          ))}
        </Stack>
      </FormSection>

      <FormSection
        title='Мероприятия'
        description='Опишите, что сделали или планируете. Новое поле появится автоматически.'
      >
        <Stack spacing={1.5}>
          {values.events.map((event, index) => (
            <Input
              key={index}
              label={`Мероприятие ${index + 1}`}
              ariaLabel={`Мероприятие ${index + 1}`}
              name={`event-${index}`}
              value={event}
              onChange={(value) => updateEvent(index, value)}
              errorText={errors.events?.[index]}
              multiline
              minRows={2}
              maxRows={4}
              maxLength={EVENT_MAX_LENGTH}
              placeholder='Например: провели встречу с командой'
              required={index === 0}
              disabled={disabled}
            />
          ))}

          <Typography
            variant='caption'
            color='text.secondary'
            sx={{ textAlign: 'right' }}
          >
            Заполнено {filledEventsCount} из {MAX_EVENTS}
          </Typography>
        </Stack>
      </FormSection>

      <FormSection title='Обложка'>
        <FileUpload
          value={values.files}
          onChange={(files) => updateField('files', files)}
          allowedTypes={ALL_FILE_TYPES}
          maxSizeMb={3}
          maxFiles={1}
          disabled={disabled}
        />
      </FormSection>
    </AppForm>
  );
}
