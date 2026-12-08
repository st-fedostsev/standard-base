import { useState, type FormEvent } from 'react';
import {
  Link as RouterLink,
  useNavigate,
  useSearchParams,
} from 'react-router-dom';

import { AppForm } from '@/components/AppForm';
import { Input } from '@/components/Input';
import { ApiError, api } from '@/utils/api';
import { useAuth } from '@/utils/hooks/useAuth';
import { Alert, Box, Button, Link, Typography } from '@mui/material';

type AcceptInviteFormValues = {
  lastName: string;
  firstName: string;
  patronymic: string;
  password: string;
  confirmPassword: string;
};

type FormErrors = Partial<Record<keyof AcceptInviteFormValues, string>>;

const INITIAL_VALUES: AcceptInviteFormValues = {
  lastName: '',
  firstName: '',
  patronymic: '',
  password: '',
  confirmPassword: '',
};

const PASSWORD_SPECIAL_CHARS = '@#$%^&()_+|~-\\{}[]:";\'?,./!';
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Правила совпадают с регистрацией: окончательную валидацию делает сервер. */
function validate(values: AcceptInviteFormValues): FormErrors {
  const errors: FormErrors = {};
  const namePattern = /^\p{L}[\p{L}\p{M}\s'-]*$/u;

  const lastName = values.lastName.trim();
  const firstName = values.firstName.trim();
  const patronymic = values.patronymic.trim();

  if (!lastName) {
    errors.lastName = 'Укажите фамилию';
  } else if (!namePattern.test(lastName)) {
    errors.lastName = 'Введите корректную фамилию';
  }

  if (!firstName) {
    errors.firstName = 'Укажите имя';
  } else if (!namePattern.test(firstName)) {
    errors.firstName = 'Введите корректное имя';
  }

  if (patronymic && !namePattern.test(patronymic)) {
    errors.patronymic = 'Введите корректное отчество';
  }

  if (!values.password) {
    errors.password = 'Укажите пароль';
  } else {
    const passwordErrors: string[] = [];

    if (Array.from(values.password).length < 8) {
      passwordErrors.push('минимум 8 символов');
    }

    if (!/\p{Lu}/u.test(values.password)) {
      passwordErrors.push('хотя бы одна заглавная буква');
    }

    const hasSpecialChar = Array.from(values.password).some((char) =>
      PASSWORD_SPECIAL_CHARS.includes(char)
    );

    if (!hasSpecialChar) {
      passwordErrors.push(
        'хотя бы один разрешённый спецсимвол: @#$%^&()_+|~-\\{}[]:";\'?,./!'
      );
    }

    if (passwordErrors.length > 0) {
      errors.password = `Пароль: ${passwordErrors.join(', ')}.`;
    }
  }

  if (!values.confirmPassword) {
    errors.confirmPassword = 'Подтвердите пароль';
  } else if (values.password !== values.confirmPassword) {
    errors.confirmPassword = 'Пароли не совпадают';
  }

  return errors;
}

export function AcceptInvitePage() {
  const navigate = useNavigate();
  const { startSession } = useAuth();
  const [searchParams] = useSearchParams();

  const code = (searchParams.get('code') ?? '').trim();
  const hasValidCode = UUID_RE.test(code);

  const [values, setValues] = useState<AcceptInviteFormValues>(INITIAL_VALUES);
  const [submitted, setSubmitted] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const errors: FormErrors = submitted ? validate(values) : {};

  const updateField = (key: keyof AcceptInviteFormValues, value: string) => {
    setValues((previous) => ({ ...previous, [key]: value }));
    setError(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (pending) return;

    setSubmitted(true);

    if (Object.keys(validate(values)).length > 0) {
      return;
    }

    setError(null);
    setPending(true);

    try {
      const patronymic = values.patronymic.trim();

      const response = await api.Auth.acceptInvite({
        code,
        first_name: values.firstName.trim(),
        last_name: values.lastName.trim(),
        password: values.password,
        ...(patronymic ? { patronymic } : {}),
      });

      if (typeof response?.accessToken !== 'string' || !response.accessToken) {
        throw new Error('Сервер не вернул access_token');
      }

      startSession(response.accessToken);
      navigate('/base', { replace: true });
    } catch (caught) {
      if (caught instanceof ApiError && caught.status === 404) {
        setError('Ссылка недействительна или срок её действия истёк.');
      } else {
        setError('Не удалось активировать аккаунт. Попробуйте снова.');
      }
    } finally {
      setPending(false);
    }
  };

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        p: 2,
        bgcolor: 'background.default',
      }}
    >
      <Box
        sx={{
          width: '100%',
          maxWidth: 480,
          p: { xs: 3, sm: 4 },
          borderRadius: 2,
          bgcolor: 'grey.100',
        }}
      >
        <Typography
          component='h1'
          variant='h4'
          sx={{ textAlign: 'center', fontWeight: 600, mb: 3 }}
        >
          Активация аккаунта
        </Typography>

        {!hasValidCode ? (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <Alert severity='error'>
              Ссылка недействительна или срок её действия истёк.
            </Alert>

            <Typography variant='body2' sx={{ textAlign: 'center' }}>
              Запросите новое приглашение у администратора или{' '}
              <Link component={RouterLink} to='/login'>
                войдите
              </Link>
              , если аккаунт уже активирован.
            </Typography>
          </Box>
        ) : (
          <>
            <Typography
              variant='body2'
              sx={{ color: 'text.secondary', textAlign: 'center', mb: 1 }}
            >
              Заполните данные и задайте пароль для входа.
            </Typography>

            <Typography
              variant='caption'
              component='p'
              sx={{
                color: 'text.secondary',
                textAlign: 'center',
                mb: 2,
              }}
            >
              Ссылка имеет ограниченный срок действия. Если она перестала
              работать, запросите новое приглашение у администратора.
            </Typography>

            <AppForm onSubmit={handleSubmit}>
              <Input
                label='Фамилия'
                name='lastName'
                value={values.lastName}
                onChange={(value) => updateField('lastName', value)}
                autoComplete='family-name'
                errorText={errors.lastName}
                required
                disabled={pending}
                autoFocus
              />

              <Input
                label='Имя'
                name='firstName'
                value={values.firstName}
                onChange={(value) => updateField('firstName', value)}
                autoComplete='given-name'
                errorText={errors.firstName}
                required
                disabled={pending}
              />

              <Input
                label='Отчество'
                name='patronymic'
                value={values.patronymic}
                onChange={(value) => updateField('patronymic', value)}
                autoComplete='additional-name'
                errorText={errors.patronymic}
                disabled={pending}
              />

              <Input
                label='Пароль'
                name='password'
                type='password'
                value={values.password}
                onChange={(value) => updateField('password', value)}
                autoComplete='new-password'
                errorText={errors.password}
                required
                disabled={pending}
              />

              <Input
                label='Подтверждение пароля'
                name='confirmPassword'
                type='password'
                value={values.confirmPassword}
                onChange={(value) => updateField('confirmPassword', value)}
                autoComplete='new-password'
                errorText={errors.confirmPassword}
                required
                disabled={pending}
              />

              {error && <Alert severity='error'>{error}</Alert>}

              <Button
                type='submit'
                variant='contained'
                disabled={pending}
                sx={{ mt: 1 }}
              >
                {pending ? 'Активация...' : 'Активировать аккаунт'}
              </Button>
            </AppForm>

            <Typography variant='body2' sx={{ textAlign: 'center', mt: 2 }}>
              Уже есть аккаунт?{' '}
              <Link component={RouterLink} to='/login'>
                Войти
              </Link>
            </Typography>
          </>
        )}
      </Box>
    </Box>
  );
}
