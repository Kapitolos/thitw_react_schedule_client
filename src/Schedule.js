import React, { useState, useEffect, useRef } from 'react';
import { format, addDays } from 'date-fns';
import SaveScheduleButton from './SaveScheduleButton';  // Adjust path accordingly
import RestrictedSlotsEditor from './RestrictedSlotsEditor';
import axios from 'axios';
import { getRoleMaxShifts, getTotalMaxShifts, staffHasRole } from './staffRoles';

function Schedule({ currentSchedule, setCurrentSchedule, startDate, setStartDate, staffData, setStaffData, selectedStaff, setSelectedStaff, scheduleRefreshKey, scheduleFillMode }) {
    const [editingCell, setEditingCell] = useState(null);
    const [pendingAssignment, setPendingAssignment] = useState(null);
    const didDragRef = useRef(false);
    const dragSourceRef = useRef(null);
    const dropTargetElRef = useRef(null);
    const previousStaffDataRef = useRef(null);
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
        const totalMaxShifts = Object.values(staffData).reduce((acc, staff) => acc + getTotalMaxShifts(staff), 0);
        return totalMaxShifts <= totalShifts;
    };

    const cellKey = (slot, day) => `${slot}__${day}`;

    const isAssignedStaff = (staffName) => Boolean(staffName) && staffName !== "BEN";

    const shouldHighlight = (staffName) => isAssignedStaff(staffName) && selectedStaff === staffName;

    const setCellValue = (slot, day, value) => {
        setCurrentSchedule(prev => ({
            ...prev,
            [slot]: {
                ...(prev[slot] || {}),
                [day]: value
            }
        }));
    };

    const swapCells = (fromSlot, fromDay, toSlot, toDay, { leaveDestinationEmpty = false } = {}) => {
        if (fromSlot === toSlot && fromDay === toDay) {
            return;
        }
        setCurrentSchedule(prev => {
            const fromName = prev[fromSlot]?.[fromDay] ?? "";
            const toName = prev[toSlot]?.[toDay] ?? "";
            const destinationValue = leaveDestinationEmpty ? "" : fromName;
            if (fromSlot === toSlot) {
                return {
                    ...prev,
                    [fromSlot]: {
                        ...(prev[fromSlot] || {}),
                        [fromDay]: toName,
                        [toDay]: destinationValue
                    }
                };
            }
            return {
                ...prev,
                [fromSlot]: {
                    ...(prev[fromSlot] || {}),
                    [fromDay]: toName
                },
                [toSlot]: {
                    ...(prev[toSlot] || {}),
                    [toDay]: destinationValue
                }
            };
        });
    };

    const clearCell = (slot, day) => {
        setCellValue(slot, day, "");
        setEditingCell(null);
    };

    useEffect(() => {
        const clearHighlightOnOutsideClick = (event) => {
            if (!event.target.closest("[data-staff-select]")) {
                setSelectedStaff(null);
            }
            if (!event.target.closest("[data-cell-picker]")) {
                setEditingCell(null);
            }
        };

        document.addEventListener("click", clearHighlightOnOutsideClick);
        return () => document.removeEventListener("click", clearHighlightOnOutsideClick);
    }, []);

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

    const isSlotUsed = (slot) => getActiveDaysForSlot(slot).length > 0;

    const formatSlotLabel = (slot) => slot.replace(/([A-Za-z])(\d+)$/, "$1 $2");

    const getMaxShifts = (staff, role) => getRoleMaxShifts(staffData[staff], role);

    const getSlotRole = (slot) => isRunnerSlotName(slot) ? "support" : "server";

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

    const staffHasAvailability = (data, staffName, venue, shift, day) =>
        Boolean(data?.[staffName]?.[venue]?.[shift]?.includes(day));

    const staffHasDateBookedOff = (data, staffName, dateKey) =>
        Boolean(data?.[staffName]?.booked_off_dates?.includes(dateKey));

    const staffAssignmentImpactedByUpdate = (previousData, nextData, staffName, slot, day) => {
        if (!nextData?.[staffName]) {
            return true;
        }
        const { venue, shift } = getVenueAndShift(slot);
        if (venue && shift && staffHasAvailability(previousData, staffName, venue, shift, day)
            && !staffHasAvailability(nextData, staffName, venue, shift, day)) {
            return true;
        }
        const dateKey = format(addDays(startDate, daysOfWeek.indexOf(day)), "yyyy-MM-dd");
        return !staffHasDateBookedOff(previousData, staffName, dateKey)
            && staffHasDateBookedOff(nextData, staffName, dateKey);
    };

    const staffMatchesSlotRole = (staff, slot) => {
        const record = staffData[staff];
        if (!record) {
            return false;
        }
        return isRunnerSlotName(slot) ? staffHasRole(record, "support") : staffHasRole(record, "server");
    };

    const isStaffOnDay = (staffName, day, schedule = currentSchedule) =>
        slots.some(slot => schedule[slot]?.[day] === staffName);

    const getOtherSlotOnDay = (staffName, day, exceptSlot, schedule = currentSchedule) =>
        slots.find(slot => slot !== exceptSlot && schedule[slot]?.[day] === staffName);

    const staffUsuallyWorksShift = (staff, venue, shift, day) =>
        Boolean(staffData[staff]?.[venue]?.[shift]?.includes(day));

    const getStaffAssignmentIssues = (staff, slot, day) => {
        const { venue, shift } = getVenueAndShift(slot);
        const date = addDays(startDate, daysOfWeek.indexOf(day));
        const formattedDate = format(date, "yyyy-MM-dd");
        const issues = [];
        const usuallyWorks = venue && shift ? staffUsuallyWorksShift(staff, venue, shift, day) : false;
        const slotRole = getSlotRole(slot);
        const assignedCount = countAssignedShifts(staff, currentSchedule, slotRole);
        const maxShifts = getMaxShifts(staff, slotRole);

        if (!usuallyWorks) {
            issues.push({
                type: "unusual",
                message: `${staff} does not usually work ${venue} ${shift} on ${day}.`
            });
        }

        if (maxShifts > 0 && assignedCount >= maxShifts) {
            issues.push({
                type: "max",
                message: `This would exceed ${staff}'s maximum ${slotRole} shifts (${assignedCount}/${maxShifts}).`
            });
        }

        if (isStaffOnDay(staff, day)) {
            issues.push({
                type: "double",
                message: `${staff} is already scheduled on ${day}.`
            });
        }

        if (isStaffBookedOff(staff, date)) {
            issues.push({
                type: "booked",
                message: `${staff} has ${formattedDate} booked off.`
            });
        }

        return issues;
    };

    const getMoveIssues = (staff, slot, day) =>
        getStaffAssignmentIssues(staff, slot, day).filter(
            issue => issue.type === "unusual" || issue.type === "booked"
        );

    const summarizeIssues = (issues) => {
        const labels = [];
        if (issues.some(issue => issue.type === "max")) labels.push("over max");
        if (issues.some(issue => issue.type === "unusual")) labels.push("doesn't usually work");
        if (issues.some(issue => issue.type === "double")) labels.push("already on this day");
        if (issues.some(issue => issue.type === "booked")) labels.push("booked off");
        return labels.join(" · ");
    };

    const getStaffPickerGroups = (slot, day) => {
        const groups = { green: [], yellow: [], red: [] };
        Object.keys(staffData || {})
            .filter(staff => staff && staff !== "BEN" && staffMatchesSlotRole(staff, slot))
            .sort((a, b) => a.localeCompare(b))
            .forEach(staff => {
                const issues = getStaffAssignmentIssues(staff, slot, day);
                const entry = { name: staff, issues };
                if (issues.some(issue => issue.type === "booked")) {
                    groups.red.push(entry);
                } else if (issues.length === 0) {
                    groups.green.push(entry);
                } else {
                    groups.yellow.push(entry);
                }
            });
        return groups;
    };

    const openStaffPicker = (slot, day) => {
        const staffNames = Object.keys(staffData || {}).filter(staff =>
            staff && staff !== "BEN" && staffMatchesSlotRole(staff, slot)
        );
        if (staffNames.length === 0) {
            setCellValue(slot, day, "BEN");
            setEditingCell(null);
            return;
        }
        setPendingAssignment(null);
        setEditingCell(cellKey(slot, day));
    };

    const assignStaffToCell = (slot, day, staffName) => {
        if (!staffName) {
            return;
        }
        setCellValue(slot, day, staffName);
        setEditingCell(null);
        setPendingAssignment(null);
    };

    const handleStaffPick = (slot, day, staffName, issues) => {
        if (!issues || issues.length === 0) {
            assignStaffToCell(slot, day, staffName);
            return;
        }
        setPendingAssignment({ slot, day, staffName, issues });
    };

    const confirmPendingAssignment = () => {
        if (!pendingAssignment) {
            return;
        }
        if (pendingAssignment.type === "drop") {
            swapCells(
                pendingAssignment.fromSlot,
                pendingAssignment.fromDay,
                pendingAssignment.toSlot,
                pendingAssignment.toDay
            );
            setPendingAssignment(null);
            return;
        }
        assignStaffToCell(pendingAssignment.slot, pendingAssignment.day, pendingAssignment.staffName);
    };

    const cancelPendingAssignment = () => {
        setPendingAssignment(null);
    };

    const handleCellClick = (event, slot, day, assigned, inactive) => {
        if (inactive || event.target.closest(".cell-clear-btn") || event.target.closest(".cell-staff-picker")) {
            return;
        }
        if (didDragRef.current) {
            didDragRef.current = false;
            return;
        }
        if (editingCell && editingCell !== cellKey(slot, day)) {
            setEditingCell(null);
            setPendingAssignment(null);
            return;
        }
        if (!isAssignedStaff(assigned)) {
            openStaffPicker(slot, day);
            return;
        }
        setSelectedStaff(assigned);
        setEditingCell(null);
    };

    const clearDropTarget = () => {
        if (dropTargetElRef.current) {
            dropTargetElRef.current.classList.remove("drop-target");
            dropTargetElRef.current = null;
        }
    };

    const handleDragStart = (event, slot, day, assigned) => {
        if (!isAssignedStaff(assigned)) {
            event.preventDefault();
            return;
        }
        didDragRef.current = true;
        dragSourceRef.current = { slot, day };
        event.currentTarget.classList.add("is-dragging");
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("text/plain", JSON.stringify({ slot, day }));
    };

    const handleDragOver = (event, slot, day, inactive) => {
        if (inactive) {
            return;
        }
        event.preventDefault();
        event.dataTransfer.dropEffect = "move";
        const el = event.currentTarget;
        if (dropTargetElRef.current && dropTargetElRef.current !== el) {
            dropTargetElRef.current.classList.remove("drop-target");
        }
        el.classList.add("drop-target");
        dropTargetElRef.current = el;
    };

    const handleDrop = (event, slot, day, inactive) => {
        event.preventDefault();
        event.currentTarget.classList.remove("is-dragging");
        clearDropTarget();
        if (inactive) {
            dragSourceRef.current = null;
            return;
        }

        let source = dragSourceRef.current;
        try {
            const payload = event.dataTransfer.getData("text/plain");
            if (payload) {
                source = JSON.parse(payload);
            }
        } catch (error) {
            source = dragSourceRef.current;
        }

        if (source?.slot && source?.day) {
            if (source.slot !== slot || source.day !== day) {
                const movedStaff = currentSchedule[source.slot]?.[source.day];
                const otherSlot = isAssignedStaff(movedStaff)
                    ? getOtherSlotOnDay(movedStaff, day, source.slot)
                    : null;
                if (otherSlot) {
                    setPendingAssignment({
                        type: "drop-blocked",
                        staffName: movedStaff,
                        issues: [{
                            type: "double",
                            message: `${movedStaff} is already scheduled on ${day} (${formatSlotLabel(otherSlot)}). They were left in ${formatSlotLabel(source.slot)} and were not added here.`
                        }],
                        slot,
                        day
                    });
                } else {
                    const moveIssues = isAssignedStaff(movedStaff)
                        ? getMoveIssues(movedStaff, slot, day)
                        : [];
                    if (moveIssues.length > 0) {
                        setPendingAssignment({
                            type: "drop",
                            staffName: movedStaff,
                            issues: moveIssues,
                            fromSlot: source.slot,
                            fromDay: source.day,
                            toSlot: slot,
                            toDay: day,
                            slot,
                            day
                        });
                    } else {
                        swapCells(source.slot, source.day, slot, day);
                    }
                }
            }
        }
        dragSourceRef.current = null;
    };

    const handleDragEnd = (event) => {
        event.currentTarget.classList.remove("is-dragging");
        clearDropTarget();
        dragSourceRef.current = null;
        window.setTimeout(() => {
            didDragRef.current = false;
        }, 50);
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
    const roleCounts = {};
    const preferenceGroups = new Map();

    Object.entries(staffData).forEach(([staffName, staffDetails]) => {
        const preferences = staffDetails?.preferences;
        if (!Array.isArray(preferences) || preferences.length === 0) {
            return;
        }

        preferences.forEach(({ venue, shift, day }) => {
            if (!venue || !shift || !day) {
                return;
            }
            const role = venue === "Runner" ? "support" : "server";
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
            if ((roleCounts[staffName]?.[role] || 0) >= getRoleMaxShifts(staffData[staffName], role)) {
                continue;
            }
            if (!isStaffAvailable(staffName, venue, shift, day) || isStaffBookedOff(staffName, currentDayDate)) {
                continue;
            }

            const slot = openSlots.shift();
            currentSchedule[slot][day] = staffName;
            filledSlots.add(`${slot}_${day}`);
            scheduledDays[staffName] = [...(scheduledDays[staffName] || []), day];
            roleCounts[staffName] = roleCounts[staffName] || { server: 0, support: 0 };
            roleCounts[staffName][role] += 1;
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
function countAssignedShifts(staff, schedule, role) {
    let count = 0;
    Object.keys(schedule).forEach(slot => {
        if (role) {
            const isSupportSlot = slot.startsWith("Runner") || slot.startsWith("L Runner");
            if (role === "support" && !isSupportSlot) return;
            if (role === "server" && isSupportSlot) return;
        }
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
    const roleCounts = {};
    Object.keys(built).forEach(slot => {
        daysOfWeek.forEach(day => {
            const staffName = built[slot][day];
            if (staffName) {
                scheduled[staffName] = [...(scheduled[staffName] || []), day];
                const slotRole = getSlotRole(slot);
                roleCounts[staffName] = roleCounts[staffName] || { server: 0, support: 0 };
                roleCounts[staffName][slotRole] += 1;
                filledSlots.add(`${slot}_${day}`);
            }
        });
    });

    const remainingCapacity = (staff, slot) => {
        const slotRole = getSlotRole(slot);
        return getMaxShifts(staff, slotRole) - (roleCounts[staff]?.[slotRole] || 0);
    };

    const canWork = (staff, slot, day) => {
        if (remainingCapacity(staff, slot) <= 0) return false;
        if (scheduled[staff]?.includes(day)) return false;
        if (filledSlots.has(`${slot}_${day}`)) return false;
        if (!staffMatchesSlotRole(staff, slot)) return false;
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
        ).sort((a, b) => remainingCapacity(b, slot) - remainingCapacity(a, slot));

        for (const staff of candidates) {
            if (!canWork(staff, slot, day)) continue;
            built[slot][day] = staff;
            scheduled[staff] = [...(scheduled[staff] || []), day];
            const slotRole = getSlotRole(slot);
            roleCounts[staff] = roleCounts[staff] || { server: 0, support: 0 };
            roleCounts[staff][slotRole] += 1;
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

const buildEmptySchedule = () => {
    const schedule = {};
    slots.forEach(slot => {
        schedule[slot] = {};
        daysOfWeek.forEach(day => {
            schedule[slot][day] = "";
        });
    });
    return schedule;
};

        useEffect(() => {
            setCurrentSchedule(scheduleFillMode === "manual" ? buildEmptySchedule() : buildSchedule());
          }, [startDate, scheduleRefreshKey, scheduleFillMode]);

        useEffect(() => {
            if (scheduleFillMode === "manual") {
                return;
            }
            setCurrentSchedule(buildSchedule());
          }, [restrictedSlots]);

        useEffect(() => {
            const previousStaffData = previousStaffDataRef.current;
            previousStaffDataRef.current = staffData;

            if (!staffData || Object.keys(staffData).length === 0) {
                return;
            }

            if (!previousStaffData || Object.keys(previousStaffData).length === 0) {
                if (scheduleFillMode !== "manual") {
                    setCurrentSchedule(buildSchedule());
                }
                return;
            }

            setCurrentSchedule(schedule => {
                let changed = false;
                const nextSchedule = { ...schedule };

                slots.forEach(slot => {
                    const row = schedule[slot];
                    if (!row) {
                        return;
                    }
                    let nextRow = null;
                    daysOfWeek.forEach(day => {
                        const staffName = row[day];
                        if (!isAssignedStaff(staffName)) {
                            return;
                        }
                        if (!staffAssignmentImpactedByUpdate(previousStaffData, staffData, staffName, slot, day)) {
                            return;
                        }
                        if (!nextRow) {
                            nextRow = { ...row };
                            nextSchedule[slot] = nextRow;
                            changed = true;
                        }
                        nextRow[day] = "";
                    });
                });

                return changed ? nextSchedule : schedule;
            });
          }, [staffData, scheduleFillMode]);
        
        
        return (
            <div className="schedule-page">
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
                        {slots.filter(isSlotUsed).map(slot => {
                            // Log to check if the slot exists in the currentSchedule
                            // console.log(`Schedule for slot ${slot}:`, currentSchedule[slot]);
                            
                            return (
                                <tr key={slot}>
                                    <td>{formatSlotLabel(slot)}</td>
                                    {daysOfWeek.map((day, index) => {
                                        // Log to check the day's schedule for the current slot
                                        // console.log(`Schedule for ${day} in slot ${slot}:`, currentSchedule[slot] ? currentSchedule[slot][day] : 'No schedule');
    
                                        const key = `${slot}-${day}`;
                                        const pickerKey = cellKey(slot, day);
                                        const inactive = !isSlotActiveOnDay(slot, day);
                                        const assigned = currentSchedule[slot] ? currentSchedule[slot][day] || "" : "";
                                        const highlight = !inactive && shouldHighlight(assigned);
                                        const isBen = !inactive && assigned === "BEN";
                                        const isEmpty = !inactive && !assigned;
                                        const namedStaff = !inactive && isAssignedStaff(assigned);
                                        const isEditing = !inactive && editingCell === pickerKey;
                                        const pickerGroups = isEditing ? getStaffPickerGroups(slot, day) : null;
                                        const clickable = namedStaff;
                                        return (
                                            <td
                                                key={key}
                                                data-staff-select={namedStaff ? "true" : undefined}
                                                data-cell-picker={isEmpty || isBen || isEditing ? "true" : undefined}
                                                draggable={namedStaff}
                                                className={`${highlight ? "highlighted" : ""} ${inactive ? "inactive-slot" : ""} ${isBen ? "placeholder-ben" : ""} ${isEmpty ? "empty-slot" : ""} ${clickable ? "clickable-staff" : ""} ${isEmpty || isBen ? "fillable-slot" : ""}`.trim()}
                                                onClick={(event) => handleCellClick(event, slot, day, assigned, inactive)}
                                                onDragStart={(event) => handleDragStart(event, slot, day, assigned)}
                                                onDragOver={(event) => handleDragOver(event, slot, day, inactive)}
                                                onDrop={(event) => handleDrop(event, slot, day, inactive)}
                                                onDragEnd={handleDragEnd}
                                            >
                                                {inactive ? "" : (
                                                    <>
                                                        {namedStaff ? (
                                                            <span className="cell-assigned">
                                                                <span className="cell-staff-name">{assigned}</span>
                                                                <button
                                                                    type="button"
                                                                    className="cell-clear-btn"
                                                                    aria-label={`Remove ${assigned} from ${slot} on ${day}`}
                                                                    title="Remove from shift"
                                                                    onClick={(event) => {
                                                                        event.stopPropagation();
                                                                        clearCell(slot, day);
                                                                    }}
                                                                    onMouseDown={(event) => event.stopPropagation()}
                                                                    draggable={false}
                                                                    onDragStart={(event) => event.preventDefault()}
                                                                >
                                                                    ×
                                                                </button>
                                                            </span>
                                                        ) : (
                                                            assigned || <span className="empty-slot-label">Add</span>
                                                        )}
                                                        {isEditing && (
                                                            <div
                                                                className="cell-staff-picker"
                                                                onClick={(event) => event.stopPropagation()}
                                                                onMouseDown={(event) => event.stopPropagation()}
                                                            >
                                                                {[
                                                                    { key: "green", label: "Available", items: pickerGroups.green },
                                                                    { key: "yellow", label: "Over max / doesn't usually work", items: pickerGroups.yellow },
                                                                    { key: "red", label: "Booked off", items: pickerGroups.red }
                                                                ].map(group => group.items.length === 0 ? null : (
                                                                    <div key={group.key} className={`picker-group picker-group-${group.key}`}>
                                                                        <div className="picker-group-label">{group.label}</div>
                                                                        {group.items.map(({ name, issues }) => (
                                                                            <button
                                                                                type="button"
                                                                                key={name}
                                                                                className="picker-option"
                                                                                onClick={(event) => {
                                                                                    event.stopPropagation();
                                                                                    handleStaffPick(slot, day, name, issues);
                                                                                }}
                                                                            >
                                                                                <span className="picker-option-name">{name}</span>
                                                                                {issues.length > 0 && (
                                                                                    <span className="picker-option-note">{summarizeIssues(issues)}</span>
                                                                                )}
                                                                            </button>
                                                                        ))}
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        )}
                                                    </>
                                                )}
                                            </td>
                                        );
                                    })}
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
                </div>
                {pendingAssignment && (
                    <div className="assignment-confirm-overlay" data-cell-picker="true">
                        <div className="assignment-confirm" role="dialog" aria-modal="true">
                            {pendingAssignment.type === "drop-blocked" ? (
                                <>
                                    <p>
                                        <strong>{pendingAssignment.staffName}</strong> cannot be added to{" "}
                                        <strong>{formatSlotLabel(pendingAssignment.slot)}</strong> on{" "}
                                        <strong>{pendingAssignment.day}</strong> because they already work that day.
                                    </p>
                                    <ul>
                                        {pendingAssignment.issues.map(issue => (
                                            <li key={issue.type + issue.message}>{issue.message}</li>
                                        ))}
                                    </ul>
                                    <div className="assignment-confirm-actions">
                                        <button
                                            type="button"
                                            className="assignment-confirm-add"
                                            onClick={() => setPendingAssignment(null)}
                                        >
                                            OK
                                        </button>
                                    </div>
                                </>
                            ) : (
                                <>
                                    <p>
                                        {pendingAssignment.type === "drop" ? "Move" : "Add"}{" "}
                                        <strong>{pendingAssignment.staffName}</strong> to{" "}
                                        <strong>{pendingAssignment.slot || pendingAssignment.toSlot}</strong> on{" "}
                                        <strong>{pendingAssignment.day || pendingAssignment.toDay}</strong> anyway?
                                    </p>
                                    <ul>
                                        {pendingAssignment.issues.map(issue => (
                                            <li key={issue.type + issue.message}>{issue.message}</li>
                                        ))}
                                    </ul>
                                    <div className="assignment-confirm-actions">
                                        <button
                                            type="button"
                                            onClick={cancelPendingAssignment}
                                        >
                                            Cancel
                                        </button>
                                        <button
                                            type="button"
                                            className="assignment-confirm-add"
                                            onClick={confirmPendingAssignment}
                                        >
                                            {pendingAssignment.type === "drop" ? "Yes, move anyway" : "Add anyway"}
                                        </button>
                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                )}
            </div>
        );
    }
    
    export default Schedule;




