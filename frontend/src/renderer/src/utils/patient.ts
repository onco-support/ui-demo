import type { Patient } from '../types/patient'

/* Formats patient full display name from first/last name with fallback to patient ID */
export function formatPatientFullName(patient: Patient): string {
  const fullName = [patient.firstName, patient.lastName]
    .map((part) => part?.trim())
    .filter(Boolean)
    .join(' ')

  return fullName || patient.id
}

/* Computes patient age in completed years from an ISO YYYY-MM-DD birth date */
export function calculatePatientAge(
  dateOfBirth?: string | null,
  referenceDate: Date = new Date()
): number | null {
  if (!dateOfBirth) return null
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateOfBirth)
  if (!match) return null

  const birthYear = Number(match[1])
  const birthMonth = Number(match[2])
  const birthDay = Number(match[3])

  let age = referenceDate.getFullYear() - birthYear
  const monthDiff = referenceDate.getMonth() + 1 - birthMonth
  if (monthDiff < 0 || (monthDiff === 0 && referenceDate.getDate() < birthDay)) {
    age -= 1
  }

  return age >= 0 ? age : null
}
