import type { KeyboardEvent } from 'react';

import { useDebouncedInput } from '@/utils/hooks/useDebouncedInput';
import ClearIcon from '@mui/icons-material/Clear';
import SearchOutlined from '@mui/icons-material/SearchOutlined';
import { IconButton, InputAdornment, TextField } from '@mui/material';

import { fieldSx } from './fieldSx';

type SearchInputProps = {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  /** По умолчанию фиксированные 360px. true растягивает поле на весь контейнер. */
  fullWidth?: boolean;
  /** Задержка применения ввода в миллисекундах. */
  debounceMs?: number;
};

const DEFAULT_WIDTH = 360;

export function SearchInput({
  value,
  onChange,
  placeholder = 'Поиск',
  fullWidth = false,
  debounceMs = 400,
}: SearchInputProps) {
  const { inputValue, change, clear, flush } = useDebouncedInput({
    value,
    onChange,
    delay: debounceMs,
  });

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape' && inputValue !== '') {
      event.preventDefault();
      clear();
      return;
    }

    if (event.key === 'Enter') {
      event.preventDefault();
      flush();
    }
  };

  return (
    <TextField
      size='small'
      value={inputValue}
      placeholder={placeholder}
      onChange={(event) => change(event.target.value)}
      onKeyDown={handleKeyDown}
      sx={{
        ...fieldSx,
        width: fullWidth ? '100%' : DEFAULT_WIDTH,
        maxWidth: '100%',
      }}
      slotProps={{
        htmlInput: { 'aria-label': placeholder },
        input: {
          startAdornment: (
            <InputAdornment position='start'>
              <SearchOutlined
                fontSize='small'
                sx={{ color: 'text.secondary' }}
              />
            </InputAdornment>
          ),
          endAdornment:
            inputValue !== '' ? (
              <InputAdornment position='end'>
                <IconButton
                  size='small'
                  edge='end'
                  aria-label='Очистить поиск'
                  onClick={clear}
                >
                  <ClearIcon fontSize='small' />
                </IconButton>
              </InputAdornment>
            ) : undefined,
        },
      }}
    />
  );
}
