import React, { useMemo, useRef, useState } from 'react'
import useSWR from 'swr'
import { useNavigate } from 'react-router-dom'
import { FilterX, RefreshCw, Search, X } from 'lucide-react'
import { ROUTES } from '../constants/routes'
import { TEXTS } from '../constants/texts'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { TimepointRow } from '../components/dashboard/TimepointRow'
import { StatusFilterCard } from '../components/dashboard/StatusFilterCard'
import { formatPatientFullName } from '../utils/patient'
import { matchesDashboardFilter, toDashboardFilterStatus } from '../utils/timepoint'
import { fetchDashboardData, type DashboardStatusCounts } from '../services/api'
import type { DashboardFilterStatus } from '../types/timepoint'

/* Status filter cards rendered in a 2x2 triage grid (urgent buckets on top) */
const FILTER_STATUSES: readonly DashboardFilterStatus[] = [
  'action_required',
  'error',
  'computing',
  'approved'
]

const EMPTY_COUNTS: DashboardStatusCounts = {
  action_required: 0,
  error: 0,
  computing: 0,
  approved: 0
}

/* Formats current synchronization timestamp in 24-hour Polish format */
function formatSyncTime(date: Date): string {
  return date.toLocaleTimeString('pl-PL', {
    hour: '2-digit',
    minute: '2-digit'
  })
}

