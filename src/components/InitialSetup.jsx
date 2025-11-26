import React, { useContext } from 'react';
import { SubjectsContext } from '../context/SubjectsContext';

export default function InitialSetup(){
  const { state, updateSubject } = useContext(SubjectsContext);
  const subjects = Object.values(state.subjects);

  return (
    <div className='space-y-4'>
      <h2 className='text-lg font-semibold'>Initial Manual Entry</h2>
      <p className='text-sm text-gray-500'>Enter delivered, attended, DL used, ML approved, ML used for each subject.</p>

      <div className='grid md:grid-cols-2 gap-4'>
        {subjects.map(sub => (
          <div key={sub.id} className='p-4 bg-white dark:bg-gray-800 rounded shadow'>
            <h3 className='font-semibold'>{sub.name} ({sub.id})</h3>

            <label className='block mt-2'>
              Delivered
              <input type='number' defaultValue={sub.delivered} onBlur={(e)=>updateSubject(sub.id,{delivered: Number(e.target.value)})}
                className='w-full mt-1 p-2 rounded border' />
            </label>

            <label className='block mt-2'>
              Attended (without DL)
              <input type='number' defaultValue={sub.attended} onBlur={(e)=>updateSubject(sub.id,{attended: Number(e.target.value)})}
                className='w-full mt-1 p-2 rounded border' />
            </label>

            <label className='block mt-2'>
              Absent
              <input type='number' defaultValue={sub.absent} onBlur={(e)=>updateSubject(sub.id,{absent: Number(e.target.value)})}
                className='w-full mt-1 p-2 rounded border' />
            </label>

            <label className='block mt-2'>
              DL used
              <input type='number' defaultValue={sub.dl_used} onBlur={(e)=>updateSubject(sub.id,{dl_used: Number(e.target.value)})}
                className='w-full mt-1 p-2 rounded border' />
            </label>

            <label className='block mt-2'>
              ML approved
              <input type='number' defaultValue={sub.ml_approved} onBlur={(e)=>updateSubject(sub.id,{ml_approved: Number(e.target.value)})}
                className='w-full mt-1 p-2 rounded border' />
            </label>

            <label className='block mt-2'>
              ML used
              <input type='number' defaultValue={sub.ml_used} onBlur={(e)=>updateSubject(sub.id,{ml_used: Number(e.target.value)})}
                className='w-full mt-1 p-2 rounded border' />
            </label>
          </div>
        ))}
      </div>

      <p className='text-sm text-gray-400'>Changes auto-saved in localStorage.</p>
    </div>
  );
}
