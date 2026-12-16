import type { DashboardFilterStatus, TimepointStatus } from '../types/timepoint'

/* Normalizes queued and computing backend states into the single 'computing' dashboard bucket */
export function toDashboardFilterStatus(status: TimepointStatus): DashboardFilterStatus {
  return status === 'queued' ? 'computing' : status
}

/* Checks whether a timepoint status matches the selected dashboard filter tab */
export function matchesDashboardFilter(
  status: TimepointStatus,
  filter: DashboardFilterStatus
): boolean {
  return toDashboardFilterStatus(status) === filter
}
