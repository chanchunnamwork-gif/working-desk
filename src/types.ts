export type MaterialType = 'note' | 'answer' | 'other'

export const TYPE_LABEL: Record<MaterialType, string> = {
  note: '筆記',
  answer: '答案',
  other: '其他',
}

export interface ClassRow {
  id: string
  name: string
  has_password: boolean
  password_version: number
  is_visible: boolean
  sort_order: number
}

export interface TopicRow {
  id: string
  class_id: string
  name: string
  sort_order: number
}

/** 一個檔案放在哪個班別的哪個課題 */
export interface Placement {
  class_id: string
  topic_id: string
}

export interface MaterialRow {
  id: string
  title: string
  type: MaterialType
  storage_path: string
  file_name: string
  mime_type: string | null
  size_bytes: number | null
  release_at: string | null
  is_visible: boolean
  created_at: string
  updated_at: string
  material_placements: Placement[]
}

/** 檔案的可設定項目（上載和編輯共用） */
export interface MaterialSettings {
  title: string
  type: MaterialType
  releaseAt: string | null
  isVisible: boolean
  placements: Placement[]
}
