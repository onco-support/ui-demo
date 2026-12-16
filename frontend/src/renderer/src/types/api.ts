/* Shared core-api error and response contracts */

/* Field-level validation error entry returned by backend endpoints */
export interface ApiErrorDetail {
  field: string
  issue: string
}

/* Structured API error payload */
export interface ApiError {
  code: string
  message: string
  details?: ApiErrorDetail[]
}

/* Standard error response envelope */
export interface ApiErrorResponse {
  error: ApiError
}

/* Generic paginated list response wrapper */
export interface PaginatedResponse<T> {
  items: T[]
  page: number
  limit: number
  totalItems: number
}
