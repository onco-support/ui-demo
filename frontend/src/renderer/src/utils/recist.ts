import { RECIST } from '../constants/recist'
import type { Observation } from '../types/observation'

/* Resolves the single RECIST 1.1 diameter (mm) for target, new, or nodal nontarget lesions */
export function getRecistDiameterMm(obs: Observation): number | null {
  /* Target lesion rules: NE is excluded, too-small defaults to RECIST threshold, nodal uses short axis */
  if (obs.type === 'target') {
    if (obs.notEvaluated) return null
    if (obs.tooSmallToMeasure) return RECIST.tooSmallDefaultMm
    return obs.isLymphNode ? obs.shortAxisMm : obs.longAxisMm
  }

  /* New lesions use short axis for lymph nodes and long axis for non-nodal lesions */
  if (obs.type === 'new') {
    return obs.isLymphNode ? obs.shortAxisMm : obs.longAxisMm
  }

  /* Non-nodal nontargets are qualitative; nodal nontargets report short axis when present */
  if (obs.isLymphNode && obs.shortAxisMm !== null) {
    return obs.shortAxisMm
  }

  return null
}

/* Maps organ names and lymph-node flags to RECIST 1.1 organ groups for the per-organ target cap */
export function getRecistOrganGroup(organ: string, isLymphNode: boolean): string | null {
  const normalized = organ.trim().toLowerCase()
  /* All lymph nodes share one RECIST organ group regardless of anatomical region */
  if (isLymphNode || normalized.includes('węzł')) {
    return 'lymph_nodes'
  }
  /* Left and right lungs share a single paired-organ slot */
  if (normalized.startsWith('płuc')) {
    return 'lungs'
  }
  /* 'Inny' is an ungrouped fallback without per-organ cap enforcement */
  if (normalized === 'inny' || normalized === 'other') {
    return null
  }
  return normalized
}
