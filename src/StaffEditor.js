import React, { useState } from 'react';

function StaffEditor({ staffData: initialStaffData, staffName, editorRole, onUpdateStaffData, onRemoveStaff }) {
    const isSupport = editorRole === "support" || (!editorRole && initialStaffData?.role === "support");
    const [selectedVenue, setSelectedVenue] = useState(isSupport ? "Runner" : "Bothams");
    const [selectedTime, setSelectedTime] = useState("evening");
    const venues = isSupport ? ["Runner"] : ["Bothams", "Hole"];
    const times = ["lunch", "evening"];
    const daysOfWeek = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

    const isAvailable = (day) => {
        return initialStaffData[selectedVenue]?.[selectedTime]?.includes(day);
    };

    const isPreference = (day) => initialStaffData.preferences?.some(pref => pref.venue === selectedVenue && pref.shift === selectedTime && pref.day === day);

    const updateAvailability = (day) => {
        const staffDataCopy = JSON.parse(JSON.stringify(initialStaffData));
        if (!staffDataCopy[selectedVenue]) staffDataCopy[selectedVenue] = {};
        if (isAvailable(day)) {
            const updatedDays = (staffDataCopy[selectedVenue][selectedTime] || []).filter(d => d !== day);
            staffDataCopy[selectedVenue][selectedTime] = updatedDays;
        } else {
            staffDataCopy[selectedVenue][selectedTime] = [...(staffDataCopy[selectedVenue][selectedTime] || []), day];
        }
        onUpdateStaffData(staffName, staffDataCopy);
    };

    const togglePreference = (day) => {
        const staffDataCopy = JSON.parse(JSON.stringify(initialStaffData));
        if (!staffDataCopy.preferences) staffDataCopy.preferences = [];
        if (isPreference(day)) {
            staffDataCopy.preferences = staffDataCopy.preferences.filter(pref => !(pref.venue === selectedVenue && pref.shift === selectedTime && pref.day === day));
        } else {
            staffDataCopy.preferences.push({ venue: selectedVenue, shift: selectedTime, day });
        }
        onUpdateStaffData(staffName, staffDataCopy);
    };

    const removeStaffMember = () => {
        if (window.confirm(`Are you sure you want to remove ${staffName} from ${isSupport ? "support" : "servers"}?`)) {
            onRemoveStaff(staffName, isSupport ? "support" : "server");
        }
    };

    return (
        <div className="staff-editor">
            <div className="venues-list">
                {venues.map(venue => (
                    <div
                        key={venue}
                        className={`venue-item ${selectedVenue === venue ? 'active' : ''}`}
                        onClick={() => setSelectedVenue(venue)}
                    >
                        {venue}
                    </div>
                ))}
            </div>
            <div className="times-list">
                {times.map(time => (
                    <div
                        key={time}
                        className={`time-item ${selectedTime === time ? 'active' : ''}`}
                        onClick={() => setSelectedTime(time)}
                    >
                        {time}
                    </div>
                ))}
            </div>
            <div className="days-list">
                {daysOfWeek.map(day => (
                    <div key={day} className="day-item">
                        <div
                            className={`availability-toggle ${isAvailable(day) ? 'available' : 'not-available'}`}
                            onClick={() => updateAvailability(day)}
                        >
                            {day}
                        </div>
                        <button
                            className={`preference-toggle ${isPreference(day) ? 'is-preference' : ''}`}
                            onClick={() => togglePreference(day)}
                        >
                            preference
                        </button>
                    </div>
                ))}
            </div>
            <button className="remove-staff-button" onClick={removeStaffMember}>
                Remove {staffName}
            </button>
        </div>
    );
}

export default StaffEditor;
