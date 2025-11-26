// src/components/CalendarView.jsx
import React, { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

/* -------------------- Helpers -------------------- */
function formatISO(date) {
  return date.toISOString().split("T")[0];
}
function niceDateISO(iso) {
  const d = new Date(iso);
  return d.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short", year: "numeric" });
}
function startOfMonth(date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}
function addDays(d, n) {
  const nd = new Date(d);
  nd.setDate(nd.getDate() + n);
  nd.setHours(0,0,0,0);
  return nd;
}
function isWeekend(date) {
  const day = date.getDay();
  return day === 0 || day === 6;
}
function load(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}
function save(key, v) {
  try { localStorage.setItem(key, JSON.stringify(v)); } catch {}
}

/* -------------------- Standalone helper for required days calculation -------------------- */
function calculateRequiredDays(allHolidays, holidayDate, todayDate, saturdayFlag) {
  const out = [];
  let cursor = addDays(holidayDate, -1);
  while (true) {
    if (cursor < todayDate) break;
    const dow = cursor.getDay();
    if (dow === 0) break; // sunday always stop
    if (dow === 6 && !saturdayFlag) break; // saturday stop if off
    const k = formatISO(cursor);
    if (allHolidays[k]) break; // another holiday stops chain
    out.push(k);
    cursor = addDays(cursor, -1);
  }
  return out.reverse();
}

/* -------------------- Animations -------------------- */
const monthAnim = {
  enter: { x: 15, opacity: 0 },
  center: { x: 0, opacity: 1, transition: { type: "spring", stiffness: 250, damping: 25 } },
  exit: { x: -15, opacity: 0 }
};
const cellAnim = {
  hidden: { opacity: 0, scale: 0.95 },
  visible: i => ({ opacity: 1, scale: 1, transition: { delay: i * 0.01, type: 'spring', stiffness: 300, damping: 22 } }),
  tap: { scale: 0.98 }
};

/* -------------------- Component -------------------- */
export default function CalendarView() {
  const today = new Date(); 
  today.setHours(0,0,0,0);
  const now = new Date();
  const [month, setMonth] = useState(startOfMonth(now));

  // persistent states
  const [holidays, setHolidays] = useState(() => load("holidays", {}));
  const [required, setRequired] = useState(() => load("required", {}));
  const [timetable, setTimetable] = useState(() => load("timetable", { 1:[], 2:[], 3:[], 4:[], 5:[] }));
  const [saturdayClasses, setSaturdayClasses] = useState(() => load("saturdayClasses", false));

  useEffect(() => save("holidays", holidays), [holidays]);
  useEffect(() => save("required", required), [required]);
  useEffect(() => save("timetable", timetable), [timetable]);
  useEffect(() => save("saturdayClasses", saturdayClasses), [saturdayClasses]);

  // calendar grid (6x7)
  const grid = useMemo(() => {
    const start = startOfMonth(month);
    const first = start.getDay();
    const startGrid = addDays(start, -first);
    const days = [];
    for (let i=0;i<42;i++) days.push(addDays(startGrid, i));
    return days;
  }, [month]);

  /* -------------------- Holiday toggle -------------------- */
  function toggleHoliday(d) {
    const key = formatISO(d);
    const dow = d.getDay();
    
    if (dow === 0) {
      alert("Sundays are always off by default. No need to mark as a holiday.");
      return;
    }
    if (dow === 6 && !saturdayClasses) {
      alert("Saturday is currently set as off. Enable 'Saturday classes' in the sidebar to allow marking Saturdays.");
      return;
    }

    setHolidays(h => {
      const copy = { ...h };
      if (copy[key]) delete copy[key];
      else copy[key] = { createdAt: new Date().toISOString() };
      return copy;
    });
  }

  /* -------------------- Recompute Required Map -------------------- */
  useEffect(() => {
    const newReq = {};
    Object.keys(holidays).forEach(hk => {
      const hd = new Date(hk);
      let cursor = addDays(hd, -1);
      while (true) {
        const dow = cursor.getDay();
        if (dow === 0) break;
        if (dow === 6 && !saturdayClasses) break;
        const k = formatISO(cursor);
        if (holidays[k]) break;
        newReq[k] = true;
        cursor = addDays(cursor, -1);
      }
    });
    setRequired(newReq);
  }, [holidays, saturdayClasses]);

  /* -------------------- Required from today for upcoming holidays -------------------- */
  const requiredFromTodayByHoliday = useMemo(() => {
    const out = {};
    const upcoming = Object.keys(holidays)
      .map(s => new Date(s))
      .filter(d => d >= today)
      .sort((a,b) => a - b);
    
    upcoming.forEach(hd => {
      const list = calculateRequiredDays(holidays, hd, today, saturdayClasses);
      if (list.length) out[formatISO(hd)] = list;
    });
    return out;
  }, [holidays, saturdayClasses]);

  // flatten unique list for compact summary
  const requiredDatesFromTodayUnique = useMemo(() => {
    const s = new Set();
    Object.values(requiredFromTodayByHoliday).forEach(arr => arr.forEach(d => s.add(d)));
    return Array.from(s).sort();
  }, [requiredFromTodayByHoliday]);

  /* -------------------- Timetable helpers -------------------- */
  function classesOnDay(d) {
    const dow = d.getDay();
    if (dow === 6 || dow === 0) return 0;
    return (timetable[dow] || []).length;
  }

  /* -------------------- UI helpers -------------------- */
  const monthLabel = `${month.toLocaleString(undefined, { month: 'long' })} ${month.getFullYear()}`;
  
  const addTodayHoliday = () => {
    if (today.getDay() === 0) { 
      alert("Today is Sunday (off)."); 
      return; 
    }
    if (today.getDay() === 6 && !saturdayClasses) { 
      alert("Saturday is currently off. Enable Saturday classes to add holiday."); 
      return; 
    }
    const k = formatISO(today);
    setHolidays(h => ({ ...h, [k]: { createdAt: new Date().toISOString() } }));
  };
  
  const clearHolidays = () => { 
    if (!confirm("Clear all planned holidays?")) return; 
    setHolidays({}); 
    setRequired({}); 
  };

  /* -------------------- Render -------------------- */
  return (
    <div className="p-4 w-full max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-4 gap-4 flex-wrap">
        <motion.h2
          key={monthLabel}
          variants={monthAnim}
          initial="enter"
          animate="center"
          exit="exit"
          className="text-2xl font-semibold"
        >
          {monthLabel}
        </motion.h2>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="text-sm text-gray-600">
            Planned Holiday: <span className="px-2 rounded bg-red-100 text-red-700 ml-1">Red</span>
          </div>
          <div className="text-sm text-gray-600">
            Must Attend: <span className="px-2 rounded bg-green-100 text-green-700 ml-1">Green</span>
          </div>

          <button onClick={() => setMonth(startOfMonth(addDays(month, -32)))} className="px-3 py-2 bg-gray-100 rounded-md hover:bg-gray-200">
            ◀
          </button>
          <button onClick={() => setMonth(startOfMonth(addDays(month, 32)))} className="px-3 py-2 bg-gray-100 rounded-md hover:bg-gray-200">
            ▶
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Calendar */}
        <section className="lg:col-span-3">
          <div className="grid grid-cols-7 text-center font-medium text-gray-600 text-sm mb-2">
            {["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].map(d => <div key={d}>{d}</div>)}
          </div>

          <div className="grid grid-cols-7 gap-2">
            {grid.map((d, i) => {
              const key = formatISO(d);
              const isCurrentMonth = d.getMonth() === month.getMonth();
              const isHoliday = !!holidays[key];
              const isReq = !!required[key];
              const dow = d.getDay();
              const weekend = dow === 0 || dow === 6;
              const classesToday = classesOnDay(d);

              const bgClass = isHoliday 
                ? "bg-red-100 border-red-200" 
                : isReq 
                ? "bg-green-100 border-green-200" 
                : weekend 
                ? "bg-gray-50" 
                : "bg-white";

              const clickable = !(dow === 0) && !(dow === 6 && !saturdayClasses);

              return (
                <motion.button
                  key={key}
                  variants={cellAnim}
                  initial="hidden"
                  animate="visible"
                  custom={i}
                  whileTap="tap"
                  onClick={() => { 
                    if (clickable) {
                      toggleHoliday(d);
                    } else {
                      if (dow === 0) alert("Sunday is off by default.");
                      else if (dow === 6) alert("Saturday is off by default — enable Saturday classes to toggle.");
                    }
                  }}
                  className={`p-2 rounded-lg border flex flex-col justify-between min-h-[84px] transition-colors ${bgClass} ${isCurrentMonth ? '' : 'opacity-40'} ${clickable ? 'hover:shadow-md cursor-pointer' : 'cursor-not-allowed'}`}
                  title={isHoliday ? "Planned Holiday" : isReq ? "Must Attend" : (weekend ? (dow === 0 ? "Sunday (off)" : "Saturday (off by default)") : "Click to plan holiday")}
                  aria-pressed={isHoliday}
                >
                  <div className="flex justify-between items-start w-full gap-2">
                    <div className="text-sm font-semibold">{d.getDate()}</div>

                    <div className="flex items-center gap-1 flex-wrap">
                      {dow === 0 && <span className="text-xs px-2 py-0.5 rounded-full bg-gray-200 text-gray-700">Weekend</span>}
                      {dow === 6 && <span className="text-xs px-2 py-0.5 rounded-full bg-gray-200 text-gray-700">{saturdayClasses ? "Sat (class)" : "Weekend"}</span>}
                      {isHoliday && <span className="text-xs px-2 py-0.5 rounded-full bg-red-300 text-red-800">Holiday</span>}
                      {isReq && !isHoliday && <span className="text-xs px-2 py-0.5 rounded-full bg-green-300 text-green-800">Required</span>}
                    </div>
                  </div>

                  <div className="flex items-center justify-between mt-2 w-full">
                    <div className="text-[10px] text-gray-500">{d.toLocaleDateString()}</div>
                    {classesToday > 0 && (
                      <div className="text-[10px] px-2 py-1 bg-blue-100 text-blue-800 rounded">
                        {classesToday} class{classesToday > 1 ? 'es' : ''}
                      </div>
                    )}
                  </div>
                </motion.button>
              );
            })}
          </div>
        </section>

        {/* Sidebar */}
        <aside className="card p-4 rounded-2xl">
          <div className="mb-3">
            <h3 className="font-medium">Settings & Summary</h3>
            <p className="text-sm text-gray-600">
              Sundays are always off. Saturdays are off by default but you can enable Saturday classes below.
            </p>
          </div>

          <div className="mb-3">
            <label className="flex items-center gap-2 cursor-pointer">
              <input 
                type="checkbox" 
                checked={saturdayClasses} 
                onChange={e => setSaturdayClasses(e.target.checked)} 
                className="cursor-pointer"
              />
              <span className="text-sm">Saturday classes (treat Sat like a weekday)</span>
            </label>
          </div>

          <div className="mb-3">
            <h4 className="font-medium">Upcoming Planned Holidays</h4>
            <p className="text-sm text-gray-500">
              Only future planned holidays are listed here; click any date to plan.
            </p>
          </div>

          <div className="space-y-3 mb-3 max-h-48 overflow-auto">
            {Object.keys(holidays)
              .map(s => new Date(s))
              .filter(d => d >= today)
              .sort((a, b) => a - b)
              .map(d => {
                const hk = formatISO(d);
                const reqs = calculateRequiredDays(holidays, d, today, saturdayClasses);
                
                return (
                  <div key={hk} className="p-2 rounded border bg-white">
                    <div className="flex justify-between items-center">
                      <div className="text-sm font-medium">{niceDateISO(hk)}</div>
                      <div className="text-xs px-2 py-0.5 rounded bg-red-200 text-red-800">Holiday</div>
                    </div>

                    {reqs.length === 0 ? (
                      <div className="text-xs text-gray-500 mt-1">
                        No required classes from today.
                      </div>
                    ) : (
                      <div className="text-xs mt-2">
                        Must attend <strong>{reqs.length}</strong> day{reqs.length > 1 ? 's' : ''}:
                        <div className="mt-1 flex flex-wrap gap-1">
                          {reqs.map(r => (
                            <div key={r} className="text-[11px] px-2 py-1 bg-green-100 text-green-800 rounded">
                              {niceDateISO(r)}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            }

            {Object.keys(holidays).filter(s => new Date(s) >= today).length === 0 && (
              <div className="text-sm text-gray-500">No upcoming planned holidays.</div>
            )}
          </div>

          <hr className="my-2" />

          <div className="mb-3">
            <div className="text-sm text-gray-600">
              Total required class-days from today (for all upcoming holidays):
            </div>
            <div className="text-lg font-semibold">{requiredDatesFromTodayUnique.length}</div>
            {requiredDatesFromTodayUnique.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1 max-h-32 overflow-auto">
                {requiredDatesFromTodayUnique.map(d => (
                  <div key={d} className="text-xs px-2 py-1 bg-green-100 text-green-800 rounded">
                    {niceDateISO(d)}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex gap-2 mt-3">
            <button 
              onClick={addTodayHoliday} 
              className="flex-1 px-3 py-2 rounded-md bg-red-600 text-white hover:bg-red-700 transition-colors"
            >
              Plan Holiday Today
            </button>
            <button 
              onClick={clearHolidays} 
              className="px-3 py-2 rounded-md border hover:bg-gray-50 transition-colors"
            >
              Clear
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}