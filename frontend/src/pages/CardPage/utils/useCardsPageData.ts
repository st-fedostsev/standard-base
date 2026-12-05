import { api } from '@/utils/api';
import { useAuth } from '@/utils/hooks/useAuth';
import {
  CARD_STATUS_LABELS,
  type CardCategory,
  type CardFilters,
  type CardRow,
  type CardStatus,
  type GetCardsRequest,
} from '@/utils/types/cards';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';

const PAGE_SIZE = 30;
const NO_CATEGORIES: CardCategory[] = [];

type CardsPage = {
  rows: CardRow[];
  total: number;
};

function isCardStatus(value: string): value is CardStatus {
  return Object.prototype.hasOwnProperty.call(CARD_STATUS_LABELS, value);
}

/**
 * Backend ждёт datetime с таймзоной, а фильтр хранит дату как YYYY-MM-DD. Для
 * конечной даты берём конец дня, чтобы она входила в диапазон.
 */
function toIsoDateTime(date: string, endOfDay = false): string | null {
  if (!date) {
    return null;
  }

  return `${date}T${endOfDay ? '23:59:59.999' : '00:00:00.000'}Z`;
}

function createRequest(filters: CardFilters, offset: number): GetCardsRequest {
  const statuses = filters.status.filter(isCardStatus);

  return {
    created_from: toIsoDateTime(filters.created.from),
    created_to: toIsoDateTime(filters.created.to, true),
    title: filters.search.trim() || null,
    author_ids: null,
    statuses: statuses.length > 0 ? statuses : null,
    categories: filters.category.length > 0 ? filters.category : null,
    limit: PAGE_SIZE,
    offset,
  };
}

export function useCardsPageData(filters: CardFilters) {
  const { isPending: isAuthPending } = useAuth();

  const categoriesQuery = useQuery({
    queryKey: ['card-categories'],
    queryFn: ({ signal }) => api.Cards.getCategories(signal),
    enabled: !isAuthPending,
    meta: {
      globalLoader: true,
    },
  });

  const cardsQuery = useInfiniteQuery({
    queryKey: [
      'cards',
      {
        createdFrom: filters.created.from,
        createdTo: filters.created.to,
        title: filters.search.trim(),
        status: filters.status,
        category: filters.category,
        authorIds: filters.authorIds,
      },
    ],

    initialPageParam: 0,

    enabled: !isAuthPending,

    queryFn: async ({ pageParam, signal }): Promise<CardsPage> => {
      const request = createRequest(filters, pageParam);
      const { count, result } = await api.Cards.getList(request, signal);

      return { rows: result, total: count };
    },

    // Сервер отдаёт общий count. Продолжаем загрузку, пока не получили все.
    getNextPageParam: (lastPage, allPages) => {
      const loaded = allPages.reduce(
        (count, page) => count + page.rows.length,
        0
      );

      return loaded < lastPage.total ? loaded : undefined;
    },

    meta: {
      globalLoader: true,
    },
  });

  const pages = cardsQuery.data?.pages ?? [];
  const cards = pages.flatMap((page) => page.rows);
  const totalCount = pages[0]?.total ?? 0;
  const categories = categoriesQuery.data ?? NO_CATEGORIES;

  const authorsById = new Map<string, CardRow['author']>();

  for (const card of cards) {
    if (card.author?.id) {
      authorsById.set(card.author.id, card.author);
    }
  }

  return {
    cards,
    categories,
    authors: [...authorsById.values()],

    // Общее количество карточек с сервера.
    totalCount,

    hasNextPage: cardsQuery.hasNextPage ?? false,
    isInitialLoading:
      isAuthPending || cardsQuery.isPending || categoriesQuery.isPending,
    isInitialError:
      (cardsQuery.isError && cards.length === 0) || categoriesQuery.isError,

    isFetchingNextPage: cardsQuery.isFetchingNextPage,
    isFetchNextPageError: cardsQuery.isFetchNextPageError,

    fetchNextPage: () =>
      cardsQuery.fetchNextPage({
        cancelRefetch: false,
      }),

    refetch: async () => {
      await Promise.all([cardsQuery.refetch(), categoriesQuery.refetch()]);
    },
  };
}
