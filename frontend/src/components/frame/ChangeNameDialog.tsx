import { useState, type FormEvent } from 'react';

import { Input } from '@/components/Input';
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
} from '@mui/material';

import {
  validateProfileName,
  type ProfileNameErrors,
  type ProfileNameValues,
} from './validation';

type ChangeNameDialogProps = {
  values: ProfileNameValues;
  onApply: (values: ProfileNameValues) => void;
  onClose: () => void;
};

/**
 * Редактор ФИО: меняет значения формы, сохранение подтверждается кнопкой на
 * странице.
 */
export function ChangeNameDialog({
  values,
  onApply,
  onClose,
}: ChangeNameDialogProps) {
  const [formValues, setFormValues] = useState<ProfileNameValues>(values);
  const [submitted, setSubmitted] = useState(false);

  const errors: ProfileNameErrors = submitted
    ? validateProfileName(formValues)
    : {};

  const updateField = (key: keyof ProfileNameValues, value: string) => {
    setFormValues((previous) => ({ ...previous, [key]: value }));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setSubmitted(true);

    if (Object.keys(validateProfileName(formValues)).length > 0) return;

    onApply({
      lastName: formValues.lastName.trim(),
      firstName: formValues.firstName.trim(),
      patronymic: formValues.patronymic.trim(),
    });
    onClose();
  };

  return (
    <Dialog
      open
      onClose={onClose}
      fullWidth
      maxWidth='xs'
      aria-labelledby='change-name-title'
    >
      <Box component='form' onSubmit={handleSubmit}>
        <DialogTitle id='change-name-title'>Изменение ФИО</DialogTitle>

        <DialogContent>
          <Box
            sx={{
              display: 'flex',
              flexDirection: 'column',
              gap: 2,
            }}
          >
            <Input
              label='Фамилия'
              name='lastName'
              value={formValues.lastName}
              onChange={(value) => updateField('lastName', value)}
              autoComplete='family-name'
              errorText={errors.lastName}
              required
            />

            <Input
              label='Имя'
              name='firstName'
              value={formValues.firstName}
              onChange={(value) => updateField('firstName', value)}
              autoComplete='given-name'
              errorText={errors.firstName}
              required
            />

            <Input
              label='Отчество'
              name='patronymic'
              value={formValues.patronymic}
              onChange={(value) => updateField('patronymic', value)}
              autoComplete='additional-name'
              errorText={errors.patronymic}
            />
          </Box>
        </DialogContent>

        <DialogActions>
          <Button onClick={onClose}>Отмена</Button>

          <Button type='submit' variant='contained'>
            Применить
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}
