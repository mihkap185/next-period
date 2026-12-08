export type Block = 'morning' | 'school' | 'evening'

export interface ClassTag {
  id: string
  name: string
  color: string
}

export interface Task {
  id: string
  title: string
  block: Block
  classId?: string
  /** YYYY-MM-DD */
  due?: string
  /** YYYY-MM-DD, set when a future task is pulled into a day */
  plannedFor?: string
  done: boolean
  /** ISO timestamp */
  doneAt?: string
  /** ISO timestamp */
  createdAt: string
}

export interface DayHours {
  school: boolean
  /** HH:MM, 24h */
  start: string
  end: string
}

/** Index 0 = Sunday … 6 = Saturday, like Date.getDay() */
export type WeekSchedule = [DayHours, DayHours, DayHours, DayHours, DayHours, DayHours, DayHours]

export interface Override {
  id: string
  /** YYYY-MM-DD */
  date: string
  school: boolean
  start: string
  end: string
  label: string
}

export type FontId = 'schibsted' | 'inter' | 'plex' | 'space' | 'system'
export type Density = 'comfortable' | 'compact'

export interface ThemeColors {
  bg: string
  text: string
  accent: string
}

export interface Appearance {
  /** preset id, or 'custom' */
  theme: string
  custom: ThemeColors
  font: FontId
  density: Density
}

export interface State {
  version: 1
  profile: { name: string }
  classes: ClassTag[]
  tasks: Task[]
  schedule: WeekSchedule
  overrides: Override[]
  appearance: Appearance
}
