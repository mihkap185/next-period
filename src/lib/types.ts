export type Block = 'morning' | 'school' | 'evening'

export interface ClassTag {
  id: string
  name: string
  color: string
  /** Canvas course id, when the class came from Canvas */
  canvasId?: string
  /** from Canvas enrollments, when the school shows totals */
  canvasScore?: number
  canvasGrade?: string
  /** weighted grading; empty means plain points */
  categories?: GradeCategory[]
  /** target percentage */
  target?: number
}

export interface GradeCategory {
  id: string
  name: string
  /** percent of the grade */
  weight: number
}

export interface GradeEntry {
  id: string
  classId: string
  title: string
  earned: number
  possible: number
  categoryId?: string
  /** YYYY-MM-DD */
  date: string
}

export interface DiaryEntry {
  id: string
  /** YYYY-MM-DD, one entry per day */
  date: string
  text: string
  /** 1 (rough) to 5 (great) */
  mood?: number
  updatedAt: string
}

export interface ActivityEntry {
  id: string
  /** YYYY-MM-DD */
  date: string
  name: string
  category: string
  hours: number
  note?: string
}

export type IdeaStatus = 'idea' | 'exploring' | 'building' | 'parked'

export interface Idea {
  id: string
  title: string
  note: string
  status: IdeaStatus
  tags: string[]
  createdAt: string
}

export type OppStatus = 'interested' | 'applying' | 'applied' | 'accepted' | 'declined'

export interface Opportunity {
  id: string
  title: string
  kind: string
  org?: string
  /** YYYY-MM-DD */
  deadline?: string
  status: OppStatus
  url?: string
  note?: string
  createdAt: string
}

export interface Goal {
  id: string
  title: string
  area?: string
  /** YYYY-MM-DD */
  due?: string
  done: boolean
  doneAt?: string
  createdAt: string
}

export type CollegeStatus = 'researching' | 'applying' | 'applied' | 'admitted' | 'waitlisted' | 'denied'

export interface College {
  id: string
  name: string
  round?: string
  /** YYYY-MM-DD */
  deadline?: string
  status: CollegeStatus
  note?: string
}

export interface TaskSource {
  kind: 'canvas'
  /** e.g. "assignment:123", stable across syncs */
  id: string
  url?: string
}

export interface Task {
  id: string
  title: string
  block: Block
  classId?: string
  /** YYYY-MM-DD */
  due?: string
  /** HH:MM, when the due date has a time */
  dueTime?: string
  /** YYYY-MM-DD, set when a future task is pulled into a day */
  plannedFor?: string
  done: boolean
  /** ISO timestamp */
  doneAt?: string
  /** ISO timestamp */
  createdAt: string
  source?: TaskSource
  /** Canvas lists it as missing */
  missing?: boolean
  /** title changed by hand, so syncs leave it alone */
  titleEdited?: boolean
  /** moved to a part of the day by hand, so its due time no longer decides */
  blockEdited?: boolean
}

export type Freq = 'daily' | 'weekly' | 'biweekly' | 'monthly'

export interface RecurringEvent {
  id: string
  title: string
  freq: Freq
  /** weekdays (0 = Sunday) for weekly and biweekly */
  days: number[]
  /** HH:MM */
  start: string
  end: string
  /** YYYY-MM-DD, first possible day */
  from: string
  /** YYYY-MM-DD, last possible day */
  until?: string
  /** dates skipped one at a time */
  skips: string[]
  color: string
}

export interface CanvasSettings {
  mode: 'token' | 'feed'
  /** https://school.instructure.com */
  base: string
  token: string
  feedUrl: string
  /** display name from Canvas */
  user?: string
  /** ISO timestamp */
  lastSync?: string
  lastError?: string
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
  profile: { name: string; school?: string; year?: string; interests: string[] }
  classes: ClassTag[]
  tasks: Task[]
  schedule: WeekSchedule
  overrides: Override[]
  events: RecurringEvent[]
  canvas?: CanvasSettings
  /** Canvas items the user deleted, so syncs don't bring them back */
  hiddenCanvas: string[]
  grades: GradeEntry[]
  diary: DiaryEntry[]
  activities: ActivityEntry[]
  ideas: Idea[]
  opportunities: Opportunity[]
  goals: Goal[]
  colleges: College[]
  appearance: Appearance
}
