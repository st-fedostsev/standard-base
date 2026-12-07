import { useMemo } from 'react';

import { api } from '@/utils/api';
import { useAuth } from '@/utils/hooks/useAuth';
import { useCurrentRole } from '@/utils/hooks/useCurrentRole';
import {
  CARD_STATUS_LABELS,
  type CardAuthor,
  type CardCategory,
  type CardFilters,
  type CardRow,
  type CardStatus,
  type GetCardsRequest,
} from '@/utils/types/cards';
import { ROLES } from '@/utils/types/roles';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';

import { getCardAuthorName } from './cardUtils';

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
    author_ids: filters.authorIds.length > 0 ? filters.authorIds : null,
    statuses: statuses.length > 0 ? statuses : null,
    categories: filters.category.length > 0 ? filters.category : null,
    visibilities: filters.visibility.length > 0 ? filters.visibility : null,
    limit: PAGE_SIZE,
    offset,
  };
}

export function useCardsPageData(filters: CardFilters) {
  const { isPending: isAuthPending } = useAuth();
  const role = useCurrentRole();
  const canLoadAuthors = role === ROLES.Admin;

  const categoriesQuery = useQuery({
    queryKey: ['card-categories'],
    queryFn: ({ signal }) => api.Cards.getCategories(signal),
    enabled: !isAuthPending,
    meta: {
      globalLoader: true,
    },
  });

  const authorsQuery = useQuery({
    queryKey: ['card-authors'],
    queryFn: ({ signal }) =>
      api.Admin.getUsers(
        {
          created_from: null,
          created_to: null,
          query: null,
          role: null,
          limit: 1000,
          offset: 0,
        },
        signal
      ),
    enabled: canLoadAuthors && !isAuthPending,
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
        visibility: filters.visibility,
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

  const fallbackAuthors = useMemo(() => {
    const authorsById = new Map<string, CardAuthor>();

    for (const card of cards) {
      if (card.author?.id) {
        authorsById.set(card.author.id, card.author);
      }
    }

    return [...authorsById.values()];
  }, [cards]);

  const authors = useMemo(() => {
    const fromUsers = authorsQuery.data
      ?.filter(
        (user) => user.role === ROLES.Author || user.role === ROLES.Admin
      )
      .map((user) => ({
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        patronymic: user.patronymic,
      }));

    const source =
      fromUsers && fromUsers.length > 0 ? fromUsers : fallbackAuthors;

    return [...source].sort((a, b) =>
      getCardAuthorName(a).localeCompare(getCardAuthorName(b), 'ru')
    );
  }, [authorsQuery.data, fallbackAuthors]);

  return {
    cards,
    categories,
    authors,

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
