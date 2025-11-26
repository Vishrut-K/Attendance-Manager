// src/components/AttendanceCalendar.jsx
import React, { useEffect, useMemo, useState } from 'react'

/* ---------- Date helpers ---------- */
function formatISODate(date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}
function startOfMonth(date) {
  return new Date(date.getFullYear(), date.getMonth(), 1)
}
function endOfMonth(date) {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0)
}
function addDays(date, n) {
  const nd = new Date(date)
  nd.setDate(nd.getDate() + n)
  return nd
}
function isWeekend(date) {
  const d = date.getDay()
  return d === 0 || d === 6
}

/* ---------- Utility: read/write localStorage safely ---------- */
function safeRead(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch (e) {
    return fallback
  }
}
function safeWrite(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)) } catch {}
}

/* ---------- Main component ---------- */
export default function AttendanceCalendar({ companyName = 'FlowWorks' }) {
  const now = new Date()
  const [currentMonth, setCurrentMonth] = useState(startOfMonth(now))
  const [holidays, setHolidays] = useState(() => safeRead('attendance.holidays', {}))
  const [requiredMap, setRequiredMap] = useState(() => safeRead('attendance.required', {}))
  const [theme, setTheme] = useState(() => localStorage.getItem('attendance.theme') || 'company')

  // Timetable: { monday: [{ subject, time }], tuesday: [...] }
  const [timetable, setTimetable] = useState(() => safeRead('attendance.timetable', {
    1: [], 2: [], 3: [], 4: [], 5: [], // 1=Mon .. 5=Fri
  }))

  // Save to localStorage
  useEffect(() => safeWrite('attendance.holidays', holidays), [holidays])
  useEffect(() => safeWrite('attendance.required', requiredMap), [requiredMap])
  useEffect(() => safeWrite('attendance.timetable', timetable), [timetable])
  useEffect(() => {
    localStorage.setItem('attendance.theme', theme)
    const html = document.documentElement
    html.classList.remove('dark', 'company')
    if (theme === 'dark') html.classList.add('dark')
    else if (theme === 'company') html.classList.add('company')
    // otherwise light -> no extra class
  }, [theme])

  // Calendar grid (6 rows x 7)
  const grid = useMemo(() => {
    const start = startOfMonth(currentMonth)
    const end = endOfMonth(currentMonth)
    const firstDayOfWeek = start.getDay()
    const gridStart = addDays(start, -firstDayOfWeek)
    const days = []
    for (let i = 0; i < 42; i++) days.push(addDays(gridStart, i))
    return days
  }, [currentMonth])

  function prevMonth() { setCurrentMonth(m => new Date(m.getFullYear(), m.getMonth() - 1, 1)) }
  function nextMonth() { setCurrentMonth(m => new Date(m.getFullYear(), m.getMonth() + 1, 1)) }

  // Toggle holiday
  function toggleHoliday(date) {
    const key = formatISODate(date)
    setHolidays(h => {
      const copy = { ...h }
      if (copy[key]) delete copy[key]
      else copy[key] = { createdAt: new Date().toISOString() }
      return copy
    })
  }

  // Recompute required map whenever holidays or timetable changes
  useEffect(() => {
    const newReq = {}
    // for each holiday, mark previous contiguous weekdays as required (stop at weekend or another holiday)
    Object.keys(holidays).forEach(hs => {
      const hd = new Date(hs)
      let cursor = addDays(hd, -1)
      while (true) {
        if (isWeekend(cursor)) break
        const k = formatISODate(cursor)
        if (holidays[k]) break
        newReq[k] = true
        cursor = addDays(cursor, -1)
        if (cursor.getFullYear() < hd.getFullYear() - 1) break // safety
      }
    })
    setRequiredMap(newReq)
  }, [holidays])

  // Timetable helpers
  function addClassToWeekday(weekday/*1-5*/, subject, time) {
    setTimetable(t => {
      const copy = { ...t }
      copy[weekday] = [...(copy[weekday] || []), { subject, time }]
      return copy
    })
  }
  function removeClassFromWeekday(weekday, idx) {
    setTimetable(t => {
      const copy = { ...t }
      copy[weekday] = copy[weekday].filter((_, i) => i !== idx)
      return copy
    })
  }

  // Count classes in month (simple: each class repeats weekly)
  function countMonthlyClassesForMonth(monthDate) {
    const start = startOfMonth(monthDate)
    const end = endOfMonth(monthDate)
    let total = 0
    for (let d = new Date(start); d <= end; d = addDays(d, 1)) {
      const dow = d.getDay() // 0..6 (Sun..Sat)
      if (dow >= 1 && dow <= 5) {
        const list = timetable[dow] || []
        total += list.length
      }
    }
    return total
  }

  const monthLabel = `${currentMonth.toLocaleString(undefined, { month: 'long' })} ${currentMonth.getFullYear()}`
  const monthlyClasses = countMonthlyClassesForMonth(currentMonth)

  // Small SVG icons
  const SunIcon = ({className='w-5 h-5'}) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor"><path strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" d="M12 3v2M12 19v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4M12 7a5 5 0 100 10 5 5 0 000-10z"/></svg>
  )

  return (
    <div className="p-6 min-h-screen">
      <div className="max-w-6xl mx-auto">
        <header className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-semibold">{companyName} — Attendance Planner</h1>
            <p className="text-sm text-[color:var(--muted)]">Interactive calendar · Timetable · Holiday planner</p>
          </div>

          <div className="flex items-center gap-3">
            <div className="inline-flex items-center gap-2 rounded-md p-1 bg-[color:var(--card)] card-shadow">
              <button
                className={`px-3 py-2 rounded-md day-btn ${theme === 'company' ? 'ring-2 ring-[color:var(--accent)]' : ''}`}
                onClick={() => setTheme('company')}
                aria-pressed={theme === 'company'}
                title="Company theme"
              >
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-[color:var(--accent)] ring-1 ring-white" />
                  <div className="text-sm">Brand</div>
                </div>
              </button>
              <button
                className={`px-3 py-2 rounded-md day-btn ${theme === 'light' ? 'ring-2 ring-[color:var(--accent)]' : ''}`}
                onClick={() => setTheme('light')}
                aria-pressed={theme === 'light'}
                title="Light theme"
              >
                <SunIcon className="w-4 h-4" />
              </button>
              <button
                className={`px-3 py-2 rounded-md day-btn ${theme === 'dark' ? 'ring-2 ring-[color:var(--accent)]' : ''}`}
                onClick={() => setTheme('dark')}
                aria-pressed={theme === 'dark'}
                title="Dark theme"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"/></svg>
              </button>
            </div>

            <button onClick={() => { safeWrite('attendance.holidays', {}); safeWrite('attendance.required', {}); setHolidays({}); setRequiredMap({}); }} className="px-3 py-2 rounded-md bg-white/70 card-shadow">Clear All</button>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Main calendar */}
          <section className="col-span-1 lg:col-span-3 card p-4 rounded-2xl">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-3">
                <button onClick={prevMonth} className="p-2 rounded-md hover:bg-[color:var(--card)] day-btn">◀</button>
                <div className="text-lg font-medium month-anim">{monthLabel}</div>
                <button onClick={nextMonth} className="p-2 rounded-md hover:bg-[color:var(--card)] day-btn">▶</button>
                <div className="ml-4 text-sm text-[color:var(--muted)]">Classes this month: <strong>{monthlyClasses}</strong></div>
              </div>

              <div className="text-sm text-[color:var(--muted)] clamp-1">Tip: click a day to toggle Holiday. Holidays mark previous weekdays as required.</div>
            </div>

            <div className="grid grid-cols-7 text-center gap-1 text-xs font-medium text-[color:var(--muted)]">
              {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d => <div key={d}>{d}</div>)}
            </div>

            <div className="grid grid-cols-7 gap-2 mt-3">
              {grid.map(d => {
                const key = formatISODate(d)
                const isCurrentMonth = d.getMonth() === currentMonth.getMonth()
                const holiday = !!holidays[key]
                const required = !!requiredMap[key]
                const weekend = isWeekend(d)

                // timetable marker for this weekday
                const dow = d.getDay() // 0..6
                const classesToday = (timetable[dow] || []).length

                // visuals
                const base = isCurrentMonth ? '' : 'opacity-40'
                const holidayStyle = holiday ? 'bg-[color:var(--danger)]/10 border-[color:var(--danger)]/30' : required ? 'bg-[color:var(--success)]/10 border-[color:var(--success)]/30' : weekend ? 'bg-[color:var(--card)]/10' : 'bg-white'
                const ring = holiday ? 'ring-2 ring-[color:var(--danger)]/10' : required ? 'ring-1 ring-[color:var(--success)]/10' : 'hover:shadow-sm'

                return (
                  <button
                    key={key}
                    className={`p-2 rounded-lg border day-btn ${base} ${holidayStyle} ${ring} flex flex-col items-start justify-between min-h-[84px]`}
                    onClick={() => toggleHoliday(d)}
                    aria-pressed={holiday}
                    aria-label={`${holiday ? 'Holiday' : required ? 'Required attendance' : 'Day'} ${d.toDateString()}`}
                  >
                    <div className="w-full flex justify-between items-start">
                      <div className="text-sm font-semibold">{d.getDate()}</div>
                      {holiday && <div className="text-xs px-2 py-0.5 rounded-full bg-[color:var(--danger)]/20 text-[color:var(--danger)]">Holiday</div>}
                      {required && !holiday && <div className="text-xs px-2 py-0.5 rounded-full bg-[color:var(--success)]/20 text-[color:var(--success)]">Required</div>}
                    </div>

                    <div className="w-full flex items-center justify-between mt-2">
                      <div className="text-[10px] text-[color:var(--muted)]">{d.toLocaleDateString()}</div>

                      {/* timetable dot/pill */}
                      {classesToday > 0 && (
                        <div className="timetable-pill bg-[color:var(--accent)]/10 text-[color:var(--accent-strong)]">
                          {classesToday} class{classesToday>1?'es':''}
                        </div>
                      )}
                    </div>
                  </button>
                )
              })}
            </div>

            <div className="mt-4 flex flex-col md:flex-row items-start md:items-center gap-3">
              <div className="text-sm text-[color:var(--muted)]">Legend:</div>
              <div className="flex items-center gap-2"><span className="w-4 h-4 bg-[color:var(--danger)]/10 rounded block border-[color:var(--danger)]/30"></span> Holiday</div>
              <div className="flex items-center gap-2"><span className="w-4 h-4 bg-[color:var(--success)]/10 rounded block border-[color:var(--success)]/30"></span> Required if you want the holiday</div>
              <div className="flex items-center gap-2"><span className="w-4 h-4 bg-[color:var(--card)]/10 rounded block border-transparent"></span> Weekend</div>
            </div>

          </section>

          {/* Right sidebar: timetable & quick actions */}
          <aside className="card p-4 rounded-2xl space-y-4">
            <div>
              <h3 className="font-medium">Weekly Timetable</h3>
              <p className="text-sm text-[color:var(--muted)]">Add repeating classes — they show on each weekday in the calendar.</p>
            </div>

            <TimetableEditor
              timetable={timetable}
              onAdd={(weekday, subject, time) => addClassToWeekday(weekday, subject, time)}
              onRemove={(weekday, idx) => removeClassFromWeekday(weekday, idx)}
            />

            <div className="pt-2 border-t">
              <h4 className="font-medium">Monthly Summary</h4>
              <p className="text-sm text-[color:var(--muted)]">Holidays: <strong>{Object.keys(holidays).length}</strong></p>
              <p className="text-sm text-[color:var(--muted)]">Required marked: <strong>{Object.keys(requiredMap).length}</strong></p>
              <p className="text-sm text-[color:var(--muted)]">Scheduled classes this month: <strong>{monthlyClasses}</strong></p>
            </div>

            <div className="flex gap-2">
              <button onClick={() => { safeWrite('attendance.holidays', {}); safeWrite('attendance.required', {}); setHolidays({}); setRequiredMap({}); }} className="flex-1 px-3 py-2 rounded-md bg-[color:var(--accent)]/10">Clear Holidays</button>
              <button onClick={() => { const today = formatISODate(new Date()); setHolidays(h => ({ ...h, [today]: { createdAt: new Date().toISOString() } })); }} className="px-3 py-2 rounded-md bg-[color:var(--accent)] text-white">Add Today</button>
            </div>
          </aside>
        </div>
      </div>
    </div>
  )
}

