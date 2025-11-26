import React, { useEffect, useState } from 'react';

export default function ThemeToggle(){
  const [theme, setTheme] = useState(localStorage.getItem('theme') || 'light');

  useEffect(() => {
    if (theme === 'dark') document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
    localStorage.setItem('theme', theme);
  }, [theme]);

  return (
    <button onClick={()=>setTheme(theme === 'dark' ? 'light' : 'dark')}
      className='px-3 py-1 rounded bg-gray-100 dark:bg-gray-700'>
      {theme === 'dark' ? 'Light' : 'Dark'}
    </button>
  );
}
