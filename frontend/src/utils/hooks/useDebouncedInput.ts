import { useEffect, useRef, useState } from 'react';

type UseDebouncedInputOptions = {
  /** Значение из внешнего источника, например из URL. */
  value: string;
  onChange: (value: string) => void;
  /** Задержка перед применением в миллисекундах. */
  delay?: number;
};

type UseDebouncedInputResult = {
  /** Значение для поля ввода: меняется сразу, без задержки. */
  inputValue: string;
  change: (value: string) => void;
  clear: () => void;
  flush: () => void;
};

/**
 * Контролируемое поле с задержкой применения значения.
 *
 * Ввод остаётся мгновенным, а onChange вызывается только после паузы. Внешнее
 * изменение value (reload, ссылка, сброс) обновляет поле и отменяет отложенный
 * вызов.
 */
export function useDebouncedInput({
  value,
  onChange,
  delay = 400,
}: UseDebouncedInputOptions): UseDebouncedInputResult {
  const [inputValue, setInputValue] = useState(value);
  const inputValueRef = useRef(value);
  const onChangeRef = useRef(onChange);
  const emittedValueRef = useRef(value);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  const cancelTimer = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const emit = (next: string) => {
    cancelTimer();
    emittedValueRef.current = next;
    onChangeRef.current(next);
  };

  const change = (next: string) => {
    inputValueRef.current = next;
    setInputValue(next);
    cancelTimer();

    if (next === value) {
      return;
    }

    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      emit(next);
    }, delay);
  };

  const flush = () => {
    const next = inputValueRef.current;

    if (next === value) {
      cancelTimer();
      return;
    }

    emit(next);
  };

  const clear = () => {
    const hadCommittedValue = value !== '';

    cancelTimer();
    inputValueRef.current = '';
    setInputValue('');

    if (hadCommittedValue) {
      emittedValueRef.current = '';
      onChangeRef.current('');
    }
  };

  useEffect(() => {
    // Это изменение пришло от собственного debounce-вызова.
    if (value === emittedValueRef.current) {
      return;
    }

    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    emittedValueRef.current = value;
    inputValueRef.current = value;
    setInputValue(value);
  }, [value]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, []);

  return { inputValue, change, clear, flush };
}
