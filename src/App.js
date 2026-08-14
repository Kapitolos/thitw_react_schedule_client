import React, { useState } from 'react';
import './App.css';
import Navbar from './Navbar';
import Schedule from './Schedule';
import { startOfWeek, endOfWeek, format, addDays, isWithinInterval } from 'date-fns';

function scheduleHasProgress(schedule) {
    return Object.values(schedule || {}).some(row =>
        Object.values(row || {}).some(value => Boolean(value))
    );
}

function App() {
    const [activePanel, setActivePanel] = useState(null);
    const [selectedStaff, setSelectedStaff] = useState(null);
    const [currentSchedule, setCurrentSchedule] = useState({}); // Define state here
    const [scheduleRefreshKey, setScheduleRefreshKey] = useState(0);
    const [scheduleFillMode, setScheduleFillMode] = useState("auto");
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
const [pendingRebuild, setPendingRebuild] = useState(null);

    const selectPanel = (panel) => {
        setActivePanel(current => current === panel ? null : panel);
    };

    const applyDateChange = (date) => {
        const weekStart = startOfWeek(date, { weekStartsOn: 1 });
        setStartDate(weekStart);
        try {
            window.sessionStorage.setItem("schedule-week-start", weekStart.toISOString());
        } catch (error) {
            // Ignore storage failures and keep the in-memory week.
        }
    };

    const applyRefresh = () => {
        setScheduleFillMode("auto");
        setScheduleRefreshKey(key => key + 1);
        setActivePanel(null);
    };

    const applyManual = () => {
        setScheduleFillMode("manual");
        setScheduleRefreshKey(key => key + 1);
        setActivePanel(null);
    };

    const shouldConfirmManualLoss = () => (
        scheduleFillMode === "manual" && scheduleHasProgress(currentSchedule)
    );

    const handleDateChange = (date) => {
        const weekStart = startOfWeek(date, { weekStartsOn: 1 });
        if (weekStart.getTime() === startDate.getTime()) {
            return;
        }
        if (shouldConfirmManualLoss()) {
            setPendingRebuild({ type: "week", date });
            return;
        }
        applyDateChange(date);
    };

    const refreshSchedule = () => {
        if (shouldConfirmManualLoss()) {
            setPendingRebuild({ type: "refresh" });
            return;
        }
        applyRefresh();
    };

    const startManualSchedule = () => {
        if (shouldConfirmManualLoss()) {
            setPendingRebuild({ type: "manual" });
            return;
        }
        applyManual();
    };

    const confirmPendingRebuild = () => {
        const pending = pendingRebuild;
        setPendingRebuild(null);
        if (!pending) {
            return;
        }
        if (pending.type === "week") {
            applyDateChange(pending.date);
            return;
        }
        if (pending.type === "refresh") {
            applyRefresh();
            return;
        }
        applyManual();
    };

    const rebuildPrompt = pendingRebuild?.type === "refresh"
        ? "Refreshing will replace your manual schedule. Continue?"
        : pendingRebuild?.type === "week"
            ? "Changing weeks will clear your manual schedule. Continue?"
            : "This will clear the schedule you have been filling in. Continue?";

    const showStaffList = activePanel === "staff";
    const showShiftCounts = activePanel === "counts";
    const showVenues = activePanel === "venues";
    const showStaffBoard = activePanel === "board";

    return (
        <div className={`App ${showStaffList ? "staff-list-open" : ""} ${showStaffList || showShiftCounts ? "panel-open" : ""}`}>
            <div className="app-chrome">
                <Navbar schedule={currentSchedule} startDate={startDate}
                  onDateChange={handleDateChange}
                  onSelectPanel={selectPanel}
                  onRefreshSchedule={refreshSchedule}
                  onManualSchedule={startManualSchedule}
                  showShiftCounts={showShiftCounts}
                  showStaffList={showStaffList}
                  showVenues={showVenues}
                  showStaffBoard={showStaffBoard}
                  showManualMode={scheduleFillMode === "manual"}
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
                scheduleFillMode={scheduleFillMode}
                />
            </header>
            {pendingRebuild && (
                <div className="assignment-confirm-overlay rebuild-confirm-overlay">
                    <div className="assignment-confirm" role="dialog" aria-modal="true">
                        <p>{rebuildPrompt}</p>
                        <div className="assignment-confirm-actions">
                            <button type="button" onClick={() => setPendingRebuild(null)}>
                                Cancel
                            </button>
                            <button
                                type="button"
                                className="assignment-confirm-add"
                                onClick={confirmPendingRebuild}
                            >
                                Continue
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default App;
