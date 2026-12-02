import { useMemo, useState } from 'react';

import { DataTable } from '@/components/DataTable';
import {
  createEmptySelection,
  isRowSelected,
  type TableSelection,
} from '@/components/DataTable/selection';
import { EmptyState } from '@/components/EmptyState';
import { MassActionsPanel } from '@/components/MassActionsPanel';
import { CardPreviewModal } from '@/components/Modals/CardPreviewModal';
import { useToast } from '@/components/Toast';
import { CARD_COLUMNS } from '@/pages/CardPage/utils/cardColumns';
import { api } from '@/utils/api';
import type { CardRow, CardStatus, GetCardsRequest } from '@/utils/types/cards';
import type { ModerationAction } from '@/utils/types/moderation';
import CancelOutlined from '@mui/icons-material/CancelOutlined';
import CheckCircleOutlined from '@mui/icons-material/CheckCircleOutlined';
import TaskAltOutlined from '@mui/icons-material/TaskAltOutlined';
import VisibilityOutlined from '@mui/icons-material/VisibilityOutlined';
import { Button, Typography } from '@mui/material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

const MODERATION_CARD_COLUMNS = CARD_COLUMNS.filter(
  (column) => column.key !== 'status'
);

const REVIEW_REQUEST: GetCardsRequest = {
  created_from: null,
  created_to: null,
  title: null,
  status: 'review',
  category: null,
  limit: 100,
  offset: 0,
};

export function ModerationCardsTab() {
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const [selection, setSelection] =
    useState<TableSelection>(createEmptySelection);
  const [previewCard, setPreviewCard] = useState<CardRow | null>(null);

  const cardsQuery = useQuery({
    queryKey: ['moderation-cards'],
    queryFn: ({ signal }) => api.Cards.getList(REVIEW_REQUEST, signal),
  });

  const cards = useMemo(() => cardsQuery.data ?? [], [cardsQuery.data]);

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

  return (
    <>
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
              На согласовании: {cards.length}
            </Typography>
          )
        }
        columns={MODERATION_CARD_COLUMNS}
        rows={cards}
        getRowId={(card) => card.id}
        totalMatchingCount={cards.length}
        showViewSwitcher={false}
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
            icon={TaskAltOutlined}
            title='Карточек нет'
            description='Новые карточки появятся здесь после отправки на модерацию.'
          />
        }
      />

      <CardPreviewModal
        open={previewCard !== null}
        card={previewCard}
        onClose={() => setPreviewCard(null)}
        onExport={handleExport}
      />
    </>
  );
}
