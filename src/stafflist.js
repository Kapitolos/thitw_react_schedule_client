import React, { useState, useEffect } from 'react';
import CalendarComponent from './calendarcomponent';
import { format } from 'date-fns';
import axios from 'axios';
import StaffEditor from './StaffEditor';

const DAYS_OF_WEEK = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

function createStaffRecord(role) {
    if (role === "support") {
        return {
            role: "support",
            Runner: { evening: [...DAYS_OF_WEEK] },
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

function StaffList() {
    const [staffData, setStaffData] = useState({});
    const [selectedStaff, setSelectedStaff] = useState(null);
    const [showDetails, setShowDetails] = useState(false);
    const [bookOffDate, setBookOffDate] = useState(new Date());
    const [newStaffName, setNewStaffName] = useState('');
    const [openGroup, setOpenGroup] = useState("server");

    useEffect(() => {
        axios.get(`${process.env.REACT_APP_API_URL}/staff-availability`)
            .then(response => {
                setStaffData(response.data);
            })
            .catch(error => {
                console.error("Error fetching staff data:", error);
            });
    }, []);

    const getRole = (staffName) => staffData[staffName]?.role === "support" ? "support" : "server";
    const servers = Object.keys(staffData).filter(name => getRole(name) === "server").sort();
    const support = Object.keys(staffData).filter(name => getRole(name) === "support").sort();

    const handleMaxShiftsChange = (staffName, value) => {
        let updatedData = { ...staffData };
        updatedData[staffName].max_shifts = parseInt(value, 10);
        setStaffData(updatedData);

        axios.post(`${process.env.REACT_APP_API_URL}/update-max-shifts`, { staffName, maxShifts: value })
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

        let updatedData = { ...staffData };
        if (!updatedData[name].booked_off_dates) {
            updatedData[name].booked_off_dates = [];
        }

        if (updatedData[name].booked_off_dates.includes(formattedDate)) {
            updatedData[name].booked_off_dates = updatedData[name].booked_off_dates.filter(d => d !== formattedDate);
        } else {
            updatedData[name].booked_off_dates.push(formattedDate);
        }

        setStaffData(updatedData);

        axios.post(`${process.env.REACT_APP_API_URL}/update-booked-dates`, updatedData)
            .then(response => {
                console.log('Successfully updated booked dates:', response.data);
            })
            .catch(error => {
                console.error('Error updating booked dates:', error);
            });
    };

    const handleStaffSelect = (staffName) => {
        if (selectedStaff === staffName) {
            setShowDetails(!showDetails);
        } else {
            setSelectedStaff(staffName);
            setShowDetails(true);
        }
    };

    const addStaffMember = (role) => {
        if (newStaffName.trim() === '') {
            alert('Please enter a staff name.');
            return;
        }

        const newStaffData = {
            [newStaffName]: createStaffRecord(role)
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

    const handleRemoveStaff = (staffName) => {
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

    const renderStaffMember = (staffName) => (
        <li key={staffName}>
            <button
                onClick={() => handleStaffSelect(staffName)}
                style={selectedStaff === staffName ? { backgroundColor: 'green', color: 'white' } : {}}
            >
                {staffName}
            </button>
            {selectedStaff === staffName && showDetails && (
                <div>
                    <div className="staff-calendar">
                        <CalendarComponent
                            selectedDate={bookOffDate}
                            onDateChange={handleDateChange}
                            name={selectedStaff}
                            bookedDates={staffData[selectedStaff]?.booked_off_dates || []}
                        />
                    </div>
                    <div id="maxshiftstext">Max Shifts
                        <input id="maxshiftsinput" type="number" value={staffData[staffName].max_shifts} onChange={(e) => handleMaxShiftsChange(staffName, e.target.value)} />
                    </div>
                    <StaffEditor
                        key={selectedStaff}
                        staffData={staffData[selectedStaff]}
                        staffName={selectedStaff}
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
                        {names.map(renderStaffMember)}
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
        <div>
            <div id="stafflist">
                <h2>Staff List</h2>
                <ul>
                    {renderGroup("Servers", "server", servers)}
                    {renderGroup("Support", "support", support)}
                </ul>
            </div>
        </div>
    );
}

export default StaffList;
