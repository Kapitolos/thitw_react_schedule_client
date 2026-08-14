import React, { useState, useEffect } from 'react';
import DatePicker from 'react-datepicker'; // Assuming you're using react-datepicker
import 'react-datepicker/dist/react-datepicker.css'; // Don't forget the CSS for the DatePicker
import { startOfWeek, endOfWeek, format, addDays, isWithinInterval } from 'date-fns';
import StaffShiftSummary from './StaffShiftSummary';  // Adjust path accordingly
import SaveScheduleButton from './SaveScheduleButton';  // Adjust path accordingly
import RestrictedSlotsEditor from './RestrictedSlotsEditor';
import axios from 'axios';
import { DragDropContext, Droppable, Draggable } from 'react-beautiful-dnd';

// Function to reorder the staff in the schedule
const reorder = (schedule, source, destination) => {
    const current = [...(schedule[source.droppableId][source.index] || [])];
    const next = [...(schedule[destination.droppableId][destination.index] || [])];
    const target = current[source.index];
  
    // Move the staff member from the source slot to the destination slot
    schedule[source.droppableId].splice(source.index, 1);
    schedule[destination.droppableId].splice(destination.index, 0, target);
  
    return schedule;
  };


function Schedule({ currentSchedule, setCurrentSchedule, startDate, setStartDate, staffData, setStaffData }) {
    const [selectedStaff, setSelectedStaff] = useState(null);
    const [compactLayout, setCompactLayout] = useState(
        typeof window !== "undefined" && window.matchMedia("(max-width: 1100px)").matches
    );
    const daysOfWeek = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
    const slots = ["Lunch1", "Lunch2","Lunch3", "L Runner 1", "L Runner 2", "Bothams1", "Bothams2", "Bothams3", "Bothams4", "Hole1", "Hole2","Runner 1", "Runner 2", "Runner 3"];

    // At the beginning of the Schedule component, add a new state for restrictedSlots
const [restrictedSlots, setRestrictedSlots] = useState({});

    // State to manage the visibility of the RestrictedSlotsEditor
    const [showRestrictedSlotsEditor, setShowRestrictedSlotsEditor] = useState(false);

    // Toggle function
    const toggleRestrictedSlotsEditor = () => {
        setShowRestrictedSlotsEditor(prevState => !prevState);
    };



    const areEnoughShiftsAvailable = () => {
        const totalShifts = slots.length * daysOfWeek.length;
        const totalMaxShifts = Object.values(staffData).reduce((acc, staff) => acc + staff.max_shifts, 0);
        return totalMaxShifts <= totalShifts;
    };
      const onDragEnd = (result) => {
    const { source, destination } = result;

    // dropped outside the list
    if (!destination) {
      return;
    }

    const updatedSchedule = reorder(
      currentSchedule,
      source,
      destination
    );

    setCurrentSchedule(updatedSchedule);
  };

    const shouldHighlight = (staffName) => Boolean(staffName) && staffName !== "BEN" && selectedStaff === staffName;

    const handleStaffCellClick = (staffName) => {
        if (!staffName || staffName === "BEN") {
            return;
        }
        setSelectedStaff(staffName);
    };

    useEffect(() => {
        const clearHighlightOnOutsideClick = (event) => {
            if (!event.target.closest("[data-staff-select]")) {
                setSelectedStaff(null);
            }
        };

        document.addEventListener("click", clearHighlightOnOutsideClick);
        return () => document.removeEventListener("click", clearHighlightOnOutsideClick);
    }, []);

    useEffect(() => {
        const media = window.matchMedia("(max-width: 1100px)");
        const onChange = (event) => setCompactLayout(event.matches);
        if (media.addEventListener) {
            media.addEventListener("change", onChange);
            return () => media.removeEventListener("change", onChange);
        }
        media.addListener(onChange);
        return () => media.removeListener(onChange);
    }, []);
    


    const handleDateChange = (date) => {
        // Check if selected date is within the current week
        const start = startOfWeek(startDate, { weekStartsOn: 1 });
        const end = endOfWeek(startDate, { weekStartsOn: 1 });
        
        if (!isWithinInterval(date, { start, end })) {
            setStartDate(startOfWeek(date, { weekStartsOn: 1 }));
        }
    };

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

const isStaffAvailable = (staff, venue, shift, day) => {
    // Initial check for staff data existence
    if (!staffData[staff]) {
        console.log(`Staff data for ${staff} does not exist.`);
        return false;
    }
    
    // Check for venue existence in staff data
    if (!staffData[staff][venue]) {
        console.log(`Venue data for ${staff} at ${venue} does not exist.`);
        return false;
    }
    
    // Check for shift existence in staff data at the venue
    if (!staffData[staff][venue][shift]) {
        console.log(`Shift data for ${staff} at ${venue} during ${shift} does not exist.`);
        return false;
    }

    // Check if the staff is available on the specified day
    const available = staffData[staff][venue][shift].includes(day);
    if (!available) {
        // console.log(`Staff ${staff} is not available for ${venue} during ${shift} on ${day}.`);
    } else {
        // console.log(`Staff ${staff} is available for ${venue} during ${shift} on ${day}.`);
    }
    
    return staffData[staff][venue][shift].includes(day);
};




const isStaffBookedOff = (staffName, date) => {
    // Ensure date is a valid Date object
    const dateObj = new Date(date);
    if (isNaN(dateObj.getTime())) {
        console.error(`Invalid date passed for ${staffName}:`, date);
        return false; // Consider the staff not booked off if the date is invalid
    }
    
    const formattedDate = format(dateObj, 'yyyy-MM-dd');
    if (staffData[staffName] && staffData[staffName].booked_off_dates) {
        return staffData[staffName].booked_off_dates.includes(formattedDate);
    }
    return false;
};

    // Function to find the next occurrence of a day of the week (e.g., "Saturday") from a reference date
const getNextDayOfWeek = (dayName, referenceDate = new Date()) => {
    const dayOfWeek = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"].indexOf(dayName);
    const resultDate = new Date(referenceDate.getTime());
    resultDate.setDate(referenceDate.getDate() + ((7 + dayOfWeek - referenceDate.getDay()) % 7));
    return resultDate;
};
    

    function shuffleArray(array) {
        for (let i = array.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [array[i], array[j]] = [array[j], array[i]];
        }
        // console.log("ARRAY " + array);
        return array;
    }
  

    const WEEKEND_NIGHTS = ["Friday", "Saturday"];

    // Days each slot should be filled. JSON from the server can override these.
    const SLOT_DEFAULTS = {
        Bothams1: daysOfWeek,
        Bothams2: daysOfWeek,
        Bothams3: WEEKEND_NIGHTS,
        Bothams4: WEEKEND_NIGHTS,
        Hole1: daysOfWeek,
        Hole2: daysOfWeek,
        Lunch1: daysOfWeek,
        Lunch2: WEEKEND_NIGHTS,
        Lunch3: [],
        "L Runner 1": daysOfWeek,
        "L Runner 2": daysOfWeek,
        "Runner 1": daysOfWeek,
        "Runner 2": daysOfWeek,
        "Runner 3": daysOfWeek,
    };

    // Core night coverage first, then weekend extras, then lunch.
    const SLOT_FILL_ORDER = [
        "Bothams1", "Bothams2",
        "Hole1", "Hole2",
        "Bothams3", "Bothams4",
        "Lunch1", "Lunch2", "Lunch3",
        "L Runner 1", "L Runner 2",
        "Runner 1", "Runner 2", "Runner 3",
    ];

    const getActiveDaysForSlot = (slot) => {
        if (Array.isArray(restrictedSlots[slot])) {
            return restrictedSlots[slot];
        }
        return SLOT_DEFAULTS[slot] || [];
    };

    const isSlotActiveOnDay = (slot, day) => getActiveDaysForSlot(slot).includes(day);

    const getMaxShifts = (staff) => Number(staffData[staff]?.max_shifts) || 0;

    const isRunnerSlotName = (slot) => slot.startsWith("Runner") || slot.startsWith("L Runner");

    const getSlotsForPreference = (role, venue, shift) => {
        if (role === "support") {
            return shift === "lunch" ? ["L Runner 1", "L Runner 2"] : ["Runner 1", "Runner 2", "Runner 3"];
        }
        if (shift === "lunch") {
            return ["Lunch1", "Lunch2", "Lunch3"];
        }
        if (venue === "Hole") {
            return ["Hole1", "Hole2"];
        }
        if (venue === "Bothams") {
            return ["Bothams1", "Bothams2", "Bothams3", "Bothams4"];
        }
        return [];
    };

    const getVenueAndShift = (slot) => {
        if (slot.startsWith("L Runner")) return { venue: "Runner", shift: "lunch" };
        if (slot.startsWith("Lunch")) return { venue: "Bothams", shift: "lunch" };
        if (slot.startsWith("Hole")) return { venue: "Hole", shift: "evening" };
        if (slot.startsWith("Bothams")) return { venue: "Bothams", shift: "evening" };
        if (slot.startsWith("Runner")) return { venue: "Runner", shift: "evening" };
        return { venue: null, shift: null };
    };

    const isScheduleFull = (schedule) => {
        for (const slot of slots) {
            for (const day of getActiveDaysForSlot(slot)) {
                if (!schedule[slot]?.[day]) {
                    return false;
                }
            }
        }
        return true;
    };

function isRestricted(slot, day, restrictedSlots) {
    if (!restrictedSlots || !restrictedSlots[slot]) return false;
    return restrictedSlots[slot].includes(day);
};


const processPreferences = (currentSchedule, staffData) => {
    const filledSlots = new Set();
    const scheduledDays = {};
    const preferenceGroups = new Map();

    Object.entries(staffData).forEach(([staffName, staffDetails]) => {
        const preferences = staffDetails?.preferences;
        if (!Array.isArray(preferences) || preferences.length === 0) {
            return;
        }

        const role = staffDetails.role === "support" ? "support" : "server";
        preferences.forEach(({ venue, shift, day }) => {
            if (!venue || !shift || !day) {
                return;
            }
            const key = `${role}|${venue}|${shift}|${day}`;
            if (!preferenceGroups.has(key)) {
                preferenceGroups.set(key, { role, venue, shift, day, staff: [] });
            }
            if (!preferenceGroups.get(key).staff.includes(staffName)) {
                preferenceGroups.get(key).staff.push(staffName);
            }
        });
    });

    preferenceGroups.forEach(({ role, venue, shift, day, staff }) => {
        const openSlots = getSlotsForPreference(role, venue, shift).filter(slot =>
            isSlotActiveOnDay(slot, day) && !currentSchedule[slot]?.[day]
        );
        const currentDayDate = addDays(startDate, daysOfWeek.indexOf(day));

        for (const staffName of staff) {
            if (openSlots.length === 0) {
                break;
            }
            if (scheduledDays[staffName]?.includes(day)) {
                continue;
            }
            if ((scheduledDays[staffName]?.length || 0) >= getMaxShifts(staffName)) {
                continue;
            }
            if (!isStaffAvailable(staffName, venue, shift, day) || isStaffBookedOff(staffName, currentDayDate)) {
                continue;
            }

            const slot = openSlots.shift();
            currentSchedule[slot][day] = staffName;
            filledSlots.add(`${slot}_${day}`);
            scheduledDays[staffName] = [...(scheduledDays[staffName] || []), day];
        }
    });

    return { filledSlots, currentSchedule };
};





function initializeDays() {
    // Initialize days of the week with empty strings or appropriate structure
    return {
        "Monday": "",
        "Tuesday": "",
        "Wednesday": "",
        "Thursday": "",
        "Friday": "",
        "Saturday": "",
        "Sunday": ""
    };
}


function isBookedOff(staffName, day, staffDetails) {
    // Assuming `day` is in 'YYYY-MM-DD' format and `staffDetails.booked_off_dates` is an array of dates in the same format
    const bookedOffDates = staffDetails.booked_off_dates || [];

    // Check if the day is within the staff's booked-off dates
    return bookedOffDates.includes(day);
}

// THIS IS IN USE AND NOT FINISHED AT ALL
function validateAndCorrectMaxShifts(staffData, currentSchedule, filledSlots) {
    Object.keys(staffData).forEach(staff => {
        const assignedShifts = countAssignedShifts(staff, currentSchedule); // Implement this based on your schedule structure
        const maxShifts = staffData[staff].max_shifts;

        if (assignedShifts > maxShifts) {
            // Logic to reallocate excess shifts
        } else if (assignedShifts < maxShifts) {
            // Logic to fill missing shifts, respecting filledSlots
        }
    });
}

// Assuming a simple count function based on your schedule's structure
function countAssignedShifts(staff, schedule) {
    let count = 0;
    Object.keys(schedule).forEach(slot => {
        Object.values(schedule[slot]).forEach(day => {
            if (day === staff) count++;
        });
    });
    return count;
}


// Initialize scheduled shifts count based on preferences
const scheduledShiftsCount = initializeScheduledShiftsCount(staffData, currentSchedule);

function initializeScheduledShiftsCount(staffData, schedule) {
    let count = {};
    Object.keys(staffData).forEach(staff => {
        count[staff] = 0; // Initialize count
    });

    // Count preferenced shifts as scheduled
    Object.values(schedule).forEach(daySlots => {
        Object.values(daySlots).forEach(assignment => {
            if (assignment && count.hasOwnProperty(assignment)) {
                count[assignment]++;
            }
        });
    });

    return count;
}


const buildSchedule = () => {
    const schedule = {};
    slots.forEach(slot => {
        schedule[slot] = {};
        daysOfWeek.forEach(day => {
            schedule[slot][day] = "";
        });
    });

    if (!staffData || Object.keys(staffData).length === 0) {
        return schedule;
    }

    let filledSlots = new Set();
    let built = schedule;
    ({ filledSlots, currentSchedule: built } = processPreferences(schedule, staffData));

    const scheduled = {};
    Object.keys(built).forEach(slot => {
        daysOfWeek.forEach(day => {
            const staffName = built[slot][day];
            if (staffName) {
                scheduled[staffName] = [...(scheduled[staffName] || []), day];
                filledSlots.add(`${slot}_${day}`);
            }
        });
    });

    const remainingCapacity = (staff) => getMaxShifts(staff) - (scheduled[staff]?.length || 0);

    const getStaffRole = (staff) => staffData[staff]?.role === "support" ? "support" : "server";

    const canWork = (staff, slot, day) => {
        if (remainingCapacity(staff) <= 0) return false;
        if (scheduled[staff]?.includes(day)) return false;
        if (filledSlots.has(`${slot}_${day}`)) return false;
        const isRunnerSlot = isRunnerSlotName(slot);
        const isSupport = getStaffRole(staff) === "support";
        if (isRunnerSlot !== isSupport) return false;
        const { venue, shift } = getVenueAndShift(slot);
        if (!venue || !shift) return false;
        const date = addDays(startDate, daysOfWeek.indexOf(day));
        return isStaffAvailable(staff, venue, shift, day) && !isStaffBookedOff(staff, date);
    };

    const fillSlotDay = (slot, day) => {
        if (built[slot][day]) {
            filledSlots.add(`${slot}_${day}`);
            return;
        }

        const candidates = shuffleArray(
            Object.keys(staffData).filter(staff => canWork(staff, slot, day))
        ).sort((a, b) => remainingCapacity(b) - remainingCapacity(a));

        for (const staff of candidates) {
            if (!canWork(staff, slot, day)) continue;
            built[slot][day] = staff;
            scheduled[staff] = [...(scheduled[staff] || []), day];
            filledSlots.add(`${slot}_${day}`);
            return;
        }
    };

    SLOT_FILL_ORDER.forEach(slot => {
        getActiveDaysForSlot(slot).forEach(day => {
            fillSlotDay(slot, day);
        });
    });

    slots.forEach(slot => {
        getActiveDaysForSlot(slot).forEach(day => {
            if (!built[slot][day]) {
                built[slot][day] = "BEN";
            }
        });
    });

    return built;
};

        useEffect(() => {
            setCurrentSchedule(buildSchedule());
          }, [staffData, startDate, restrictedSlots]);
        
        
        return (
            <div className="schedule-page">
                <p className="rotate-hint">Rotate the screen for a wider schedule view.</p>
                <div className="schedule-toolbar">
                    <div id="datepicker">
                        {compactLayout && (
                            <p className="week-label">Week of {format(startDate, "MMM d, yyyy")}</p>
                        )}
                        <DatePicker 
                            selected={startDate}
                            onChange={handleDateChange}
                            inline={!compactLayout}
                            withPortal={compactLayout}
                            dateFormat="MMM d, yyyy"
                        />
                    </div>
                </div>
                
                <div className="schedule-table-wrap">
                <table className="schedule-table">
                    <thead>
                        <tr>
                            <th></th>
                            {daysOfWeek.map((day, index) => (
                                <th key={index}>
                                    <span className="day-full">{day}</span>
                                    <span className="day-short">{day.slice(0, 3)}</span>
                                    {" "}{format(addDays(startDate, index), 'MM/dd')}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {slots.map(slot => {
                            // Log to check if the slot exists in the currentSchedule
                            // console.log(`Schedule for slot ${slot}:`, currentSchedule[slot]);
                            
                            return (
                                <tr key={slot}>
                                    <td>{slot}</td>
                                    {daysOfWeek.map((day, index) => {
                                        // Log to check the day's schedule for the current slot
                                        // console.log(`Schedule for ${day} in slot ${slot}:`, currentSchedule[slot] ? currentSchedule[slot][day] : 'No schedule');
    
                                        const key = `${slot}-${day}`;
                                        const inactive = !isSlotActiveOnDay(slot, day);
                                        const assigned = currentSchedule[slot] ? currentSchedule[slot][day] || "" : "";
                                        const highlight = !inactive && shouldHighlight(assigned);
                                        const isBen = !inactive && assigned === "BEN";
                                        const clickable = !inactive && assigned && assigned !== "BEN";
                                        return (
                                            <td
                                                key={key}
                                                data-staff-select={clickable ? "true" : undefined}
                                                className={`${highlight ? "highlighted" : ""} ${inactive ? "inactive-slot" : ""} ${isBen ? "placeholder-ben" : ""} ${clickable ? "clickable-staff" : ""}`.trim()}
                                                onClick={() => clickable && handleStaffCellClick(assigned)}
                                            >
                                                {inactive ? "" : assigned}
                                            </td>
                                        );
                                    })}
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
                </div>
                <StaffShiftSummary
                    schedule={currentSchedule}
                    staffData={staffData}
                    onStaffClick={setSelectedStaff}
                />
            </div>
        );
    }
    
    export default Schedule;




