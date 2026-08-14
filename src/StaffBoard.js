import React, { useMemo, useState } from 'react';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import { format } from 'date-fns';

function dateKey(date) {
    return format(date, 'yyyy-MM-dd');
}

function StaffBoard({ staffData, onClose }) {
    const [selectedDate, setSelectedDate] = useState(new Date());

    const bookedOffByDate = useMemo(() => {
        const byDate = {};
        Object.entries(staffData || {}).forEach(([name, details]) => {
            (details?.booked_off_dates || []).forEach((bookedDate) => {
                if (!byDate[bookedDate]) {
                    byDate[bookedDate] = [];
                }
                if (!byDate[bookedDate].includes(name)) {
                    byDate[bookedDate].push(name);
                }
            });
        });
        Object.values(byDate).forEach((names) => names.sort());
        return byDate;
    }, [staffData]);

    const selectedKey = dateKey(selectedDate);
    const selectedNames = bookedOffByDate[selectedKey] || [];

    return (
        <div className="staff-board-overlay" onClick={onClose}>
            <div
                className="staff-board"
                onClick={(event) => event.stopPropagation()}
            >
                <div className="staff-board-header">
                    <h2>Staff Board</h2>
                    <button type="button" className="staff-board-close" onClick={onClose}>
                        Close
                    </button>
                </div>
                <p className="staff-board-legend">
                    Each red dot is one person booked off that day.
                </p>
                <DatePicker
                    inline
                    selected={selectedDate}
                    onChange={setSelectedDate}
                    calendarStartDay={1}
                    renderDayContents={(day, date) => {
                        if (!date) {
                            return day;
                        }
                        const names = bookedOffByDate[dateKey(date)] || [];
                        return (
                            <div className="staff-board-day">
                                <span className="staff-board-day-number">{day}</span>
                                {names.length > 0 && (
                                    <span className="staff-board-dots" aria-label={`${names.length} booked off`}>
                                        {names.map((name) => (
                                            <span key={name} className="staff-board-dot" title={name} />
                                        ))}
                                    </span>
                                )}
                            </div>
                        );
                    }}
                />
                <div className="staff-board-names">
                    <h3>{format(selectedDate, 'EEEE, MMM d, yyyy')}</h3>
                    {selectedNames.length === 0 ? (
                        <p>No one is booked off this day.</p>
                    ) : (
                        <ul>
                            {selectedNames.map((name) => (
                                <li key={name}>{name}</li>
                            ))}
                        </ul>
                    )}
                </div>
            </div>
        </div>
    );
}

export default StaffBoard;
