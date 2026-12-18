import { useId, useState } from 'react';

import { ValidationContainer } from '@/components/containers/ValidationContainer';
import VisibilityOffOutlined from '@mui/icons-material/VisibilityOffOutlined';
import VisibilityOutlined from '@mui/icons-material/VisibilityOutlined';
import {
  Box,
  IconButton,
  InputAdornment,
  TextField,
  Typography,
  type SxProps,
  type Theme,
} from '@mui/material';

export type InputProps = {
  /** Подпись поля. Не задана: поле без видимой подписи, нужен ariaLabel. */
  label?: string;
  /** Доступное имя для поля без видимой подписи. */
  ariaLabel?: string;
  value: string;
  onChange: (value: string) => void;
  name?: string;
  type?: 'text' | 'email' | 'password';
  autoComplete?: string;
  required?: boolean;
  disabled?: boolean;
  errorText?: string;
  helperText?: string;
  placeholder?: string;
  multiline?: boolean;
  minRows?: number;
  maxRows?: number;
  /** Мягкий лимит символов. Ввод и вставка обрезаются, под полем виден счётчик. */
  maxLength?: number;
  autoFocus?: boolean;
  /** Только для чтения: значение нельзя изменить, но поле остаётся активным. */
  readOnly?: boolean;
  /** Положение подписи: внутри рамки или отдельной строкой над полем. */
  labelPlacement?: 'floating' | 'above';
  size?: 'small' | 'medium';
  sx?: SxProps<Theme>;
};

export function Input({
  label,
  ariaLabel,
  value,
  onChange,
  name,
  type = 'text',
  autoComplete,
  required = false,
  disabled = false,
  errorText,
  helperText,
  placeholder,
  multiline = false,
  minRows,
  maxRows,
  maxLength,
  autoFocus = false,
  readOnly = false,
  labelPlacement = 'floating',
  size = 'small',
  sx,
}: InputProps) {
  const id = useId();
  const errorId = `${id}-error`;
  const helperId = `${id}-helper`;
  const [showPassword, setShowPassword] = useState(false);
  const [isFocused, setIsFocused] = useState(false);

  const isPassword = type === 'password';
  const inputType = isPassword && showPassword ? 'text' : type;
  const isLabelAbove = labelPlacement === 'above' && Boolean(label);
  const isAtLimit = maxLength !== undefined && value.length >= maxLength;
  const showCounter =
    maxLength !== undefined && (isFocused || value.length > 0);
  const counter = showCounter ? `${value.length}/${maxLength}` : undefined;
  const describedBy = errorText ? errorId : helperText ? helperId : undefined;

  const endAdornment =
    counter || isPassword ? (
      <InputAdornment position='end'>
        {counter && (
          <Typography
            component='span'
            variant='caption'
            sx={{
              color: isAtLimit ? 'warning.main' : 'text.secondary',
              fontVariantNumeric: 'tabular-nums',
              whiteSpace: 'nowrap',
              userSelect: 'none',
              mr: isPassword ? 0.5 : 0,
            }}
          >
            {counter}
          </Typography>
        )}

        {isPassword && (
          <IconButton
            aria-label={showPassword ? 'Скрыть пароль' : 'Показать пароль'}
            edge='end'
            disabled={disabled}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => setShowPassword((previous) => !previous)}
          >
            {showPassword ? <VisibilityOffOutlined /> : <VisibilityOutlined />}
          </IconButton>
        )}
      </InputAdornment>
    ) : undefined;

  return (
    <ValidationContainer
      errorText={errorText}
      errorId={errorId}
      helperText={helperText}
      helperId={helperId}
    >
      {isLabelAbove && (
        <Typography
          component='label'
          htmlFor={id}
          sx={{
            display: 'block',
            mb: 0.75,
            color: 'text.secondary',
            fontSize: '0.875rem',
            fontWeight: 500,
            lineHeight: '20px',
          }}
        >
          {label}
          {required && (
            <Box component='span' sx={{ color: 'error.main' }} aria-hidden>
              {' '}
              *
            </Box>
          )}
        </Typography>
      )}

      <TextField
        id={id}
        fullWidth
        size={size}
        label={isLabelAbove ? undefined : label}
        sx={sx}
        name={name}
        type={inputType}
        value={value}
        placeholder={placeholder}
        autoComplete={autoComplete}
        required={required}
        disabled={disabled}
        error={Boolean(errorText)}
        multiline={multiline}
        minRows={multiline ? minRows : undefined}
        maxRows={multiline ? maxRows : undefined}
        autoFocus={autoFocus}
        onChange={(event) => onChange(event.target.value)}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        slotProps={{
          htmlInput: {
            'aria-describedby': describedBy,
            'aria-label': ariaLabel,
            maxLength,
            readOnly,
          },
          input: {
            endAdornment,
          },
        }}
      />
    </ValidationContainer>
  );
}