/* Main clinician landing view displaying recent timepoints, patient search, and status triage filters */
export function DashboardView(): React.JSX.Element {
  const navigate = useNavigate()
  const listContainerRef = useRef<HTMLDivElement>(null)

  const { data, error, isLoading, mutate } = useSWR('dashboard', fetchDashboardData)
  const timepoints = data?.timepoints ?? []
  const baseStatusCounts = data?.statusCounts ?? EMPTY_COUNTS

  const [searchInput, setSearchInput] = useState('')
  const [appliedQuery, setAppliedQuery] = useState('')
  const [activeFilter, setActiveFilter] = useState<DashboardFilterStatus | null>(null)
  const lastSync = data ? formatSyncTime(data.syncedAt) : '—'

  /* Client-side search matching patient full name, patient ID, or timepoint code */
  const searchedTimepoints = useMemo(() => {
    const normalizedQuery = appliedQuery.trim().toLowerCase()
    if (!normalizedQuery) {
      return timepoints
    }

    return timepoints.filter((tp) => {
      const patientName = formatPatientFullName(tp.patient).toLowerCase()
      return (
        patientName.includes(normalizedQuery) ||
        tp.patient.id.toLowerCase().includes(normalizedQuery) ||
        tp.code.toLowerCase().includes(normalizedQuery)
      )
    })
  }, [appliedQuery, timepoints])

  /* Recomputes card counters against active search results; uses API totals when search is empty */
  const statusCounts = useMemo<DashboardStatusCounts>(() => {
    if (!appliedQuery.trim()) {
      return baseStatusCounts
    }

    return searchedTimepoints.reduce<DashboardStatusCounts>(
      (acc, tp) => {
        acc[toDashboardFilterStatus(tp.status)] += 1
        return acc
      },
      { action_required: 0, error: 0, computing: 0, approved: 0 }
    )
  }, [appliedQuery, baseStatusCounts, searchedTimepoints])

  /* Applies selected workflow status filter on top of searched timepoints */
  const filteredTimepoints = useMemo(() => {
    if (!activeFilter) {
      return searchedTimepoints
    }
    return searchedTimepoints.filter((tp) => matchesDashboardFilter(tp.status, activeFilter))
  }, [searchedTimepoints, activeFilter])

  const hasActiveFilters = Boolean(activeFilter || appliedQuery || searchInput)

  const handleSearchSubmit = (event: React.FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    setAppliedQuery(searchInput)
  }

  const handleClearSearch = (): void => {
    setSearchInput('')
    setAppliedQuery('')
    listContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleResetAll = (): void => {
    setSearchInput('')
    setAppliedQuery('')
    setActiveFilter(null)
    listContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleToggleFilter = (status: DashboardFilterStatus): void => {
    setActiveFilter((prev) => (prev === status ? null : status))
  }

  const handleRefresh = (): void => {
    void mutate().catch(() => {})
    listContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleOpenTimepoint = (timepointId: string): void => {
    navigate(ROUTES.timepointById(timepointId))
  }

  return (
    <main className="mx-auto flex h-screen w-full max-w-7xl flex-col gap-3 overflow-hidden p-4">
      {/* Top control bar: patient search form + 2x2 status filter cards */}
      <section className="grid shrink-0 grid-cols-[minmax(300px,5fr)_7fr] gap-3">
        <form
          onSubmit={handleSearchSubmit}
          className="flex min-w-0 flex-col justify-between rounded-xl border border-brand-accent/25 bg-surface-card p-4"
        >
          <label htmlFor="patient-search" className="text-sm font-semibold text-text-primary">
            {TEXTS.dashboard.searchLabel}
          </label>

          <div className="mt-3 flex gap-2">
            <div className="relative min-w-0 flex-1">
              <Input
                id="patient-search"
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder={TEXTS.dashboard.searchPlaceholder}
                className="w-full pr-9"
              />
              {(searchInput || appliedQuery) && (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  title={TEXTS.dashboard.clearSearchLabel}
                  aria-label={TEXTS.dashboard.clearSearchLabel}
                  className="absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-text-muted transition-colors hover:bg-surface-page hover:text-text-primary"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>

            <Button type="submit">
              <Search className="h-4 w-4" aria-hidden="true" />
              <span>{TEXTS.dashboard.searchButton}</span>
            </Button>
          </div>
        </form>

        <div className="grid min-w-0 grid-cols-2 gap-2">
          {FILTER_STATUSES.map((status) => (
            <StatusFilterCard
              key={status}
              status={status}
              title={TEXTS.dashboard.filters[status]}
              count={statusCounts[status]}
              isActive={activeFilter === status}
              onToggle={handleToggleFilter}
            />
          ))}
        </div>
      </section>

      {/* Scrollable feed of latest timepoint updates */}
      <section className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-brand-accent/25 bg-surface-card">
        <div className="flex shrink-0 items-center justify-between border-b border-brand-accent/20 px-6 py-4">
          <div className="min-w-0">
            <h1 className="text-lg font-semibold text-text-primary">
              {TEXTS.dashboard.latestUpdates}
            </h1>
            <p className="text-xs text-text-muted">
              {TEXTS.dashboard.lastSyncPrefix} <span>{lastSync}</span>
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={handleResetAll}
              disabled={!hasActiveFilters}
              title={TEXTS.dashboard.clearFiltersLabel}
              aria-label={TEXTS.dashboard.clearFiltersLabel}
              className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-brand-accent/30 bg-surface-card text-brand-primary transition-colors hover:border-brand-primary hover:bg-surface-page/60 hover:text-brand-dark disabled:cursor-not-allowed disabled:opacity-40"
            >
              <FilterX className="h-4 w-4 shrink-0" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={handleRefresh}
              title={TEXTS.dashboard.refreshLabel}
              aria-label={TEXTS.dashboard.refreshLabel}
              className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-brand-accent/30 bg-surface-card text-brand-primary transition-colors hover:border-brand-primary hover:bg-surface-page/60 hover:text-brand-dark"
            >
              <RefreshCw className="h-4 w-4 shrink-0" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div
          ref={listContainerRef}
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain custom-scrollbar"
        >
          {error ? (
            <p role="alert" className="p-6 text-center text-sm">
              {error.message} Sprawdź, czy działa lokalny backend, i kliknij Odśwież.
            </p>
          ) : isLoading && timepoints.length === 0 ? (
            <div className="px-6 py-12 text-center text-sm text-text-muted">
              {TEXTS.dashboard.loadingState}
            </div>
          ) : filteredTimepoints.length > 0 ? (
            <ul className="divide-y divide-brand-accent/20">
              {filteredTimepoints.map((tp) => (
                <TimepointRow key={tp.id} timepoint={tp} onOpen={handleOpenTimepoint} />
              ))}
            </ul>
          ) : (
            <div className="px-6 py-12 text-center text-sm text-text-muted">
              {TEXTS.dashboard.emptyState}
            </div>
          )}
        </div>
      </section>
    </main>
  )
}
