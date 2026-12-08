import { api } from '@/utils/api';
import type { AdminInvite } from '@/utils/types/moderation';
import { useQuery } from '@tanstack/react-query';

const PAGE_SIZE = 100;

export type InvitesData = {
  invites: AdminInvite[];
  total: number;
};

async function loadInvites(signal: AbortSignal): Promise<InvitesData> {
  const firstPage = await api.Admin.getInvitesPage(
    {
      created_from: null,
      created_to: null,
      email: null,
      role: null,
      limit: PAGE_SIZE,
      offset: 0,
    },
    signal
  );

  if (firstPage.count <= firstPage.invites.length) {
    return { invites: firstPage.invites, total: firstPage.count };
  }

  const invites = [...firstPage.invites];
  let previousLength = invites.length;

  while (invites.length < firstPage.count) {
    const page = await api.Admin.getInvitesPage(
      {
        created_from: null,
        created_to: null,
        email: null,
        role: null,
        limit: PAGE_SIZE,
        offset: invites.length,
      },
      signal
    );

    if (page.invites.length === 0) {
      break;
    }

    invites.push(...page.invites);

    // Защита от бесконечного цикла, если сервер вернул те же строки.
    if (invites.length === previousLength) {
      break;
    }

    previousLength = invites.length;
  }

  return { invites, total: firstPage.count };
}

export function useInvitesData() {
  const query = useQuery({
    queryKey: ['invites'],
    queryFn: ({ signal }) => loadInvites(signal),
  });

  return {
    invites: query.data?.invites ?? [],
    total: query.data?.total ?? 0,
    isPending: query.isPending,
    isFetching: query.isFetching,
    isError: query.isError,
    refetch: query.refetch,
  };
}
