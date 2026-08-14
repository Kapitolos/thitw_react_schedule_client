import React, { useState, useEffect } from 'react';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import { format, addDays } from 'date-fns';
import axios from 'axios';
import RestrictedSlotsEditor from './RestrictedSlotsEditor';
import StaffShiftSummary from './StaffShiftSummary';
import StaffList from './stafflist';
import StaffBoard from './StaffBoard';



const Navbar = ({ onSelectPanel, onRefreshSchedule, onManualSchedule, showStaffList, showShiftCounts, showVenues, showStaffBoard, showManualMode, onStaffClick, onDateChange, schedule, startDate, restrictedSlots, setRestrictedSlots, staffData, setStaffData } ) => {
    const daysOfWeek = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
    const [menuOpen, setMenuOpen] = useState(false);

    const [localRestrictedSlots, setLocalRestrictedSlots] = useState({});

    useEffect(() => {
        fetch(`${process.env.REACT_APP_API_URL}/staff-availability`)
            .then(response => response.json())
            .then(data => {
                setStaffData(data);
                // console.log('Fetched staff data:', data);
            })
            .catch(error => {
                console.error("Error fetching staff availability data:", error);
            });

        axios.get(`${process.env.REACT_APP_API_URL}/restricted-slots`)
            .then(response => {
                // Set the restricted slots state with the fetched data
                // Adjust your state structure accordingly
                setRestrictedSlots(response.data);
            })
            .catch(error => {
                console.error("Error fetching restricted slots:", error);
            });
    }, []);
    
    // Function to update restricted slots on the server
const updateRestrictedSlots = (updatedSlots) => {
    axios.post(`${process.env.REACT_APP_API_URL}/restricted-slots`, updatedSlots)
      .then(response => {
        if (response.data.success) {
          setRestrictedSlots(updatedSlots); // Update state with new slots
        }
      })
      .catch(error => {
        console.error("Error updating restricted slots:", error);
      });
  };
    
    
    
    useEffect(() => {
        axios.get(`${process.env.REACT_APP_API_URL}/restricted-slots`)
            .then(response => {
                setLocalRestrictedSlots(response.data);
            })
            .catch(error => {
                console.error("Error fetching restricted slots:", error);
            });
    }, []);

    const handleToggleDay = (slot, day) => {
        const updatedSlots = { ...localRestrictedSlots };
        if (updatedSlots[slot] && updatedSlots[slot].includes(day)) {
            updatedSlots[slot] = updatedSlots[slot].filter(d => d !== day);
        } else {
            updatedSlots[slot] = [...(updatedSlots[slot] || []), day];
        }
        setLocalRestrictedSlots(updatedSlots);

        // Send update to server immediately
        axios.post(`${process.env.REACT_APP_API_URL}/restricted-slots`, updatedSlots)
            .then(response => {
                if (response.data.success) {
                    console.log('Restricted slots updated successfully!');
                }
            })
            .catch(error => {
                console.error("Error updating restricted slots:", error);
            }
            );
        };




    // Start of save Schedule Button Code
    const getWeekDates = (startDate) => {
        return daysOfWeek.map((day, index) => format(addDays(new Date(startDate), index), 'EEEE MM/dd/yyyy'));
    };

    const downloadSchedule = (formattedStartDate) => {
        // Updated to include the startDate in the request
        const downloadUrl = `${process.env.REACT_APP_API_URL}/download-schedule?date=${formattedStartDate}`;
    
        window.location.href = downloadUrl; // Directly navigate to trigger the download
    };

    const postSchedule = (scheduleData) => {
        const weekDates = getWeekDates(startDate);
        const formattedData = {
            dates: weekDates,
            scheduleData: schedule
        };

        fetch(`${process.env.REACT_APP_API_URL}/save-schedule`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(formattedData),
        })
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                const formattedStartDate = format(new Date(startDate), 'yyyy-MM-dd');
                downloadSchedule(formattedStartDate); // Pass the formatted date to downloadSchedule
            } else {
                throw new Error('Schedule was not saved successfully.');
            }
        })
        .catch((error) => {
            console.error('Error:', error);
        });
    };

    const saveSchedule = () => {
        postSchedule(schedule); // Trigger posting the schedule
    };

        // Function to handle button click
        const handleButtonClick = (buttonName) => {
            if (buttonName === 'toggleStaffList') {
                onSelectPanel('staff');
            } else if (buttonName === 'toggleShiftCounts') {
                onSelectPanel('counts');
            } else if (buttonName === 'saveSchedule') {
                onSelectPanel(null);
                saveSchedule();
            } else if (buttonName === 'refreshSchedule') {
                onSelectPanel(null);
                onRefreshSchedule();
            } else if (buttonName === 'manualSchedule') {
                onManualSchedule();
            } else if (buttonName === 'toggleRestrictedSlotsEditor') {
                onSelectPanel('venues');
            } else if (buttonName === 'toggleStaffBoard') {
                onSelectPanel('board');
            }
        };


    return (
        <div className="navbar">
            <div className={`navbar-menu ${menuOpen ? "open" : ""}`}>
                <button
                    type="button"
                    className={`navbarButton navbar-menu-toggle ${menuOpen ? "active" : ""}`}
                    onClick={() => setMenuOpen(open => !open)}
                    aria-expanded={menuOpen}
                    aria-label="Settings"
                    title="Settings"
                >
                    <svg className="settings-gear" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                        <path d="M19.14 12.94c.04-.31.06-.63.06-.94s-.02-.63-.06-.94l2.03-1.58a.5.5 0 0 0 .12-.64l-1.92-3.32a.5.5 0 0 0-.6-.22l-2.39.96a7.03 7.03 0 0 0-1.63-.94l-.36-2.54A.5.5 0 0 0 13.9 2h-3.8a.5.5 0 0 0-.49.42l-.36 2.54c-.59.22-1.14.54-1.63.94l-2.39-.96a.5.5 0 0 0-.6.22L2.81 8.48a.5.5 0 0 0 .12.64L4.96 10.7c-.04.31-.06.63-.06.94s.02.63.06.94L2.93 14.16a.5.5 0 0 0-.12.64l1.92 3.32c.14.24.43.34.69.22l2.39-.96c.49.4 1.04.72 1.63.94l.36 2.54c.05.24.26.42.49.42h3.8c.24 0 .44-.18.49-.42l.36-2.54c.59-.22 1.14-.54 1.63-.94l2.39.96c.26.12.55.02.69-.22l1.92-3.32a.5.5 0 0 0-.12-.64l-2.03-1.58zM12 15.5A3.5 3.5 0 1 1 12 8.5a3.5 3.5 0 0 1 0 7z" />
                    </svg>
                </button>
                <div className="navbar-menu-items">
                    <div className="navbar-menu-tabs">
                        <button className={`navbarButton ${showStaffList ? 'active' : ''}`} onClick={() => handleButtonClick('toggleStaffList')}>
                            <span className="nav-label-full">Staff List</span>
                            <span className="nav-label-short">Staff</span>
                        </button>
                        <button className={`navbarButton ${showShiftCounts ? 'active' : ''}`} onClick={() => handleButtonClick('toggleShiftCounts')}>
                            <span className="nav-label-full">Shift Counts</span>
                            <span className="nav-label-short">Counts</span>
                        </button>
                        <button className={`navbarButton ${showStaffBoard ? 'active' : ''}`} onClick={() => handleButtonClick('toggleStaffBoard')}>
                            <span className="nav-label-full">Staff Board</span>
                            <span className="nav-label-short">Board</span>
                        </button>
                        <button className={`navbarButton ${showVenues ? 'active' : ''}`} onClick={() => handleButtonClick('toggleRestrictedSlotsEditor')}>
                            <span className="nav-label-full">Active Venues</span>
                            <span className="nav-label-short">Venues</span>
                        </button>
                        <button className={`navbarButton`} onClick={() => handleButtonClick('refreshSchedule')}>
                            <span className="nav-label-full">Refresh Schedule</span>
                            <span className="nav-label-short">Refresh</span>
                        </button>
                        <button className={`navbarButton ${showManualMode ? 'active' : ''}`} onClick={() => handleButtonClick('manualSchedule')}>
                            <span className="nav-label-full">Manual Entry</span>
                            <span className="nav-label-short">Manual</span>
                        </button>
                        <button className={`navbarButton`} onClick={() => handleButtonClick('saveSchedule')}>
                            <span className="nav-label-full">Save Schedule</span>
                            <span className="nav-label-short">Save</span>
                        </button>
                    </div>
                    {(showStaffList || showShiftCounts) && (
                        <div className="navbar-menu-panel">
                            {showStaffList && (
                                <StaffList
                                    staffData={staffData}
                                    setStaffData={setStaffData}
                                />
                            )}
                            {showShiftCounts && (
                                <StaffShiftSummary
                                    schedule={schedule}
                                    staffData={staffData}
                                    onStaffClick={onStaffClick}
                                    isOpen={showShiftCounts}
                                />
                            )}
                        </div>
                    )}
                </div>
            </div>
            <div className="navbar-calendar" id="datepicker">
                <p className="week-label">Week of {format(startDate, "MMM d, yyyy")}</p>
                <DatePicker
                    selected={startDate}
                    onChange={onDateChange}
                    withPortal
                    dateFormat="MMM d, yyyy"
                />
            </div>

            {/* Conditionally render the RestrictedSlotsEditor */}
            {showVenues && (
                <RestrictedSlotsEditor
                    restrictedSlots={restrictedSlots}
                    onUpdateRestrictedSlots={updateRestrictedSlots}
                    onClose={() => onSelectPanel(null)}
                />
            )}
            {showStaffBoard && (
                <StaffBoard
                    staffData={staffData}
                    onClose={() => onSelectPanel(null)}
                />
            )}
        </div>
    );
            
};

export default Navbar;
