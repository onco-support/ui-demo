/* Application route paths and parameterized URL builders */
export const ROUTES = {
  placeholder: '/placeholder',
  login: '/login',
  dashboard: '/dashboard',
  timepoint: '/timepoints/:timepointId',
  timepointById: (timepointId: string): string => `/timepoints/${timepointId}`,
  timepointSummary: '/timepoints/:timepointId/summary',
  timepointSummaryById: (timepointId: string): string => `/timepoints/${timepointId}/summary`
} as const
