import { useEffect, useRef, useState } from 'react';

import { formatNumber } from '@/pages/HomePage/utils/analyticsFormat';
import { NUMERIC_FONT_FAMILY } from '@/pages/HomePage/utils/typography';
import { Box, ButtonBase, Tooltip, Typography } from '@mui/material';

type BarListItem = {
  key: string;
  label: string;
  value: number;
};

type BarListProps = {
  items: BarListItem[];
  onSelect?: (key: string) => void;
  emptyText?: string;
};

/** Подпись с многоточием; подсказка появляется, только если текст не поместился. */
function TruncatedLabel({ text }: { text: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [truncated, setTruncated] = useState(false);

  useEffect(() => {
    const element = ref.current;

    if (!element) {
      return;
    }

    const check = () => {
      setTruncated(element.scrollWidth > element.clientWidth + 1);
    };

    check();
    const observer = new ResizeObserver(check);
    observer.observe(element);

    return () => observer.disconnect();
  }, [text]);

  const label = (
    <Box
      component='span'
      ref={ref}
      sx={{
        display: 'block',
        minWidth: 0,
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
        typography: 'body2',
      }}
    >
      {text}
    </Box>
  );

  if (!truncated) {
    return label;
  }

  return (
    <Tooltip title={text} arrow>
      {label}
    </Tooltip>
  );
}

/** Горизонтальные столбцы: категории, отрасли и другие распределения. */
export function BarList({
  items,
  onSelect,
  emptyText = 'Пока нет данных за выбранный период.',
}: BarListProps) {
  if (items.length === 0) {
    return (
      <Typography variant='body2' sx={{ color: 'text.secondary' }}>
        {emptyText}
      </Typography>
    );
  }

  const maxValue = Math.max(...items.map((item) => item.value), 1);

  const renderRow = (item: BarListItem) => {
    const width = Math.max((item.value / maxValue) * 100, 4);

    return (
      <>
        <Box
          sx={{
            display: 'flex',
            alignItems: 'baseline',
            justifyContent: 'space-between',
            gap: 1,
            minWidth: 0,
          }}
        >
          <TruncatedLabel text={item.label} />

          <Typography
            variant='body2'
            sx={{
              flexShrink: 0,
              fontFamily: NUMERIC_FONT_FAMILY,
              fontVariantNumeric: 'tabular-nums',
              fontWeight: 500,
            }}
          >
            {formatNumber(item.value)}
          </Typography>
        </Box>

        <Box
          aria-hidden='true'
          sx={{
            mt: 0.75,
            height: 6,
            borderRadius: 3,
            bgcolor: 'action.hover',
            overflow: 'hidden',
          }}
        >
          <Box
            sx={{
              width: `${width}%`,
              height: '100%',
              borderRadius: 3,
              bgcolor: 'primary.main',
            }}
          />
        </Box>
      </>
    );
  };

  return (
    <Box
      component='ol'
      sx={{
        listStyle: 'none',
        m: 0,
        p: 0,
        display: 'flex',
        flexDirection: 'column',
        gap: 1.25,
        minWidth: 0,
      }}
    >
      {items.map((item) => (
        <Box
          component='li'
          key={item.key}
          sx={{ listStyle: 'none', minWidth: 0 }}
        >
          {onSelect ? (
            <ButtonBase
              type='button'
              onClick={() => onSelect(item.key)}
              sx={{
                display: 'block',
                width: '100%',
                textAlign: 'left',
                p: 0.75,
                m: -0.75,
                borderRadius: 1,
                '&:hover': { bgcolor: 'action.hover' },
              }}
            >
              {renderRow(item)}
            </ButtonBase>
          ) : (
            <Box sx={{ p: 0.75, m: -0.75 }}>{renderRow(item)}</Box>
          )}
        </Box>
      ))}
    </Box>
  );
}
