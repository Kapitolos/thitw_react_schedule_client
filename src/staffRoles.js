const DAYS_OF_WEEK = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export function normalizeRole(role) {
    return role === "support" ? "support" : "server";
}

export function getStaffRoles(staff) {
    if (!staff) {
        return [];
    }
    if (staff.role === "both") {
        return ["server", "support"];
    }
    if (staff.role === "support") {
        return ["support"];
    }
    return ["server"];
}

export function staffHasRole(staff, role) {
    return getStaffRoles(staff).includes(normalizeRole(role));
}

export function getRoleMaxShifts(staff, role) {
    if (!staff) {
        return 0;
    }
    if (normalizeRole(role) === "support") {
        const value = staff.role === "both"
            ? (staff.support_max_shifts ?? 4)
            : (staff.support_max_shifts ?? staff.max_shifts);
        return Number(value) || 0;
    }
    return Number(staff.max_shifts) || 0;
}

export function setRoleMaxShifts(staff, role, value) {
    const next = { ...staff };
    const parsed = parseInt(value, 10);
    if (normalizeRole(role) === "support") {
        next.support_max_shifts = parsed;
        if (staff.role === "support") {
            next.max_shifts = parsed;
        }
    } else {
        next.max_shifts = parsed;
    }
    return next;
}

export function getTotalMaxShifts(staff) {
    let total = 0;
    if (staffHasRole(staff, "server")) {
        total += getRoleMaxShifts(staff, "server");
    }
    if (staffHasRole(staff, "support")) {
        total += getRoleMaxShifts(staff, "support");
    }
    return total;
}

export function createStaffRecord(role) {
    if (normalizeRole(role) === "support") {
        return {
            role: "support",
            Runner: { lunch: [...DAYS_OF_WEEK], evening: [...DAYS_OF_WEEK] },
            booked_off_dates: [],
            max_shifts: 4
        };
    }

    return {
        role: "server",
        Bothams: {
            lunch: [...DAYS_OF_WEEK],
            evening: [...DAYS_OF_WEEK]
        },
        Hole: {
            evening: [...DAYS_OF_WEEK],
            lunch: ["Friday", "Saturday"]
        },
        booked_off_dates: [],
        max_shifts: 4
    };
}

export function mergeRoleIntoStaff(existing, role) {
    const added = createStaffRecord(role);
    const next = {
        ...existing,
        booked_off_dates: existing.booked_off_dates || [],
        preferences: existing.preferences || []
    };

    if (normalizeRole(role) === "support") {
        if (!next.Runner) {
            next.Runner = added.Runner;
        }
        next.support_max_shifts = existing.support_max_shifts ?? added.max_shifts;
        next.max_shifts = existing.max_shifts ?? added.max_shifts;
    } else {
        if (!next.Bothams) {
            next.Bothams = added.Bothams;
        }
        if (!next.Hole) {
            next.Hole = added.Hole;
        }
        if (existing.role === "support") {
            next.support_max_shifts = existing.support_max_shifts ?? existing.max_shifts;
            next.max_shifts = added.max_shifts;
        } else {
            next.max_shifts = existing.max_shifts ?? added.max_shifts;
        }
    }

    const roles = new Set(getStaffRoles(existing));
    roles.add(normalizeRole(role));
    next.role = roles.size > 1 ? "both" : [...roles][0];
    return next;
}

export function stripRoleFromStaff(staff, role) {
    const remainingRoles = getStaffRoles(staff).filter(item => item !== normalizeRole(role));
    if (remainingRoles.length === 0) {
        return null;
    }

    const next = { ...staff };
    if (normalizeRole(role) === "support") {
        delete next.Runner;
        delete next.support_max_shifts;
        next.preferences = (next.preferences || []).filter(pref => pref.venue !== "Runner");
    } else {
        if (next.support_max_shifts != null) {
            next.max_shifts = next.support_max_shifts;
        }
        delete next.Bothams;
        delete next.Hole;
        next.preferences = (next.preferences || []).filter(pref => pref.venue !== "Bothams" && pref.venue !== "Hole");
    }
    next.role = remainingRoles[0];
    return next;
}