/* ---------------- TimetableEditor component ---------------- */
function TimetableEditor({ timetable, onAdd, onRemove }) {
  const [weekday, setWeekday] = useState(1)
  const [subject, setSubject] = useState('')
  const [time, setTime] = useState('09:00')

  function submit(e) {
    e.preventDefault()
    if (!subject.trim()) return
    onAdd(Number(weekday), subject.trim(), time)
    setSubject('')
  }

  return (
    <div>
      <form onSubmit={submit} className="flex flex-col gap-2">
        <div className="flex gap-2">
          <select value={weekday} onChange={e => setWeekday(e.target.value)} className="flex-1 p-2 rounded border">
            <option value={1}>Monday</option>
            <option value={2}>Tuesday</option>
            <option value={3}>Wednesday</option>
            <option value={4}>Thursday</option>
            <option value={5}>Friday</option>
          </select>
          <input placeholder="Subject" value={subject} onChange={e => setSubject(e.target.value)} className="flex-2 p-2 rounded border" />
          <input type="time" value={time} onChange={e => setTime(e.target.value)} className="p-2 rounded border w-28" />
        </div>
        <div className="flex gap-2">
          <button type="submit" className="px-3 py-2 rounded-md bg-[color:var(--accent)] text-white">Add</button>
          <button type="button" onClick={() => { setSubject(''); setTime('09:00'); }} className="px-3 py-2 rounded-md border">Reset</button>
        </div>
      </form>

      <div className="mt-3">
        { [1,2,3,4,5].map(dow => (
          <div key={dow} className="mb-2">
            <div className="text-sm font-medium">{['Mon','Tue','Wed','Thu','Fri'][dow-1]}</div>
            <div className="mt-1 flex flex-col gap-1">
              { (timetable[dow] || []).length === 0 && <div className="text-xs text-[color:var(--muted)]">No classes</div>}
              { (timetable[dow] || []).map((c, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <div className="text-xs clamp-1">{c.time} — {c.subject}</div>
                  <button onClick={() => onRemove(dow, idx)} className="text-xs px-2 py-1 rounded bg-red-50 text-[color:var(--danger)]">Remove</button>
                </div>
              ))}
            </div>
          </div>
        )) }
      </div>
    </div>
  )
}
