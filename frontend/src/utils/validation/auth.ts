const NAME_PATTERN = /^\p{L}[\p{L}\p{M}\s'-]*$/u;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_SPECIAL_CHARS = '@#$%^&()_+|~-\\{}[]:";\'?,./!';

export type ProfileNameValues = {
  lastName: string;
  firstName: string;
  patronymic: string;
};

export type ProfileNameErrors = Partial<
  Record<keyof ProfileNameValues, string>
>;

export function getNameError(
  value: string,
  emptyMessage: string,
  invalidMessage: string
): string | null {
  const name = value.trim();

  if (!name) return emptyMessage;
  if (!NAME_PATTERN.test(name)) return invalidMessage;

  return null;
}

export function getPatronymicError(value: string): string | null {
  const patronymic = value.trim();

  if (patronymic && !NAME_PATTERN.test(patronymic)) {
    return 'Введите корректное отчество';
  }

  return null;
}

export function validateProfileName(
  values: ProfileNameValues
): ProfileNameErrors {
  const errors: ProfileNameErrors = {};

  const lastNameError = getNameError(
    values.lastName,
    'Укажите фамилию',
    'Введите корректную фамилию'
  );

  if (lastNameError) {
    errors.lastName = lastNameError;
  }

  const firstNameError = getNameError(
    values.firstName,
    'Укажите имя',
    'Введите корректное имя'
  );

  if (firstNameError) {
    errors.firstName = firstNameError;
  }

  const patronymicError = getPatronymicError(values.patronymic);

  if (patronymicError) {
    errors.patronymic = patronymicError;
  }

  return errors;
}

export function getEmailError(
  value: string,
  emptyMessage = 'Укажите почту'
): string | null {
  const email = value.trim();

  if (!email) return emptyMessage;
  if (!EMAIL_PATTERN.test(email)) return 'Введите корректный адрес почты';

  return null;
}

export function getPasswordError(value: string): string | null {
  if (!value) return 'Укажите пароль';

  const passwordErrors: string[] = [];

  if (Array.from(value).length < 8) {
    passwordErrors.push('минимум 8 символов');
  }

  if (!/\p{Lu}/u.test(value)) {
    passwordErrors.push('хотя бы одна заглавная буква');
  }

  const hasSpecialChar = Array.from(value).some((char) =>
    PASSWORD_SPECIAL_CHARS.includes(char)
  );

  if (!hasSpecialChar) {
    passwordErrors.push(
      'хотя бы один разрешённый спецсимвол: @#$%^&()_+|~-\\{}[]:";\'?,./!'
    );
  }

  if (passwordErrors.length > 0) {
    return `Пароль: ${passwordErrors.join(', ')}.`;
  }

  return null;
}
