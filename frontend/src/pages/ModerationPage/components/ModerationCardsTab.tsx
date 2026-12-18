import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

import { CardTile } from '@/components/CardTile';
import { DataTable } from '@/components/DataTable';
import {
  createEmptySelection,
  isRowSelected,
  type TableSelection,
} from '@/components/DataTable/selection';
import { EmptyState } from '@/components/EmptyState';
import { FilterBar } from '@/components/FilterBar';
import { MassActionsPanel } from '@/components/MassActionsPanel';
import { CardPreviewModal } from '@/components/Modals/CardPreviewModal';
import { useToast } from '@/components/Toast';
import { api } from '@/utils/api';
import type { CardRow, CardStatus } from '@/utils/types/cards';
import type { ModerationAction } from '@/utils/types/moderation';
import CancelOutlined from '@mui/icons-material/CancelOutlined';
import CheckCircleOutlined from '@mui/icons-material/CheckCircleOutlined';
import SearchOffOutlined from '@mui/icons-material/SearchOffOutlined';
import VisibilityOutlined from '@mui/icons-material/VisibilityOutlined';
import { Button, Stack, Typography } from '@mui/material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { MODERATION_CARD_COLUMNS } from '../utils/moderationCardColumns';
import {
  DEFAULT_MODERATION_CARD_FILTERS,
  applyModerationCardFilters,
  createModerationCardFilterDefs,
  createModerationCardsRequest,
  parseModerationCardFilters,
  type ModerationCardFilters,
} from '../utils/moderationCardFilters';

