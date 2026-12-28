import { useEffect, useMemo, useState } from 'react';

import { PageLayout } from '@/App/PageLayout';
import { EmptyState } from '@/components/EmptyState';
import { SearchInput } from '@/components/SearchInput';
import { useCurrentRole } from '@/utils/hooks/useCurrentRole';
import { hasAccess } from '@/utils/types/roles';
import { DocsQuickStart } from '@/pages/DocsPage/components/DocsQuickStart';
import { DocsSectionCard } from '@/pages/DocsPage/components/DocsSectionCard';
import { DocsToc } from '@/pages/DocsPage/components/DocsToc';
import {
  DOCS_QUICK_LINKS,
  DOCS_SECTIONS,
  getSectionSearchText,
} from '@/pages/DocsPage/utils/docsContent';
import SearchOffOutlined from '@mui/icons-material/SearchOffOutlined';
import { Box, Button, Typography } from '@mui/material';

const ACTIVE_SECTION_OFFSET = 140;

/** Страница «Документация»: инструкции по работе с сервисом. */
export function DocsPage() {
  const role = useCurrentRole();
  const [query, setQuery] = useState('');
  const [activeId, setActiveId] = useState(DOCS_SECTIONS[0]?.id ?? '');

  const normalizedQuery = query.trim().toLowerCase();

  const visibleSections = useMemo(
    () => DOCS_SECTIONS.filter((section) => hasAccess(role, section.roles)),
    [role]
  );

  const visibleQuickLinks = useMemo(() => {
    const visibleIds = new Set(visibleSections.map((section) => section.id));

    return DOCS_QUICK_LINKS.filter((link) => visibleIds.has(link.targetId));
  }, [visibleSections]);

  const filteredSections = useMemo(() => {
    const terms = normalizedQuery.split(/\s+/).filter(Boolean);

    if (terms.length === 0) {
      return visibleSections;
    }

    return visibleSections.filter((section) => {
      const searchText = getSectionSearchText(section);

      return terms.every((term) => searchText.includes(term));
    });
  }, [normalizedQuery, visibleSections]);

  useEffect(() => {
    const ids = filteredSections.map((section) => section.id);

    if (ids.length === 0) {
      return;
    }

    let frame = 0;

    const updateActive = () => {
      frame = 0;
      let current = ids[0];

      for (const id of ids) {
        const element = document.getElementById(id);

        if (!element) {
          continue;
        }

        if (element.getBoundingClientRect().top <= ACTIVE_SECTION_OFFSET) {
          current = id;
        } else {
          break;
        }
      }

      setActiveId((previous) => (previous === current ? previous : current));
    };

    const scheduleUpdate = () => {
      if (frame === 0) {
        frame = window.requestAnimationFrame(updateActive);
      }
    };

    updateActive();
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate);

    return () => {
      if (frame !== 0) {
        window.cancelAnimationFrame(frame);
      }

      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
    };
  }, [filteredSections]);

  const scrollToSection = (id: string) => {
    const scroll = () => {
      const element = document.getElementById(id);

      if (!element) {
        return;
      }

      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
      window.history.replaceState(null, '', `#${id}`);
      setActiveId(id);
    };

    if (normalizedQuery !== '') {
      setQuery('');
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(scroll);
      });
      return;
    }

    scroll();
  };

  return (
    <PageLayout
      title='Документация'
      subtitle='Как пользоваться сервисом «База стандартов и лучших практик»'
      actions={
        <SearchInput
          value={query}
          onChange={setQuery}
          placeholder='Поиск по документации'
          debounceMs={150}
        />
      }
    >
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          gap: 3,
          minWidth: 0,
        }}
      >
        {normalizedQuery === '' && (
          <DocsQuickStart
            links={visibleQuickLinks}
            onNavigate={scrollToSection}
          />
        )}

        {filteredSections.length === 0 ? (
          <EmptyState
            icon={SearchOffOutlined}
            title='Ничего не найдено'
            description={`По запросу «${query.trim()}» разделов нет. Попробуйте изменить формулировку или сбросить поиск.`}
            action={
              <Button variant='contained' onClick={() => setQuery('')}>
                Сбросить поиск
              </Button>
            }
          />
        ) : (
          <>
            {normalizedQuery !== '' && (
              <Typography variant='body2' sx={{ color: 'text.secondary' }}>
                Найдено разделов: {filteredSections.length}
              </Typography>
            )}

            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: {
                  xs: 'minmax(0, 1fr)',
                  lg: '240px minmax(0, 1fr)',
                },
                gap: { xs: 2.5, lg: 3 },
                alignItems: 'start',
                minWidth: 0,
              }}
            >
              <Box sx={{ display: { xs: 'block', lg: 'none' }, minWidth: 0 }}>
                <DocsToc
                  sections={filteredSections}
                  activeId={activeId}
                  onNavigate={scrollToSection}
                  variant='mobile'
                />
              </Box>

              <Box
                sx={{
                  display: { xs: 'none', lg: 'block' },
                  position: 'sticky',
                  top: 24,
                  alignSelf: 'start',
                  minWidth: 0,
                }}
              >
                <DocsToc
                  sections={filteredSections}
                  activeId={activeId}
                  onNavigate={scrollToSection}
                  variant='sidebar'
                />
              </Box>

              <Box
                sx={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 2.5,
                  minWidth: 0,
                }}
              >
                {filteredSections.map((section) => (
                  <DocsSectionCard key={section.id} section={section} />
                ))}
              </Box>
            </Box>
          </>
        )}
      </Box>
    </PageLayout>
  );
}
