import { Fragment, type ElementType } from 'react';
import { Link as RouterLink } from 'react-router-dom';

import type {
  DocsBlock,
  DocsCalloutTone,
} from '@/pages/DocsPage/utils/docsContent';
import ArrowForwardRounded from '@mui/icons-material/ArrowForwardRounded';
import ExpandMoreRounded from '@mui/icons-material/ExpandMoreRounded';
import InfoOutlined from '@mui/icons-material/InfoOutlined';
import LightbulbOutlined from '@mui/icons-material/LightbulbOutlined';
import WarningAmberRounded from '@mui/icons-material/WarningAmberRounded';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';

type CalloutStyle = {
  bgcolor: string;
  borderColor: string;
  color: string;
  icon: ElementType;
};

const CALLOUT_STYLES: Record<DocsCalloutTone, CalloutStyle> = {
  info: {
    bgcolor: 'rgba(25, 118, 210, 0.06)',
    borderColor: 'primary.main',
    color: 'primary.main',
    icon: InfoOutlined,
  },
  tip: {
    bgcolor: 'rgba(46, 125, 50, 0.07)',
    borderColor: 'success.main',
    color: 'success.main',
    icon: LightbulbOutlined,
  },
  warning: {
    bgcolor: 'rgba(237, 108, 2, 0.08)',
    borderColor: 'warning.main',
    color: 'warning.main',
    icon: WarningAmberRounded,
  },
};

type DocsBlockRendererProps = {
  block: DocsBlock;
};

/** Рендерит один блок содержимого раздела документации. */
export function DocsBlockRenderer({ block }: DocsBlockRendererProps) {
  switch (block.type) {
    case 'paragraph':
      return (
        <Typography
          variant='body2'
          sx={{ color: 'text.primary', lineHeight: 1.65 }}
        >
          {block.text}
        </Typography>
      );

    case 'steps':
      return (
        <Box
          component='ol'
          sx={{
            display: 'flex',
            flexDirection: 'column',
            gap: 1.75,
            m: 0,
            p: 0,
            listStyle: 'none',
          }}
        >
          {block.items.map((item, index) => (
            <Box
              component='li'
              key={`${item.title ?? 'step'}-${index}`}
              sx={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 1.5,
                minWidth: 0,
              }}
            >
              <Box
                aria-hidden='true'
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  width: 28,
                  height: 28,
                  borderRadius: '50%',
                  bgcolor: 'action.selected',
                  color: 'primary.main',
                  fontSize: 13,
                  fontWeight: 600,
                }}
              >
                {index + 1}
              </Box>

              <Box sx={{ minWidth: 0, pt: 0.125 }}>
                {item.title && (
                  <Typography
                    variant='subtitle2'
                    sx={{ mb: 0.25, fontWeight: 600 }}
                  >
                    {item.title}
                  </Typography>
                )}

                <Typography
                  variant='body2'
                  sx={{ color: 'text.secondary', lineHeight: 1.6 }}
                >
                  {item.text}
                </Typography>
              </Box>
            </Box>
          ))}
        </Box>
      );

    case 'list':
      return (
        <Box
          component='ul'
          sx={{
            display: 'flex',
            flexDirection: 'column',
            gap: 0.75,
            m: 0,
            pl: 2.5,
          }}
        >
          {block.items.map((item) => (
            <Box component='li' key={item}>
              <Typography
                variant='body2'
                sx={{ color: 'text.primary', lineHeight: 1.6 }}
              >
                {item}
              </Typography>
            </Box>
          ))}
        </Box>
      );

    case 'table':
      return (
        <TableContainer
          sx={{
            border: '1px solid',
            borderColor: 'divider',
            borderRadius: 1.5,
            overflowX: 'auto',
          }}
        >
          <Table size='small' aria-label='Таблица из документации'>
            <TableHead>
              <TableRow>
                {block.headers.map((header) => (
                  <TableCell key={header} sx={{ whiteSpace: 'nowrap' }}>
                    {header}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>

            <TableBody>
              {block.rows.map((row, rowIndex) => (
                <TableRow
                  key={rowIndex}
                  sx={{ '&:last-child td': { borderBottom: 0 } }}
                >
                  {row.map((cell, cellIndex) => (
                    <TableCell
                      key={cellIndex}
                      sx={{
                        minWidth: cellIndex === 0 ? 140 : 160,
                        verticalAlign: 'top',
                        lineHeight: 1.5,
                      }}
                    >
                      {cell}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      );

    case 'callout': {
      const style = CALLOUT_STYLES[block.tone];
      const Icon = style.icon;

      return (
        <Box
          sx={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: 1.5,
            p: 1.75,
            borderRadius: 1.5,
            borderLeft: '4px solid',
            borderColor: style.borderColor,
            bgcolor: style.bgcolor,
          }}
        >
          <Icon
            aria-hidden='true'
            sx={{ flexShrink: 0, mt: 0.125, color: style.color }}
          />

          <Box sx={{ minWidth: 0 }}>
            {block.title && (
              <Typography
                variant='subtitle2'
                sx={{ mb: 0.25, fontWeight: 600, color: 'text.primary' }}
              >
                {block.title}
              </Typography>
            )}

            <Typography
              variant='body2'
              sx={{ color: 'text.secondary', lineHeight: 1.6 }}
            >
              {block.text}
            </Typography>
          </Box>
        </Box>
      );
    }

    case 'faq':
      return (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
          {block.items.map((item) => (
            <Accordion
              key={item.question}
              disableGutters
              elevation={0}
              sx={{
                border: '1px solid',
                borderColor: 'divider',
                borderRadius: '8px !important',
                bgcolor: 'background.paper',
                '&:before': { display: 'none' },
              }}
            >
              <AccordionSummary
                expandIcon={<ExpandMoreRounded />}
                sx={{
                  px: 2,
                  minHeight: 48,
                  '& .MuiAccordionSummary-content': { my: 1.25 },
                }}
              >
                <Typography variant='subtitle2' sx={{ fontWeight: 600 }}>
                  {item.question}
                </Typography>
              </AccordionSummary>

              <AccordionDetails sx={{ px: 2, pt: 0, pb: 1.75 }}>
                <Typography
                  variant='body2'
                  sx={{ color: 'text.secondary', lineHeight: 1.6 }}
                >
                  {item.answer}
                </Typography>
              </AccordionDetails>
            </Accordion>
          ))}
        </Box>
      );

    case 'glossary':
      return (
        <Box
          component='dl'
          sx={{
            display: 'grid',
            gridTemplateColumns: {
              xs: 'minmax(0, 1fr)',
              sm: '220px minmax(0, 1fr)',
            },
            columnGap: 2.5,
            rowGap: 1.25,
            m: 0,
          }}
        >
          {block.items.map((item) => (
            <Fragment key={item.term}>
              <Typography
                component='dt'
                variant='subtitle2'
                sx={{ fontWeight: 600 }}
              >
                {item.term}
              </Typography>

              <Typography
                component='dd'
                variant='body2'
                sx={{ m: 0, color: 'text.secondary', lineHeight: 1.6 }}
              >
                {item.definition}
              </Typography>
            </Fragment>
          ))}
        </Box>
      );

    case 'links':
      return (
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, pt: 0.5 }}>
          {block.items.map((item) => (
            <Button
              key={item.to + item.label}
              component={RouterLink}
              to={item.to}
              variant='outlined'
              size='small'
              endIcon={<ArrowForwardRounded fontSize='small' />}
            >
              {item.label}
            </Button>
          ))}
        </Box>
      );
  }
}
