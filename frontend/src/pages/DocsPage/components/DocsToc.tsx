import { useState } from 'react';

import type { DocsSection } from '@/pages/DocsPage/utils/docsContent';
import ExpandMoreRounded from '@mui/icons-material/ExpandMoreRounded';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  Typography,
} from '@mui/material';

type DocsTocProps = {
  sections: DocsSection[];
  activeId: string;
  onNavigate: (id: string) => void;
  variant: 'sidebar' | 'mobile';
};

type TocListProps = {
  sections: DocsSection[];
  activeId: string;
  onNavigate: (id: string) => void;
};

const CARD_SX = {
  borderRadius: 2,
  border: '1px solid',
  borderColor: 'divider',
  bgcolor: 'background.paper',
  boxShadow: '0 12px 36px rgba(25, 118, 210, 0.06)',
} as const;

function TocList({ sections, activeId, onNavigate }: TocListProps) {
  return (
    <Box
      component='ol'
      sx={{
        display: 'flex',
        flexDirection: 'column',
        gap: 0.25,
        m: 0,
        p: 0,
        listStyle: 'none',
      }}
    >
      {sections.map((section) => {
        const isActive = section.id === activeId;

        return (
          <Box component='li' key={section.id}>
            <Box
              component='a'
              href={`#${section.id}`}
              aria-current={isActive ? 'location' : undefined}
              onClick={(event) => {
                event.preventDefault();
                onNavigate(section.id);
              }}
              sx={{
                display: 'block',
                py: 0.75,
                px: 1.25,
                borderRadius: 1,
                borderLeft: '3px solid',
                borderColor: isActive ? 'primary.main' : 'transparent',
                bgcolor: isActive ? 'action.selected' : 'transparent',
                color: isActive ? 'primary.main' : 'text.primary',
                fontSize: 14,
                fontWeight: isActive ? 600 : 400,
                lineHeight: 1.4,
                textDecoration: 'none',
                transition: 'background-color 0.15s ease, color 0.15s ease',
                '&:hover': {
                  bgcolor: 'action.hover',
                },
                '&:focus-visible': {
                  outline: '2px solid',
                  outlineColor: 'primary.main',
                  outlineOffset: 1,
                },
              }}
            >
              {section.title}
            </Box>
          </Box>
        );
      })}
    </Box>
  );
}

/**
 * Содержание документации: липкая колонка на десктопе или аккордеон на
 * мобильном.
 */
export function DocsToc({
  sections,
  activeId,
  onNavigate,
  variant,
}: DocsTocProps) {
  const [expanded, setExpanded] = useState(false);

  if (variant === 'mobile') {
    return (
      <Box component='nav' aria-label='Содержание документации'>
        <Accordion
          expanded={expanded}
          onChange={(_, isExpanded) => setExpanded(isExpanded)}
          disableGutters
          elevation={0}
          sx={{
            ...CARD_SX,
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
              Содержание
            </Typography>
          </AccordionSummary>

          <AccordionDetails sx={{ px: 1.5, pt: 0, pb: 1.5 }}>
            <TocList
              sections={sections}
              activeId={activeId}
              onNavigate={(id) => {
                setExpanded(false);
                onNavigate(id);
              }}
            />
          </AccordionDetails>
        </Accordion>
      </Box>
    );
  }

  return (
    <Box
      component='nav'
      aria-label='Содержание документации'
      sx={{
        ...CARD_SX,
        maxHeight: 'calc(100vh - 48px)',
        overflowY: 'auto',
        p: 1.5,
      }}
    >
      <Typography
        variant='subtitle2'
        sx={{ px: 1.25, pt: 0.5, pb: 1, fontWeight: 600 }}
      >
        Содержание
      </Typography>

      <TocList
        sections={sections}
        activeId={activeId}
        onNavigate={onNavigate}
      />
    </Box>
  );
}
