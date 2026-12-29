export const ROUTES = {
  HOME: '/',
  NOTE_DATE: '/date/:date',
  CALENDAR: '/calendar',
  SEARCH: '/search',
  PROFILE: '/profile',
  LOGIN: '/login',
  REGISTER: '/register',
  NOT_FOUND: '*',
} as const;

export function buildNoteDatePath(date: string): string {
  return `/date/${date}`;
}

export function buildSearchPath(params?: {
  q?: string;
  tag?: string;
  pinned?: boolean;
  date?: string;
}): string {
  if (!params) return ROUTES.SEARCH;
  const search = new URLSearchParams();
  if (params.q) search.set('q', params.q);
  if (params.tag) search.set('tag', params.tag);
  if (params.pinned) search.set('pinned', 'true');
  if (params.date) search.set('date', params.date);
  const qs = search.toString();
  return qs ? `${ROUTES.SEARCH}?${qs}` : ROUTES.SEARCH;
}
