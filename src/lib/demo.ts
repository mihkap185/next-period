import { addDays, isoDate } from './dates'
import { defaultState } from './store'
import type { State, Task } from './types'

/** Made-up student data for the landing page and for screenshots. Dates are relative to today. */
export function demoState(now = new Date()): State {
  const today = isoDate(now)
  const d = (n: number) => addDays(today, n)
  const at = (n: number) => new Date(now.getTime() + n * 86_400_000).toISOString()
  const base = defaultState()

  const classes = [
    {
      id: 'phy', name: 'Physics', color: '#6aa8ff', target: 90, canvasScore: 88.4, canvasGrade: 'B+',
      categories: [{ id: 'pt', name: 'Tests', weight: 50 }, { id: 'pl', name: 'Labs', weight: 30 }, { id: 'ph', name: 'Homework', weight: 20 }],
    },
    { id: 'eng', name: 'English', color: '#ff7a8a', target: 93 },
    { id: 'calc', name: 'Calculus', color: '#f5d547', target: 90, canvasScore: 94.1, canvasGrade: 'A' },
    { id: 'hist', name: 'US History', color: '#b18cff' },
    { id: 'span', name: 'Spanish', color: '#5fd4c8', canvasScore: 91.7, canvasGrade: 'A-' },
  ]

  const canvas = (id: string) => ({ kind: 'canvas' as const, id })
  const dow = now.getDay()
  const t = (id: string, title: string, block: Task['block'], extra: Partial<Task> = {}): Task => ({
    id, title, block, done: false, createdAt: at(-2), ...extra,
  })

  const tasks: Task[] = [
    t('a', 'Review flashcards, unit 6 vocab', 'morning', { classId: 'span', due: d(0) }),
    t('b', 'Print lab report', 'morning', { classId: 'phy', due: d(0), done: true, doneAt: at(0) }),
    t('c', 'Pack calculator and charger', 'morning'),
    t('d', 'Ask about essay extension', 'school', { classId: 'eng', due: d(0) }),
    t('e', 'Quiz: related rates', 'school', { classId: 'calc', due: d(0), dueTime: '10:15', source: canvas('quiz:1') }),
    t('f', 'Turn in permission slip', 'school', { due: d(-1), createdAt: at(-5) }),
    t('g', 'Problem set 4.3, odd numbers', 'evening', { classId: 'calc', due: d(1), dueTime: '23:59', plannedFor: d(0), source: canvas('assignment:2') }),
    t('h', 'Read chapter 12 and annotate', 'evening', { classId: 'hist', due: d(1), plannedFor: d(0) }),
    t('i', 'Outline essay body paragraphs', 'evening', { classId: 'eng', due: d(2), plannedFor: d(0), done: true, doneAt: at(0) }),
    t('j', 'Projectile motion worksheet', 'evening', { classId: 'phy', due: d(2), dueTime: '08:00', source: canvas('assignment:3') }),
    t('o', 'Lab: Newton’s laws write-up', 'evening', { classId: 'phy', due: d(-3), dueTime: '23:59', missing: true, source: canvas('assignment:4'), createdAt: at(-9) }),
    t('k', 'Essay final draft', 'evening', { classId: 'eng', due: d(4) }),
    t('l', 'Spanish oral presentation', 'school', { classId: 'span', due: d(5) }),
    t('m', 'Unit test: forces', 'school', { classId: 'phy', due: d(9) }),
    t('n', 'DBQ practice essay', 'evening', { classId: 'hist', due: d(12) }),
  ]

  // Some finished work over the past weeks, for the Profile chart.
  const pastTitles = ['Vocab quiz prep', 'Reading notes', 'Lab prelab', 'Problem set', 'Essay paragraph', 'Study guide', 'Flashcards']
  for (let i = 0; i < 40; i++) {
    const back = 1 + ((i * 37 + (i % 3) * 11) % 80)
    tasks.push(t(`h${i}`, pastTitles[i % pastTitles.length], 'evening', { classId: classes[i % classes.length].id, due: d(-back), done: true, doneAt: at(-back), createdAt: at(-back - 3) }))
  }

  const g = (id: string, classId: string, title: string, earned: number, possible: number, n: number, categoryId?: string) => ({ id, classId, title, earned, possible, date: d(n), categoryId })
  const grades = [
    g('g1', 'phy', 'Unit 1 test', 41, 50, -40, 'pt'), g('g2', 'phy', 'Unit 2 test', 45, 50, -18, 'pt'), g('g3', 'phy', 'Lab: free fall', 19, 20, -30, 'pl'),
    g('g4', 'phy', 'Lab: friction', 17, 20, -12, 'pl'), g('g5', 'phy', 'Problem sets 1–6', 58, 60, -5, 'ph'),
    g('g6', 'eng', 'Personal narrative', 92, 100, -35), g('g7', 'eng', 'Gatsby quiz', 18, 20, -21), g('g8', 'eng', 'Rhetorical analysis', 85, 100, -8),
    g('g9', 'hist', 'Unit 3 test', 88, 100, -15), g('g10', 'hist', 'DBQ draft', 22, 25, -6),
  ]
  const diary = [
    { id: 'dy1', date: d(-1), mood: 4, text: 'Finally understood related rates after working through three examples with Sam at lunch. Soccer was rough, ran way too many sprints.', updatedAt: at(-1) },
    { id: 'dy2', date: d(-2), mood: 3, text: 'Long day. Started the essay outline but only got the intro done. Need to start earlier tomorrow.', updatedAt: at(-2) },
    { id: 'dy3', date: d(-4), mood: 5, text: 'Got the physics lab back, 19/20. Piano went well too, the new piece is starting to click.', updatedAt: at(-4) },
  ]
  const act = (id: string, n: number, name: string, category: string, hours: number, note?: string) => ({ id, date: d(n), name, category, hours, note })
  const activities = [
    act('a1', -1, 'Soccer', 'Sport', 1.5), act('a2', -3, 'Soccer', 'Sport', 1.5), act('a3', -8, 'Soccer', 'Sport', 1.5), act('a4', -10, 'Soccer', 'Sport', 2),
    act('a5', -2, 'Food bank', 'Volunteering', 3, 'Sorted donations'), act('a6', -16, 'Food bank', 'Volunteering', 3), act('a7', -30, 'Food bank', 'Volunteering', 4, 'Holiday drive'),
    act('a8', -4, 'Debate club', 'Club', 1), act('a9', -11, 'Debate club', 'Club', 1), act('a10', -6, 'Library desk', 'Work', 4),
  ]
  const ideas = [
    { id: 'i1', title: 'Study-group matcher for our school', note: 'Match people by class and free period. Start with a Google Form?', status: 'exploring' as const, tags: ['app', 'school'], createdAt: at(-20) },
    { id: 'i2', title: 'Used textbook swap at the start of each semester', note: '', status: 'idea' as const, tags: ['school'], createdAt: at(-9) },
    { id: 'i3', title: 'Podcast interviewing teachers about their first jobs', note: '', status: 'idea' as const, tags: ['media'], createdAt: at(-3) },
    { id: 'i4', title: 'Personal site with my projects', note: 'Static site, one page per project.', status: 'building' as const, tags: ['app'], createdAt: at(-40) },
    { id: 'i5', title: 'Resell thrifted jackets', note: 'Too much time during season.', status: 'parked' as const, tags: ['business'], createdAt: at(-60) },
  ]
  const opportunities = [
    { id: 'op1', title: 'Regional science fair', kind: 'Competition', deadline: d(9), status: 'applying' as const, createdAt: at(-14) },
    { id: 'op2', title: 'Summer engineering program', kind: 'Summer program', deadline: d(26), status: 'interested' as const, createdAt: at(-7) },
    { id: 'op3', title: 'Local newspaper student essay prize', kind: 'Scholarship', deadline: d(2), status: 'applying' as const, createdAt: at(-20) },
    { id: 'op4', title: 'Library summer internship', kind: 'Internship', deadline: d(-12), status: 'applied' as const, createdAt: at(-35) },
    { id: 'op5', title: 'Math league', kind: 'Competition', status: 'accepted' as const, createdAt: at(-50) },
  ]
  const goals = [
    { id: 'gl1', title: 'Get Physics up to an A-', area: 'School', due: d(40), done: false, createdAt: at(-30) },
    { id: 'gl2', title: 'Read 6 books outside class', area: 'Skills', due: d(150), done: false, createdAt: at(-60) },
    { id: 'gl3', title: 'Take the SAT practice test', area: 'College', due: d(-5), done: true, doneAt: at(-6), createdAt: at(-40) },
    { id: 'gl4', title: 'Draft a college essay', area: 'College', due: d(60), done: false, createdAt: at(-10) },
    { id: 'gl5', title: 'Run a 5K under 25 minutes', area: 'Health', done: false, createdAt: at(-25) },
  ]
  const colleges = [
    { id: 'c1', name: 'State University', round: 'Early action', deadline: d(320), status: 'researching' as const },
    { id: 'c2', name: 'Lakeside College', round: 'Regular', deadline: d(380), status: 'researching' as const },
    { id: 'c3', name: 'Northern Tech', status: 'researching' as const },
  ]

  return {
    ...base,
    grades,
    diary,
    activities,
    ideas,
    opportunities,
    goals,
    colleges,
    profile: { name: 'Alex', year: 'Class of 2028', interests: ['Physics', 'Soccer', 'Piano', 'Debate'] },
    classes,
    tasks,
    schedule: [
      base.schedule[0],
      { school: true, start: '08:00', end: '15:10' },
      { school: true, start: '08:00', end: '15:10' },
      { school: true, start: '09:00', end: '15:10' },
      { school: true, start: '08:00', end: '15:10' },
      { school: true, start: '08:00', end: '13:30' },
      base.schedule[6],
    ],
    events: [
      { id: 'e1', title: 'Soccer practice', freq: 'weekly', days: [dow, (dow + 2) % 7], start: '16:30', end: '18:00', from: d(-30), skips: [], color: '#9bd67f' },
      { id: 'e2', title: 'Piano lesson', freq: 'weekly', days: [dow], start: '19:30', end: '20:15', from: d(-30), skips: [], color: '#b18cff' },
      { id: 'e3', title: 'Study group', freq: 'biweekly', days: [(dow + 3) % 7], start: '07:15', end: '07:45', from: d(3), skips: [], color: '#6aa8ff' },
    ],
    overrides: [
      { id: 'o1', date: d(6), school: false, start: '08:00', end: '15:10', label: 'Teacher work day' },
      { id: 'o2', date: d(10), school: true, start: '10:00', end: '15:10', label: 'Late start' },
    ],
  }
}
