import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './index.css'

const savedTheme = localStorage.getItem("attendance.theme") || "light";
document.documentElement.classList.remove("dark", "company");
if (savedTheme === "dark") document.documentElement.classList.add("dark");
if (savedTheme === "company") document.documentElement.classList.add("company");

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
