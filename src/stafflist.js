import React, { useState } from 'react';
import CalendarComponent from './calendarcomponent';
import { format } from 'date-fns';
import axios from 'axios';
import StaffEditor from './StaffEditor';
import { createStaffRecord, getRoleMaxShifts, mergeRoleIntoStaff, setRoleMaxShifts, staffHasRole, stripRoleFromStaff } from './staffRoles';

function StaffList({ staffData, setStaffData }) {
    const [selectedStaff, setSelectedStaff] = useState(null);
    const [selectedRole, setSelectedRole] = useState(null);
    const [showDetails, setShowDetails] = useState(false);
    const [bookOffDate, setBookOffDate] = useState(new Date());
    const [newStaffName, setNewStaffName] = useState('');
    const [openGroup, setOpenGroup] = useState(null);

    const servers = Object.keys(staffData).filter(name => staffHasRole(staffData[name], "server")).sort();
    const support = Object.keys(staffData).filter(name => staffHasRole(staffData[name], "support")).sort();

    const handleMaxShiftsChange = (staffName, value, role) => {
        const updatedStaff = setRoleMaxShifts(staffData[staffName], role, value);
        setStaffData({
            ...staffData,
            [staffName]: updatedStaff
        });

        axios.post(`${process.env.REACT_APP_API_URL}/update-max-shifts`, { staffName, maxShifts: value, role })
            .then(response => {
                console.log('Successfully updated max shifts:', response.data);
            })
            .catch(error => {
                console.error('Error updating max shifts:', error);
            });
    };

    const handleDateChange = (date, name) => {
        if (!staffData[name]) {
            console.error(`No data found for staff member: ${name}`);
            return;
        }
        const formattedDate = format(date, 'yyyy-MM-dd');
        const currentBooked = staffData[name].booked_off_dates || [];
        const nextBooked = currentBooked.includes(formattedDate)
            ? currentBooked.filter(d => d !== formattedDate)
            : [...currentBooked, formattedDate];

        const updatedData = {
            ...staffData,
            [name]: {
                ...staffData[name],
                booked_off_dates: nextBooked
            }
        };

        setStaffData(updatedData);

        axios.post(`${process.env.REACT_APP_API_URL}/update-booked-dates`, updatedData)
            .then(response => {
                console.log('Successfully updated booked dates:', response.data);
            })
            .catch(error => {
                console.error('Error updating booked dates:', error);
            });
    };

    const handleStaffSelect = (staffName, role) => {
        if (selectedStaff === staffName && selectedRole === role) {
            setShowDetails(!showDetails);
        } else {
            setSelectedStaff(staffName);
            setSelectedRole(role);
            setShowDetails(true);
        }
    };

    const addStaffMember = (role) => {
        const name = newStaffName.trim();
        if (name === '') {
            alert('Please enter a staff name.');
            return;
        }

        const existing = staffData[name];
        if (existing && staffHasRole(existing, role)) {
            alert(`${name} is already in this list.`);
            return;
        }

        if (existing) {
            const merged = mergeRoleIntoStaff(existing, role);
            handleUpdateStaffData(name, merged);
            setNewStaffName('');
            return;
        }

        const newStaffData = {
            [name]: createStaffRecord(role)
        };

        axios.post(`${process.env.REACT_APP_API_URL}/add-staff`, newStaffData)
            .then(response => {
                if (response.data.success) {
                    setStaffData({ ...staffData, ...newStaffData });
                    setNewStaffName('');
                } else {
                    console.error('Failed to add new staff member:', response.data.message);
                }
            })
            .catch(error => {
                console.error('Error adding new staff member:', error);
            });
    };

    const handleUpdateStaffData = (staffName, updatedData) => {
        setStaffData(prevData => ({
            ...prevData,
            [staffName]: updatedData
        }));

        axios.post(`${process.env.REACT_APP_API_URL}/update-staff-availability`, {
            staffName: staffName,
            updatedData: updatedData
        })
            .then(response => {
                if (response.data.success) {
                    console.log('Successfully updated staff availability on the server');
                } else {
                    console.error('Failed to update staff availability:', response.data.message);
                }
            })
            .catch(error => {
                console.error('Error updating staff availability:', error);
            });
    };

    const handleRemoveStaff = (staffName, role) => {
        const remaining = stripRoleFromStaff(staffData[staffName], role);
        if (remaining) {
            handleUpdateStaffData(staffName, remaining);
            if (selectedStaff === staffName && selectedRole === role) {
                setSelectedStaff(null);
                setSelectedRole(null);
                setShowDetails(false);
            }
            return;
        }

        axios.post(`${process.env.REACT_APP_API_URL}/remove-staff`, { staffName })
            .then(response => {
                if (response.data.success) {
                    setStaffData(prevData => {
                        const updatedData = { ...prevData };
                        delete updatedData[staffName];
                        return updatedData;
                    });
                    if (selectedStaff === staffName) {
                        setSelectedStaff(null);
                        setSelectedRole(null);
                        setShowDetails(false);
                    }
                } else {
                    console.error('Failed to remove staff member:', response.data.message);
                }
            })
            .catch(error => {
                console.error('Error removing staff member:', error);
            });
    };

    const renderStaffMember = (staffName, role) => (
        <li key={`${role}-${staffName}`}>
            <button
                onClick={() => handleStaffSelect(staffName, role)}
                style={selectedStaff === staffName && selectedRole === role ? { backgroundColor: 'green', color: 'white' } : {}}
            >
                {staffName}
            </button>
            {selectedStaff === staffName && selectedRole === role && showDetails && (
                <div>
                    <div className="staff-calendar">
                        <CalendarComponent
                            selectedDate={bookOffDate}
                            onDateChange={handleDateChange}
                            name={selectedStaff}
                            bookedDates={staffData[selectedStaff]?.booked_off_dates || []}
                        />
                    </div>
                    <div id="maxshiftstext">Max {role === "support" ? "Support" : "Server"} Shifts
                        <input id="maxshiftsinput" type="number" value={getRoleMaxShifts(staffData[staffName], role)} onChange={(e) => handleMaxShiftsChange(staffName, e.target.value, role)} />
                    </div>
                    <StaffEditor
                        key={`${selectedStaff}-${role}`}
                        staffData={staffData[selectedStaff]}
                        staffName={selectedStaff}
                        editorRole={role}
                        onUpdateStaffData={handleUpdateStaffData}
                        onRemoveStaff={handleRemoveStaff}
                    />
                </div>
            )}
        </li>
    );

    const renderGroup = (title, role, names) => {
        const isOpen = openGroup === role;
        return (
            <li className="staff-group">
                <button
                    className={`staff-group-toggle ${isOpen ? "open" : ""}`}
                    onClick={() => setOpenGroup(isOpen ? null : role)}
                >
                    {title}
                </button>
                {isOpen && (
                    <ul className="staff-group-list">
                        {names.map(name => renderStaffMember(name, role))}
                        <li className="add-staff-section">
                            <input
                                type="text"
                                placeholder={`Add ${title.toLowerCase().replace(/s$/, "")}`}
                                value={newStaffName}
                                onChange={(e) => setNewStaffName(e.target.value)}
                            />
                            <button id="addStaffButton" onClick={() => addStaffMember(role)}>Add</button>
                        </li>
                    </ul>
                )}
            </li>
        );
    };

    return (
        <div id="stafflist">
            <ul>
                {renderGroup("Servers", "server", servers)}
                {renderGroup("Support", "support", support)}
            </ul>
        </div>
    );
}

export default StaffList;
