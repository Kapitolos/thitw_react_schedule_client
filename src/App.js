import React, { useState } from 'react';
import './App.css';
import Navbar from './Navbar';
import Schedule from './Schedule';
import { startOfWeek, endOfWeek, format, addDays, isWithinInterval } from 'date-fns';

function App() {
    const [activePanel, setActivePanel] = useState(null);
    const [selectedStaff, setSelectedStaff] = useState(null);
    const [currentSchedule, setCurrentSchedule] = useState({}); // Define state here
    const [scheduleRefreshKey, setScheduleRefreshKey] = useState(0);
    const [startDate, setStartDate] = useState(() => {
        try {
            const stored = window.sessionStorage.getItem("schedule-week-start");
            if (stored) {
                const parsed = new Date(stored);
                if (!Number.isNaN(parsed.getTime())) {
                    return startOfWeek(parsed, { weekStartsOn: 1 });
                }
            }
        } catch (error) {
            // Fall back to this week if storage is unavailable.
        }
        return startOfWeek(new Date(), { weekStartsOn: 1 });
    });
        // At the beginning of the Schedule component, add a new state for restrictedSlots
const [restrictedSlots, setRestrictedSlots] = useState({});
const [staffData, setStaffData] = useState({});

    const selectPanel = (panel) => {
        setActivePanel(current => current === panel ? null : panel);
    };
    const handleDateChange = (date) => {
        const weekStart = startOfWeek(date, { weekStartsOn: 1 });
        setStartDate(weekStart);
        try {
            window.sessionStorage.setItem("schedule-week-start", weekStart.toISOString());
        } catch (error) {
            // Ignore storage failures and keep the in-memory week.
        }
    };
    const refreshSchedule = () => {
        setScheduleRefreshKey(key => key + 1);
    };

    const showStaffList = activePanel === "staff";
    const showShiftCounts = activePanel === "counts";
    const showVenues = activePanel === "venues";

    return (
        <div className={`App ${showStaffList ? "staff-list-open" : ""} ${showStaffList || showShiftCounts ? "panel-open" : ""}`}>
            <div className="app-chrome">
                <Navbar schedule={currentSchedule} startDate={startDate}
                  onDateChange={handleDateChange}
                  onSelectPanel={selectPanel}
                  onRefreshSchedule={refreshSchedule}
                  showShiftCounts={showShiftCounts}
                  showStaffList={showStaffList}
                  showVenues={showVenues}
                  onStaffClick={setSelectedStaff}
                  restrictedSlots={restrictedSlots}
                  setRestrictedSlots={setRestrictedSlots}
                  staffData={staffData}
                  setStaffData={setStaffData}
                />
            </div>
            <header className="App-header">
                <Schedule 
                currentSchedule={currentSchedule} 
                setCurrentSchedule={setCurrentSchedule}
                startDate={startDate}
                setStartDate={setStartDate}
                staffData={staffData}
                setStaffData={setStaffData}
                selectedStaff={selectedStaff}
                setSelectedStaff={setSelectedStaff}
                scheduleRefreshKey={scheduleRefreshKey}
                />
            </header>
        </div>
    );
}

export default App;
