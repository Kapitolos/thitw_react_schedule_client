import React, { useState } from 'react';
import { getRoleMaxShifts, staffHasRole } from './staffRoles';

function StaffShiftSummary({ schedule, staffData = {}, onStaffClick, isOpen = false }) {
    const [openGroup, setOpenGroup] = useState(null);

    const calculateShifts = () => {
        const shiftCounts = { server: {}, support: {} };

        Object.keys(staffData || {}).forEach(staffName => {
            if (staffName && staffName !== "BEN") {
                if (staffHasRole(staffData[staffName], "server")) {
                    shiftCounts.server[staffName] = 0;
                }
                if (staffHasRole(staffData[staffName], "support")) {
                    shiftCounts.support[staffName] = 0;
                }
            }
        });

        for (let slot in schedule) {
            const role = slot.startsWith("Runner") || slot.startsWith("L Runner") ? "support" : "server";
            for (let day in schedule[slot]) {
                const staffName = schedule[slot][day];
                if (staffName && staffName !== "BEN") {
                    shiftCounts[role][staffName] = (shiftCounts[role][staffName] || 0) + 1;
                }
            }
        }

        return shiftCounts;
    };

    const shifts = calculateShifts();
    const servers = Object.keys(shifts.server).sort();
    const support = Object.keys(shifts.support).sort();

    const getShiftCountClass = (staffName, role) => {
        const maxShifts = getRoleMaxShifts(staffData[staffName], role);
        const count = shifts[role][staffName] || 0;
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
                                <span className={getShiftCountClass(staffName, role)}>
                                    {shifts[role][staffName] || 0}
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
