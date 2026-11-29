import type { Placement } from '../types.ts'

export function validatePlacements(placements: Placement[]): string | null {
  if (placements.length === 0) return '請最少選擇一個班別'
  if (placements.some((p) => !p.topic_id)) return '每個已選的班別都要選擇課題'
  return null
}
