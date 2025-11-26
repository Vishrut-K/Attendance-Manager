import React, { useContext } from 'react';
import { SubjectsContext } from '../context/SubjectsContext';
import { calcPercentage } from '../utils/attendanceLogic';

export default function Dashboard(){
  const { state } = useContext(SubjectsContext);
  const subjects = Object.values(state.subjects);

  return (
    <div className='space-y-6'>
      <h2 className='text-2xl font-bold'>Dashboard</h2>

      <div className='grid md:grid-cols-2 gap-4'>
        {subjects.map(sub => {
          const perc = calcPercentage(sub).toFixed(2);
          const mlRemaining = (Number(sub.ml_approved||0) - Number(sub.ml_used||0));
          return (
            <div key={sub.id} className='p-4 bg-white dark:bg-gray-800 rounded shadow'>
              <div className='flex justify-between items-start'>
                <div>
                  <h3 className='font-semibold text-lg'>{sub.name}</h3>
                  <div className='text-sm text-gray-500'>{sub.id}</div>
                </div>
                <div className='text-right'>
                  <div className='text-xl font-bold'>{perc}%</div>
                  <div className='text-sm text-gray-400'>Current %</div>
                </div>
              </div>

              <div className='mt-4 grid grid-cols-2 gap-2 text-sm'>
                <div><b>Delivered:</b> {sub.delivered}</div>
                <div><b>Attended:</b> {sub.attended}</div>
                <div><b>Absent:</b> {sub.absent}</div>
                <div><b>DL used:</b> {sub.dl_used}</div>
                <div><b>ML used:</b> {sub.ml_used}</div>
                <div><b>ML remaining:</b> {mlRemaining}</div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