export function ModerationCardsTab() {
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = useMemo(
    () => parseModerationCardFilters(searchParams),
    [searchParams]
  );
  const [selection, setSelection] =
    useState<TableSelection>(createEmptySelection);
  const [previewCard, setPreviewCard] = useState<CardRow | null>(null);

  const cardsQuery = useQuery({
    queryKey: [
      'moderation-cards',
      filters.created.from,
      filters.created.to,
      filters.search.trim(),
    ],
    queryFn: ({ signal }) =>
      api.Cards.getList(createModerationCardsRequest(filters), signal),
  });

  const fetchedCards = useMemo(
    () => cardsQuery.data?.result ?? [],
    [cardsQuery.data]
  );

  const filterDefs = useMemo(
    () => createModerationCardFilterDefs(fetchedCards),
    [fetchedCards]
  );

  const cards = useMemo(
    () =>
      fetchedCards.filter((card) => {
        if (
          filters.visibility.length > 0 &&
          !filters.visibility.includes(card.visibility)
        ) {
          return false;
        }

        if (
          filters.authorIds.length > 0 &&
          !filters.authorIds.includes(card.author.id)
        ) {
          return false;
        }

        return true;
      }),
    [fetchedCards, filters.authorIds, filters.visibility]
  );

  const changeFilters = (next: ModerationCardFilters) => {
    setSearchParams((prev) => applyModerationCardFilters(prev, next), {
      replace: true,
    });
    setSelection(createEmptySelection());
  };

  const moderateMutation = useMutation({
    mutationFn: async ({
      ids,
      action,
    }: {
      ids: string[];
      action: ModerationAction;
    }) => {
      const status: CardStatus =
        action === 'approve' ? 'published' : 'returned';

      await Promise.all(
        ids.map((id) =>
          api.Admin.updateCard({
            id,
            title: null,
            category_id: null,
            status,
          })
        )
      );
    },
    onSuccess: async (_result, { ids, action }) => {
      const titles = cards
        .filter((card) => ids.includes(card.id))
        .map((card) => card.title);
      const isSingle = titles.length === 1;
      const message =
        action === 'approve'
          ? isSingle
            ? `Карточка «${titles[0]}» опубликована`
            : `Опубликовано карточек: ${titles.length}`
          : isSingle
            ? `Карточка «${titles[0]}» возвращена на доработку`
            : `Возвращено карточек: ${titles.length}`;

      setSelection(createEmptySelection());
      await queryClient.invalidateQueries({ queryKey: ['moderation-cards'] });
      await queryClient.invalidateQueries({ queryKey: ['cards'] });
      showToast({
        message,
        use: action === 'approve' ? 'success' : 'warning',
      });
    },
    onError: () => {
      showToast({
        message: 'Не удалось изменить статус карточки',
        use: 'error',
      });
    },
  });

  const moderate = (ids: string[], action: ModerationAction) => {
    if (ids.length === 0 || moderateMutation.isPending) {
      return;
    }

    moderateMutation.mutate({ ids, action });
  };

  const handleExport = async (card: CardRow) => {
    try {
      await api.Cards.downloadExport(card);
      showToast({ message: 'Экспорт карточки начат', use: 'success' });
    } catch {
      showToast({
        message: 'Не удалось экспортировать карточку',
        use: 'error',
      });
    }
  };

  const selectedIds = useMemo(
    () =>
      cards
        .filter((card) => isRowSelected(selection, card.id))
        .map((card) => card.id),
    [cards, selection]
  );

  const hasFilters =
    filters.created.from !== '' ||
    filters.created.to !== '' ||
    filters.search.trim() !== '' ||
    filters.authorIds.length > 0 ||
    filters.visibility.length > 0;

  const countLabel = hasFilters
    ? `Найдено: ${cards.length}`
    : `На согласовании: ${cards.length}`;

  return (
    <Stack spacing={2}>
      <FilterBar
        defs={filterDefs}
        value={filters}
        defaults={DEFAULT_MODERATION_CARD_FILTERS}
        onChange={changeFilters}
      />

      <DataTable<CardRow>
        toolbarStart={
          cardsQuery.isError ? (
            <Button size='small' onClick={() => void cardsQuery.refetch()}>
              Повторить
            </Button>
          ) : (
            <Typography
              variant='subtitle1'
              sx={{ fontWeight: 600, fontSize: 18 }}
            >
              {countLabel}
            </Typography>
          )
        }
        columns={MODERATION_CARD_COLUMNS}
        rows={cards}
        getRowId={(card) => card.id}
        totalMatchingCount={cards.length}
        cardMinWidth={380}
        renderCard={(card, context) => (
          <CardTile card={card} context={context} statusLabel='На модерации' />
        )}
        selection={selection}
        onSelectionChange={setSelection}
        isLoading={cardsQuery.isPending}
        errorText={
          cardsQuery.isError ? 'Не удалось загрузить карточки' : undefined
        }
        massActionsPanel={({ count, selectAll, clear }) => (
          <MassActionsPanel
            count={count}
            onClear={clear}
            onSelectAll={selectAll}
            actions={[
              {
                id: 'approve-cards',
                label: 'Принять',
                icon: CheckCircleOutlined,
                disabled: moderateMutation.isPending,
                onClick: () => moderate(selectedIds, 'approve'),
              },
              {
                id: 'reject-cards',
                label: 'Отклонить',
                icon: CancelOutlined,
                danger: true,
                disabled: moderateMutation.isPending,
                onClick: () => moderate(selectedIds, 'reject'),
              },
            ]}
          />
        )}
        kebabMenu={(card) => [
          {
            id: 'preview-card',
            label: 'Предпросмотр',
            icon: VisibilityOutlined,
            onClick: () => setPreviewCard(card),
          },
          {
            id: 'approve-card',
            label: 'Принять',
            icon: CheckCircleOutlined,
            disabled: moderateMutation.isPending,
            onClick: () => moderate([card.id], 'approve'),
          },
          {
            id: 'reject-card',
            label: 'Отклонить',
            icon: CancelOutlined,
            danger: true,
            disabled: moderateMutation.isPending,
            onClick: () => moderate([card.id], 'reject'),
          },
        ]}
        empty={
          <EmptyState
            icon={SearchOffOutlined}
            title={hasFilters ? 'Ничего не найдено' : 'Карточек нет'}
            description={
              hasFilters
                ? 'Измените фильтры или сбросьте их.'
                : 'Новые карточки появятся здесь после отправки на модерацию.'
            }
            action={
              hasFilters ? (
                <Button
                  variant='text'
                  onClick={() => changeFilters(DEFAULT_MODERATION_CARD_FILTERS)}
                >
                  Сбросить фильтры
                </Button>
              ) : undefined
            }
          />
        }
      />

      <CardPreviewModal
        open={previewCard !== null}
        card={previewCard}
        onClose={() => setPreviewCard(null)}
        onExport={handleExport}
      />
    </Stack>
  );
}
