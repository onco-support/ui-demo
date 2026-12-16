/* Patient demographic and clinical assignment models aligned with core-api */

export type PatientSex = 'M' | 'F' | 'OTHER' | 'UNKNOWN'

export interface Patient {
  id: string
  externalId?: string | null
  firstName?: string | null
  lastName?: string | null
  dateOfBirth?: string | null
  sex?: PatientSex | null
  assignedDoctorId?: string | null
}
