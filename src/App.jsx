// src/App.jsx
import React from "react";
import Dashboard from "./components/Dashboard";
import CalendarView from "./components/CalendarView";
import InitialSetup from "./components/InitialSetup";
import AttendanceModal from "./components/AttendanceModal";

export default function App() {
  return (
    <div className="p-4 min-h-screen bg-gray-50">
      {/* Change this to whatever screen you want to show */}
      <CalendarView />
      {/* <Dashboard /> */}
      {/* <InitialSetup /> */}
      {/* <AttendanceModal /> */}
    </div>
  );
}
