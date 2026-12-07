/** Смена ФИО. Backend принимает все три ключа, даже если значение не меняется. */
export type ChangeNameRequest = {
  first_name: string;
  last_name: string;
  patronymic: string | null;
};

export type ChangeEmailRequest = {
  new_email: string;
};

export type ChangePasswordRequest = {
  current_password: string;
  new_password: string;
};

/** Backend возвращает идентификатор OTP-кода для подтверждения изменения. */
export type ProfileCodeResponse = {
  codeId: string;
};

/** Ответы профиля с человекочитаемым сообщением. */
export type ProfileMessageResponse = {
  msg: string;
};
