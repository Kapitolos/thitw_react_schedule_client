import React, { useState } from 'react';

function StaffShiftSummary({ schedule, staffData = {}, onStaffClick, isOpen = false }) {
    const [openGroup, setOpenGroup] = useState(null);

    const calculateShifts = () => {
        const shiftCounts = {};

        Object.keys(staffData || {}).forEach(staffName => {
            if (staffName && staffName !== "BEN") {
                shiftCounts[staffName] = 0;
            }
        });

        for (let slot in schedule) {
            for (let day in schedule[slot]) {
                const staffName = schedule[slot][day];
                if (staffName && staffName !== "BEN") {
                    shiftCounts[staffName] = (shiftCounts[staffName] || 0) + 1;
                }
            }
        }

        return shiftCounts;
    };

    const shifts = calculateShifts();
    const getRole = (staffName) => staffData[staffName]?.role === "support" ? "support" : "server";
    const servers = Object.keys(shifts).filter(name => getRole(name) === "server").sort();
    const support = Object.keys(shifts).filter(name => getRole(name) === "support").sort();

    const getShiftCountClass = (staffName) => {
        const maxShifts = Number(staffData[staffName]?.max_shifts);
        const count = shifts[staffName] || 0;
        if (!Number.isFinite(maxShifts) || maxShifts <= 0) {
            return "";
        }
        if (count > maxShifts) {
            return "shift-count-over";
        }
        if (count === maxShifts) {
            return "shift-count-max";
        }
        if (count === maxShifts - 1) {
            return "shift-count-under-one";
        }
        return "shift-count-under-more";
    };

    const renderGroup = (title, role, names) => {
        const groupOpen = openGroup === role;
        return (
            <li className="staff-group">
                <button
                    type="button"
                    className={`staff-group-toggle ${groupOpen ? "open" : ""}`}
                    onClick={() => setOpenGroup(groupOpen ? null : role)}
                >
                    {title}
                </button>
                {groupOpen && (
                    <ul className="staff-group-list">
                        {names.map(staffName => (
                            <li
                                key={staffName}
                                data-staff-select="true"
                                className="staff-shift-item"
                                onClick={() => onStaffClick(staffName)}
                            >
                                {staffName}:{" "}
                                <span className={getShiftCountClass(staffName)}>
                                    {shifts[staffName]}
                                </span>{" "}
                                shifts
                            </li>
                        ))}
                    </ul>
                )}
            </li>
        );
    };

    if (!isOpen) {
        return null;
    }

    return (
        <div id="staffshiftsummary">
            <ul className="staff-shift-groups">
                {renderGroup("Servers", "server", servers)}
                {renderGroup("Support", "support", support)}
            </ul>
        </div>
    );
}

export default StaffShiftSummary;
