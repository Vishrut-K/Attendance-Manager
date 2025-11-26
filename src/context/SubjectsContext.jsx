import React, { createContext, useState, useEffect } from 'react';
import { autoApplyML } from '../utils/attendanceLogic';

const INITIAL = {
  subjects: {
    OOSE: {
      id: 'OOSE',
      name: 'Object Oriented Software Engineering',
      delivered: 58,
      attended: 41,
      absent: 17,
      dl_used: 1,
      ml_approved: 2,
      ml_used: 2,
      timetable: []
    },
    DS: {
      id: 'DS',
      name: 'Data Structures',
      delivered: 182,
      attended: 132,
      absent: 50,
      dl_used: 2,
      ml_approved: 10,
      ml_used: 3,
      timetable: []
    },
    IOT: {
      id: 'IOT',
      name: 'Embedded Systems and IOT',
      delivered: 89,
      attended: 70,
      absent: 19,
      dl_used: 1,
      ml_approved: 2,
      ml_used: 0,
      timetable: []
    },
    DBMS: {
      id: 'DBMS',
      name: 'Database Management System',
      delivered: 70,
      attended: 52,
      absent: 18,
      dl_used: 0,
      ml_approved: 4,
      ml_used: 1,
      timetable: []
    }
  },
  holidays: []
};

export const SubjectsContext = createContext();

export function SubjectsProvider({ children }) {
  const [state, setState] = useState(() => {
    const saved = localStorage.getItem('attendance_state');
    return saved ? JSON.parse(saved) : INITIAL;
  });

  useEffect(() => {
    const s = JSON.parse(JSON.stringify(state));
    Object.values(s.subjects).forEach((sub) => autoApplyML(sub));
    setState(s);
    // eslint-disable-next-line
  }, []);

  useEffect(() => {
    localStorage.setItem('attendance_state', JSON.stringify(state));
  }, [state]);

  const updateSubject = (id, updates) => {
    setState((prev) => ({
      ...prev,
      subjects: {
        ...prev.subjects,
        [id]: { ...prev.subjects[id], ...updates },
      },
    }));
  };

  const addHoliday = (holiday) => {
    setState((prev) => ({ ...prev, holidays: [...prev.holidays, holiday] }));
  };
  const removeHoliday = (dateStr) => {
    setState((prev) => ({
      ...prev,
      holidays: prev.holidays.filter(h => h.date !== dateStr)
    }));
  };

  return (
    <SubjectsContext.Provider value={{ state, updateSubject, addHoliday, removeHoliday }}>
      {children}
    </SubjectsContext.Provider>
  );
}
