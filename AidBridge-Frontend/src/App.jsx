cdimport React, { useState, useEffect, createContext, useContext } from 'react';
import API_BASE_URL from './api';
import L from 'leaflet';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import MarkerClusterGroup from 'react-leaflet-cluster';

const getProfilePictureUrl = (picturePath) => {
    if (!picturePath) return null;

    if (picturePath.startsWith('http')) {
        return picturePath;
    }

    const serverBaseUrl = API_BASE_URL.replace(/\/api\/?$/, '');

    return `${serverBaseUrl}${picturePath.startsWith('/') ? '' : '/'}${picturePath}`;
};

// ==========================================
// 1. CONSTANTS, MOCK DATA & CONFIG
// ==========================================



const ROLES = {
  CITIZEN: 'Citizen',
  VOLUNTEER: 'Volunteer',
  COORDINATOR: 'Coordinator',
  ADMIN: 'Admin'
};

function VolunteersRosterPage() {
    const { user } = useAuth();
    const [volunteers, setVolunteers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    // Add Volunteer Form States
    const [volunteerFormData, setVolunteerFormData] = useState({
        name: '',
        email: '',
        phone: '',
        skills: '',
        availability: 'Available Now',
        assignedTasks: 0
    });

    const [volunteerSaving, setVolunteerSaving] = useState(false);
    const [volunteerMessage, setVolunteerMessage] = useState('');
    const [volunteerMessageType, setVolunteerMessageType] = useState('');
    const [editingVolunteerId, setEditingVolunteerId] = useState(null);
    const [deletingVolunteerId, setDeletingVolunteerId] = useState(null);
    const [assigningVolunteerId, setAssigningVolunteerId] = useState(null);
    const [updatingAvailabilityId, setUpdatingAvailabilityId] = useState(null);
    const [availabilitySelections, setAvailabilitySelections] = useState({});

    useEffect(() => {
        const fetchVolunteers = async () => {
            try {
                const storedUser = JSON.parse(
                    localStorage.getItem('aidbridge_user') || '{}'
                );

                if (!storedUser.token) {
                    throw new Error('Please login again.');
                }

                const response = await fetch(
                    `${API_BASE_URL}/volunteers`,
                    {
                        method: 'GET',
                        headers: {
                            Authorization: `Bearer ${storedUser.token}`
                        }
                    }
                );

                if (!response.ok) {
                    const message = await response.text();
                    throw new Error(
                        message || 'Failed to load volunteers.'
                    );
                }

                const data = await response.json();
                setVolunteers(Array.isArray(data) ? data : []);

            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };

        fetchVolunteers();
    }, []);

    const handleCreateVolunteer = async (e) => {
        e.preventDefault();

        try {
            setVolunteerSaving(true);
            setVolunteerMessage('');

            const storedUser = JSON.parse(
                localStorage.getItem('aidbridge_user') || '{}'
            );

            if (!storedUser.token) {
                throw new Error('Please login again.');
            }

            const skillsArray = volunteerFormData.skills
                .split(',')
                .map(skill => skill.trim())
                .filter(skill => skill !== '');

            const response = await fetch(`${API_BASE_URL}/volunteers`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${storedUser.token}`
                },
                body: JSON.stringify({
                    name: volunteerFormData.name,
                    email: volunteerFormData.email,
                    phone: volunteerFormData.phone,
                    skillsJson: JSON.stringify(skillsArray),
                    availability: volunteerFormData.availability,
                    assignedTasks: Number(volunteerFormData.assignedTasks)
                })
            });

            const responseText = await response.text();

            let data = {};
            try {
                data = responseText ? JSON.parse(responseText) : {};
            } catch {
                data = { message: responseText };
            }

            if (!response.ok) {
                throw new Error(
                    data.message || data.title || responseText ||
                    'Failed to create volunteer.'
                );
            }

            setVolunteers(prev =>
                [...prev, data].sort((a, b) =>
                    String(a.name ?? a.Name ?? '').localeCompare(
                        String(b.name ?? b.Name ?? '')
                    )
                )
            );

            setVolunteerMessage('Volunteer added successfully!');
            setVolunteerMessageType('success');

            setVolunteerFormData({
                name: '',
                email: '',
                phone: '',
                skills: '',
                availability: 'Available Now',
                assignedTasks: 0
            });

        } catch (err) {
            setVolunteerMessage(err.message);
            setVolunteerMessageType('error');
        } finally {
            setVolunteerSaving(false);
        }
    };

    const handleEditVolunteer = (volunteer) => {
        const volunteerId = volunteer.id ?? volunteer.Id;

        const skillsJson =
            volunteer.skillsJson ?? volunteer.SkillsJson ?? '[]';

        let skillsText = '';

        try {
            const parsedSkills = JSON.parse(skillsJson);

            skillsText = Array.isArray(parsedSkills)
                ? parsedSkills.join(', ')
                : skillsJson;
        } catch {
            skillsText = skillsJson;
        }

        setEditingVolunteerId(volunteerId);

        setVolunteerFormData({
            name: volunteer.name ?? volunteer.Name ?? '',
            email: volunteer.email ?? volunteer.Email ?? '',
            phone: volunteer.phone ?? volunteer.Phone ?? '',
            skills: skillsText,
            availability:
                volunteer.availability ?? volunteer.Availability ?? 'Available Now',
            assignedTasks:
                volunteer.assignedTasks ?? volunteer.AssignedTasks ?? 0
        });

        setVolunteerMessage('');
    };


    const handleUpdateVolunteer = async (e) => {
        e.preventDefault();

        if (!editingVolunteerId) return;

        try {
            setVolunteerSaving(true);
            setVolunteerMessage('');

            const storedUser = JSON.parse(
                localStorage.getItem('aidbridge_user') || '{}'
            );

            if (!storedUser.token) {
                throw new Error('Please login again.');
            }

            const skillsArray = volunteerFormData.skills
                .split(',')
                .map(skill => skill.trim())
                .filter(skill => skill !== '');

            const response = await fetch(
                `${API_BASE_URL}/volunteers/${encodeURIComponent(editingVolunteerId)}`,
                {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${storedUser.token}`
                    },
                    body: JSON.stringify({
                        name: volunteerFormData.name,
                        email: volunteerFormData.email,
                        phone: volunteerFormData.phone,
                        skillsJson: JSON.stringify(skillsArray),
                        availability: volunteerFormData.availability,
                        assignedTasks: Number(volunteerFormData.assignedTasks)
                    })
                }
            );

            const responseText = await response.text();

            let data = {};
            try {
                data = responseText ? JSON.parse(responseText) : {};
            } catch {
                data = { message: responseText };
            }

            if (!response.ok) {
                throw new Error(
                    data.message || data.title || responseText ||
                    'Failed to update volunteer.'
                );
            }

            setVolunteers(prev =>
                prev.map(volunteer =>
                    (volunteer.id ?? volunteer.Id) === editingVolunteerId
                        ? data
                        : volunteer
                )
            );

            setVolunteerMessage('Volunteer updated successfully!');
            setVolunteerMessageType('success');

            setEditingVolunteerId(null);

            setVolunteerFormData({
                name: '',
                email: '',
                phone: '',
                skills: '',
                availability: 'Available Now',
                assignedTasks: 0
            });

        } catch (err) {
            setVolunteerMessage(err.message);
            setVolunteerMessageType('error');
        } finally {
            setVolunteerSaving(false);
        }
    };

    const handleDeleteVolunteer = async (volunteer) => {
        const volunteerId = volunteer.id ?? volunteer.Id;
        const volunteerName = volunteer.name ?? volunteer.Name;

        const confirmed = window.confirm(
            `Are you sure you want to delete ${volunteerName}?`
        );

        if (!confirmed) return;

        try {
            setDeletingVolunteerId(volunteerId);
            setVolunteerMessage('');

            const storedUser = JSON.parse(
                localStorage.getItem('aidbridge_user') || '{}'
            );

            if (!storedUser.token) {
                throw new Error('Please login again.');
            }

            const response = await fetch(
                `${API_BASE_URL}/volunteers/${encodeURIComponent(volunteerId)}`,
                {
                    method: 'DELETE',
                    headers: {
                        Authorization: `Bearer ${storedUser.token}`
                    }
                }
            );

            const responseText = await response.text();

            let data = {};
            try {
                data = responseText ? JSON.parse(responseText) : {};
            } catch {
                data = { message: responseText };
            }

            if (!response.ok) {
                throw new Error(
                    data.message || data.title || 'Failed to delete volunteer.'
                );
            }

            setVolunteers(prev =>
                prev.filter(v => (v.id ?? v.Id) !== volunteerId)
            );

            if (editingVolunteerId === volunteerId) {
                setEditingVolunteerId(null);
                setVolunteerFormData({
                    name: '',
                    email: '',
                    phone: '',
                    skills: '',
                    availability: 'Available Now',
                    assignedTasks: 0
                });
            }

            setVolunteerMessage(
                data.message || 'Volunteer deleted successfully!'
            );
            setVolunteerMessageType('success');

        } catch (err) {
            setVolunteerMessage(err.message);
            setVolunteerMessageType('error');
        } finally {
            setDeletingVolunteerId(null);
        }
    };

    const handleAssignTask = async (volunteer) => {
    const volunteerId = volunteer.id ?? volunteer.Id;

    try {
        setAssigningVolunteerId(volunteerId);
        setVolunteerMessage('');

        const storedUser = JSON.parse(
            localStorage.getItem('aidbridge_user') || '{}'
        );

        if (!storedUser.token) {
            throw new Error('Please login again.');
        }

        const response = await fetch(
            `${API_BASE_URL}/volunteers/${encodeURIComponent(volunteerId)}/assign`,
            {
                method: 'PATCH',
                headers: {
                    Authorization: `Bearer ${storedUser.token}`
                }
            }
        );

        const responseText = await response.text();

        let data = {};
        try {
            data = responseText ? JSON.parse(responseText) : {};
        } catch {
            data = { message: responseText };
        }

        if (!response.ok) {
            throw new Error(
                data.message || data.title ||
                'Failed to assign task.'
            );
        }

        setVolunteers(prev =>
            prev.map(v =>
                (v.id ?? v.Id) === volunteerId ? data : v
            )
        );

        setVolunteerMessage('Task assigned successfully!');
        setVolunteerMessageType('success');

    } catch (err) {
        setVolunteerMessage(err.message);
        setVolunteerMessageType('error');
    } finally {
        setAssigningVolunteerId(null);
    }
    };
    const handleUpdateAvailability = async (volunteer) => {
        const volunteerId = volunteer.id ?? volunteer.Id;

        const status =
            availabilitySelections[volunteerId] ??
            volunteer.availability ??
            volunteer.Availability ??
            'Available Now';

        try {
            setUpdatingAvailabilityId(volunteerId);
            setVolunteerMessage('');

            const storedUser = JSON.parse(
                localStorage.getItem('aidbridge_user') || '{}'
            );

            if (!storedUser.token) {
                throw new Error('Please login again.');
            }

            const response = await fetch(
                `${API_BASE_URL}/volunteers/${encodeURIComponent(volunteerId)}/availability?status=${encodeURIComponent(status)}`,
                {
                    method: 'PATCH',
                    headers: {
                        Authorization: `Bearer ${storedUser.token}`
                    }
                }
            );

            const responseText = await response.text();

            let data = {};
            try {
                data = responseText ? JSON.parse(responseText) : {};
            } catch {
                data = { message: responseText };
            }

            if (!response.ok) {
                throw new Error(
                    data.message || data.title ||
                    'Failed to update availability.'
                );
            }

            setVolunteers(prev =>
                prev.map(v =>
                    (v.id ?? v.Id) === volunteerId ? data : v
                )
            );

            setAvailabilitySelections(prev => ({
                ...prev,
                [volunteerId]: status
            }));

            setVolunteerMessage('Volunteer availability updated successfully!');
            setVolunteerMessageType('success');

        } catch (err) {
            setVolunteerMessage(err.message);
            setVolunteerMessageType('error');
        } finally {
            setUpdatingAvailabilityId(null);
        }
    };
    return (
        <div className="space-y-6">

            <div>
                <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                    Volunteers Roster
                </h1>
                <p className="text-slate-500 mt-1">
                    Manage volunteers, availability and assigned tasks.
                </p>
            </div>


            {/* Add Volunteer Form */}
            {(user?.role === 'Admin' || user?.role === 'Coordinator') && (
                <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-5">

                <h2 className="text-lg font-semibold mb-5 text-slate-900 dark:text-white">
                    Add New Volunteer
                </h2>

                <form
                    onSubmit={
                        editingVolunteerId
                            ? handleUpdateVolunteer
                            : handleCreateVolunteer
                    }
                    className="space-y-4"
                >

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                        <div>
                            <label className="block text-sm font-medium mb-2">
                                Volunteer Name *
                            </label>
                            <input
                                type="text"
                                required
                                value={volunteerFormData.name}
                                onChange={(e) => setVolunteerFormData({
                                    ...volunteerFormData,
                                    name: e.target.value
                                })}
                                placeholder="Enter volunteer name"
                                className="w-full p-3 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium mb-2">
                                Email Address
                            </label>
                            <input
                                type="email"
                                value={volunteerFormData.email}
                                onChange={(e) => setVolunteerFormData({
                                    ...volunteerFormData,
                                    email: e.target.value
                                })}
                                placeholder="Enter email address"
                                className="w-full p-3 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium mb-2">
                                Phone Number
                            </label>
                            <input
                                type="text"
                                value={volunteerFormData.phone}
                                onChange={(e) => setVolunteerFormData({
                                    ...volunteerFormData,
                                    phone: e.target.value
                                })}
                                placeholder="Enter phone number"
                                className="w-full p-3 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium mb-2">
                                Skills (comma separated)
                            </label>
                            <input
                                type="text"
                                value={volunteerFormData.skills}
                                onChange={(e) => setVolunteerFormData({
                                    ...volunteerFormData,
                                    skills: e.target.value
                                })}
                                placeholder="First Aid, Driving, Cooking"
                                className="w-full p-3 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium mb-2">
                                Availability
                            </label>
                            <select
                                value={volunteerFormData.availability}
                                onChange={(e) => setVolunteerFormData({
                                    ...volunteerFormData,
                                    availability: e.target.value
                                })}
                                className="w-full p-3 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700"
                            >
                                <option value="Available Now">Available Now</option>
                                <option value="On Shift">On Shift</option>
                                <option value="Unavailable">Unavailable</option>
                            </select>
                        </div>

                        <div>
                            <label className="block text-sm font-medium mb-2">
                                Assigned Tasks
                            </label>
                            <input
                                type="number"
                                min="0"
                                value={volunteerFormData.assignedTasks}
                                onChange={(e) => setVolunteerFormData({
                                    ...volunteerFormData,
                                    assignedTasks: e.target.value
                                })}
                                className="w-full p-3 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700"
                            />
                        </div>

                    </div>

                    {volunteerMessage && (
                        <p className={
                            volunteerMessageType === 'success'
                                ? 'text-green-500 font-medium'
                                : 'text-red-500 font-medium'
                        }>
                            {volunteerMessage}
                        </p>
                    )}

                    <button
                        type="submit"
                        disabled={volunteerSaving}
                        className="px-6 py-3 bg-teal-600 hover:bg-teal-700 text-white font-semibold rounded-lg disabled:opacity-50"
                    >
                        {volunteerSaving
                            ? 'Saving...'
                            : editingVolunteerId
                                ? 'Update Volunteer'
                                : 'Add Volunteer'}
                    </button>

                </form>
            </div>
            )}

            <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-5">

                <h2 className="text-lg font-semibold mb-4 text-slate-900 dark:text-white">
                    Volunteer List ({volunteers.length})
                </h2>

                {loading && (
                    <p className="text-slate-500">Loading volunteers...</p>
                )}

                {error && (
                    <p className="text-red-500">{error}</p>
                )}

                {!loading && !error && (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">

                            <thead className="bg-slate-100 dark:bg-slate-800">
                                <tr>
                                    <th className="p-3">Volunteer ID</th>
                                    <th className="p-3">Name</th>
                                    <th className="p-3">Email</th>
                                    <th className="p-3">Phone</th>
                                    <th className="p-3">Skills</th>
                                    <th className="p-3">Availability</th>
                                    <th className="p-3">Update Availability</th>
                                    <th className="p-3">Assigned Tasks</th>
                                    <th className="p-3">Actions</th>
                                </tr>
                            </thead>

                            <tbody>
                                {volunteers.length === 0 ? (
                                    <tr>
                                        <td colSpan="7" className="p-5 text-center text-slate-500">
                                            No volunteers found.
                                        </td>
                                    </tr>
                                ) : (
                                    volunteers.map((volunteer) => {
                                        const skillsJson =
                                            volunteer.skillsJson ??
                                            volunteer.SkillsJson ?? '[]';

                                        let skillsText = skillsJson;

                                        try {
                                            const parsed = JSON.parse(skillsJson);
                                            if (Array.isArray(parsed)) {
                                                skillsText = parsed.join(', ');
                                            }
                                        } catch {
                                            // Display the original value
                                        }

                                        return (
                                            <tr
                                                key={volunteer.id ?? volunteer.Id}
                                                className="border-b border-slate-200 dark:border-slate-700"
                                            >
                                                <td className="p-3">
                                                    {volunteer.id ?? volunteer.Id}
                                                </td>
                                                <td className="p-3">
                                                    {volunteer.name ?? volunteer.Name}
                                                </td>
                                                <td className="p-3">
                                                    {volunteer.email ?? volunteer.Email}
                                                </td>
                                                <td className="p-3">
                                                    {volunteer.phone ?? volunteer.Phone}
                                                </td>
                                                <td className="p-3">
                                                    {skillsText}
                                                </td>
                                                <td className="p-3">
                                                    {volunteer.availability ?? volunteer.Availability}
                                                </td>
                                                <td className="p-3">
                                                    <div className="flex flex-col gap-2 min-w-36">

                                                        <select
                                                            value={
                                                                availabilitySelections[volunteer.id ?? volunteer.Id] ??
                                                                volunteer.availability ??
                                                                volunteer.Availability ??
                                                                'Available Now'
                                                            }
                                                            onChange={(e) =>
                                                                setAvailabilitySelections(prev => ({
                                                                    ...prev,
                                                                    [volunteer.id ?? volunteer.Id]: e.target.value
                                                                }))
                                                            }
                                                            className="p-2 rounded-lg bg-slate-800 text-white border border-slate-600"
                                                        >
                                                            <option value="Available Now">Available Now</option>
                                                            <option value="On Shift">On Shift</option>
                                                            <option value="Unavailable">Unavailable</option>
                                                        </select>

                                                        <button
                                                            type="button"
                                                            onClick={() => handleUpdateAvailability(volunteer)}
                                                            disabled={
                                                                updatingAvailabilityId === (volunteer.id ?? volunteer.Id)
                                                            }
                                                            className="px-3 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg disabled:opacity-50"
                                                        >
                                                            {updatingAvailabilityId === (volunteer.id ?? volunteer.Id)
                                                                ? 'Updating...'
                                                                : 'Update Status'}
                                                        </button>

                                                    </div>
                                                </td>
                                                <td className="p-3">
                                                    {volunteer.assignedTasks ?? volunteer.AssignedTasks}
                                                </td>
                                                <td className="p-3">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleEditVolunteer(volunteer)}
                                                        className="px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg"
                                                    >
                                                        Edit
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleDeleteVolunteer(volunteer)}
                                                        disabled={
                                                            deletingVolunteerId === (volunteer.id ?? volunteer.Id)
                                                        }
                                                        className="px-3 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg ml-2 disabled:opacity-50"
                                                    >
                                                        {deletingVolunteerId === (volunteer.id ?? volunteer.Id)
                                                            ? 'Deleting...'
                                                            : 'Delete'}
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleAssignTask(volunteer)}
                                                        disabled={
                                                            assigningVolunteerId === (volunteer.id ?? volunteer.Id) ||
                                                            (volunteer.availability ?? volunteer.Availability) === 'Unavailable'
                                                        }
                                                        className="px-3 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-lg ml-2 disabled:opacity-50"
                                                    >
                                                        {assigningVolunteerId === (volunteer.id ?? volunteer.Id)
                                                            ? 'Assigning...'
                                                            : 'Assign Task'}
                                                    </button>
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>

                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}


function NotificationsPage() {
    const [notifications, setNotifications] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [actionError, setActionError] = useState('');
    const [updatingId, setUpdatingId] = useState(null);

    // Load notifications from backend
    const fetchNotifications = async () => {
        try {
            setError('');

            const userData = JSON.parse(
                localStorage.getItem('aidbridge_user') || '{}'
            );

            if (!userData.token) {
                throw new Error('Please login again.');
            }

            const response = await fetch(
                `${API_BASE_URL}/notifications`,
                {
                    headers: {
                        Authorization: `Bearer ${userData.token}`
                    }
                }
            );

            if (!response.ok) {
                throw new Error('Failed to load notifications.');
            }

            const data = await response.json();

            setNotifications(Array.isArray(data) ? data : []);

        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchNotifications();
    }, []);

    // Mark notification as Read or Unread
    const handleToggleRead = async (notification) => {
        const notificationId = notification.id ?? notification.Id;
        const currentRead = notification.read ?? notification.Read ?? false;
        const nextRead = !currentRead;

        try {
            setUpdatingId(notificationId);
            setActionError('');

            const userData = JSON.parse(
                localStorage.getItem('aidbridge_user') || '{}'
            );

            if (!userData.token) {
                throw new Error('Please login again.');
            }

            const response = await fetch(
                `${API_BASE_URL}/notifications/${encodeURIComponent(notificationId)}/read?isRead=${nextRead}`,
                {
                    method: 'PATCH',
                    headers: {
                        Authorization: `Bearer ${userData.token}`
                    }
                }
            );

            if (!response.ok) {
                throw new Error('Failed to update notification status.');
            }

            // Update the notification immediately in the UI
            setNotifications(prev =>
                prev.map(item =>
                    (item.id ?? item.Id) === notificationId
                        ? { ...item, read: nextRead }
                        : item
                )
            );

        } catch (err) {
            setActionError(err.message);
        } finally {
            setUpdatingId(null);
        }
    };

    const unreadCount = notifications.filter(
        notification => !(notification.read ?? notification.Read ?? false)
    ).length;

    if (loading) {
        return (
            <div className="p-6">
                <h2 className="text-2xl font-bold">Notifications</h2>
                <p className="mt-4">Loading notifications...</p>
            </div>
        );
    }

    return (
        <div className="p-6">

            <div className="flex flex-wrap justify-between items-center gap-4 mb-6">

                <div>
                    <h2 className="text-2xl font-bold">
                        Notifications
                    </h2>

                    <p className="text-sm text-slate-400 mt-1">
                        View and manage your system notifications.
                    </p>
                </div>

                <div className="px-4 py-2 rounded-full bg-teal-900/40 text-teal-400 font-semibold">
                    Unread: {unreadCount}
                </div>

            </div>

            {error && (
                <div className="p-4 mb-4 rounded-lg bg-red-900/30 text-red-400">
                    {error}
                </div>
            )}

            {actionError && (
                <div className="p-4 mb-4 rounded-lg bg-red-900/30 text-red-400">
                    {actionError}
                </div>
            )}

            {notifications.length === 0 ? (

                <div className="p-5 rounded-lg border border-slate-600 text-slate-400">
                    No notifications found.
                </div>

            ) : (

                <div className="space-y-4">

                    {notifications.map(notification => {

                        const notificationId =
                            notification.id ?? notification.Id;

                        const isRead =
                            notification.read ?? notification.Read ?? false;

                        const title =
                            notification.title ?? notification.Title;

                        const message =
                            notification.message ?? notification.Message;

                        const dateValue =
                            notification.createdAt ??
                            notification.CreatedAt ??
                            notification.timestamp ??
                            notification.Timestamp;

                        return (
                            <div
                                key={notificationId}
                                className={`p-5 rounded-xl border ${isRead
                                        ? 'border-slate-700 bg-slate-800/50'
                                        : 'border-teal-500 bg-teal-900/10'
                                    }`}
                            >

                                <div className="flex flex-wrap justify-between items-center gap-3 mb-3">

                                    <h3 className="text-lg font-bold text-white">
                                        {title}
                                    </h3>

                                    <span
                                        className={`px-3 py-1 rounded-full text-xs font-bold ${isRead
                                                ? 'bg-slate-700 text-slate-300'
                                                : 'bg-teal-800 text-teal-300'
                                            }`}
                                    >
                                        {isRead ? 'READ' : 'UNREAD'}
                                    </span>

                                </div>

                                <p className="text-slate-300">
                                    {message}
                                </p>

                                <p className="text-xs mt-3 text-slate-400">
                                    {dateValue
                                        ? new Date(dateValue).toLocaleString()
                                        : ''}
                                </p>

                                <div className="mt-4">

                                    <button
                                        type="button"
                                        onClick={() =>
                                            handleToggleRead(notification)
                                        }
                                        disabled={updatingId === notificationId}
                                        className={`px-4 py-2 rounded-lg text-white font-semibold disabled:opacity-50 ${isRead
                                                ? 'bg-slate-600 hover:bg-slate-700'
                                                : 'bg-teal-600 hover:bg-teal-700'
                                            }`}
                                    >
                                        {updatingId === notificationId
                                            ? 'Updating...'
                                            : isRead
                                                ? 'Mark as Unread'
                                                : 'Mark as Read'}
                                    </button>

                                </div>

                            </div>
                        );
                    })}

                </div>
            )}

        </div>
    );
}


const INITIAL_REQUESTS = [
  {
    id: 'REQ-2026-001',
    fullName: 'Maria Santos',
    phone: '+1 (555) 234-5678',
    email: 'maria.santos@example.com',
    category: 'Emergency Shelter',
    description: 'Home roof damaged in flash flooding. Family of 5 including 2 infants needs immediate shelter and warm blankets.',
    peopleCount: 5,
    urgency: 'Critical',
    address: '142 Riverside Drive, District 3',
    lat: 6.9271,
    lng: 79.8612,
    status: 'Pending Review',
    priorityScore: 92,
    createdAt: '2026-10-28 08:30',
    vulnerabilityFlags: ['Infants Present', 'Structure Unsafe', 'No Alternative Shelter']
  },
  {
    id: 'REQ-2026-002',
    fullName: 'David Chen',
    phone: '+1 (555) 876-5432',
    email: 'david.c@example.com',
    category: 'Medical Support',
    description: 'Elderly diabetic patient requires insulin storage assistance and daily dressing changes following flood evacuation.',
    peopleCount: 2,
    urgency: 'High',
    address: '88 Community Center Blvd, Shelter B',
    lat: 6.9150,
    lng: 79.8550,
    status: 'Approved',
    priorityScore: 84,
    createdAt: '2026-10-28 09:15',
    vulnerabilityFlags: ['Elderly', 'Chronic Medical Condition']
  },
  {
    id: 'REQ-2026-003',
    fullName: 'Aisha Rahman',
    phone: '+1 (555) 345-6789',
    email: 'aisha.r@example.com',
    category: 'Food & Water',
    description: 'Clean drinking water and dry ration packs needed for 12 community members trapped in block 4.',
    peopleCount: 12,
    urgency: 'Medium',
    address: '45 Pine Hill Road, East Ward',
    lat: 6.9350,
    lng: 79.8700,
    status: 'Dispatched',
    priorityScore: 68,
    createdAt: '2026-10-27 16:45',
    vulnerabilityFlags: ['Water Source Contaminated']
  }
];

const INITIAL_RESOURCES = [
  { id: 'RES-01', name: 'Clean Drinking Water (10L)', category: 'Water', totalQuantity: 1200, availableQuantity: 450, unit: 'Cans' },
  { id: 'RES-02', name: 'Emergency Food Ration Kit', category: 'Food', totalQuantity: 850, availableQuantity: 310, unit: 'Packs' },
  { id: 'RES-03', name: 'First Aid Trauma Kits', category: 'Medical', totalQuantity: 300, availableQuantity: 85, unit: 'Kits' },
  { id: 'RES-04', name: 'Family All-Weather Tents', category: 'Shelter', totalQuantity: 150, availableQuantity: 24, unit: 'Units' },
  { id: 'RES-05', name: 'Thermal Wool Blankets', category: 'Bedding', totalQuantity: 900, availableQuantity: 180, unit: 'Units' }
];

const INITIAL_SHELTERS = [
  { id: 'SHL-01', name: 'Central High School Gymnasium', address: '500 Education Blvd', lat: 6.9200, lng: 79.8600, totalCapacity: 250, occupied: 195, manager: 'Sarah Jenkins', contact: '+1 555-0192', status: 'Active' },
  { id: 'SHL-02', name: 'Civic Community Center', address: '120 Main Street', lat: 6.9100, lng: 79.8500, totalCapacity: 120, occupied: 110, manager: 'Carlos Gomez', contact: '+1 555-0188', status: 'Near Capacity' },
  { id: 'SHL-03', name: 'Northside Armory Complex', address: '88 Military Rd', lat: 6.9400, lng: 79.8750, totalCapacity: 400, occupied: 140, manager: 'Lt. Dan Vance', contact: '+1 555-0144', status: 'Active' }
];

const INITIAL_DONATIONS = [
  { id: 'DON-101', donorName: 'Apex Health Foundation', type: 'Supplies', category: 'Medical', details: '150 First Aid Trauma Packs', amount: '$5,000 Equiv.', date: '2026-10-26', status: 'Distributed' },
  { id: 'DON-102', donorName: 'Metro Rotary Club', type: 'Financial', category: 'Fund', details: 'Emergency logistics grant', amount: '$12,500 USD', date: '2026-10-27', status: 'Allocated' },
  { id: 'DON-103', donorName: 'Global Water Relief', type: 'Supplies', category: 'Water', details: '500 Clean Water Canisters (10L)', amount: '$3,200 Equiv.', date: '2026-10-28', status: 'In Warehouse' }
];

const INITIAL_VOLUNTEERS = [
  { id: 'VOL-101', name: 'Elena Rostova', email: 'elena.r@aidbridge.org', phone: '+1 555-6677', skills: ['First Aid', 'Medical Triage'], availability: 'Available Now', assignedTasks: 2 },
  { id: 'VOL-102', name: 'Marcus Vance', email: 'marcus.v@aidbridge.org', phone: '+1 555-8899', skills: ['Heavy Rigging', '4x4 Logistics'], availability: 'On Shift', assignedTasks: 1 }
];

const INITIAL_NOTIFICATIONS = [
  { id: 'NOT-1', title: 'Critical Urgency Request Submitted', message: 'New shelter request REQ-2026-001 flagged with priority score 92.', timestamp: '10 mins ago', read: false },
  { id: 'NOT-2', title: 'Shelter Alert', message: 'Civic Community Center is at 91% capacity limit.', timestamp: '1 hour ago', read: false }
];

// ==========================================
// 2. AUTHENTICATION & THEME CONTEXT
// ==========================================

const AuthContext = createContext(null);

const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(() => {
        const saved = localStorage.getItem('aidbridge_user');
        return saved ? JSON.parse(saved) : null;
    });

  const [darkMode, setDarkMode] = useState(() => {
    const savedTheme = localStorage.getItem('aidbridge_theme');
    if (savedTheme) return savedTheme === 'dark';
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  useEffect(() => {
    localStorage.setItem('aidbridge_theme', darkMode ? 'dark' : 'light');
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  const toggleDarkMode = () => setDarkMode(prev => !prev);

  const login = (userData) => {
    setUser(userData);
    localStorage.setItem('aidbridge_user', JSON.stringify(userData));
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('aidbridge_user');
  };

  const updateUserProfile = (updatedFields) => {
    setUser(prev => {
      const next = { ...prev, ...updatedFields };
      localStorage.setItem('aidbridge_user', JSON.stringify(next));
      return next;
    });
  };

 

  return (
    <AuthContext.Provider value={{ user, login, logout, updateUserProfile,  darkMode, toggleDarkMode }}>
      {children}
    </AuthContext.Provider>
  );
};

const useAuth = () => useContext(AuthContext);

// ==========================================
// 3. SVG ICONS & BRANDING LOGOF
// ==========================================

const Icon = ({ name, className = "w-5 h-5", onClick }) => {
  const icons = {
    shield: <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />,
    heart: <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />,
    box: <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />,
    users: <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm13 10v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />,
    home: <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />,
    bell: <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0" />,
    activity: <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />,
    checkCircle: <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14M22 4 12 14.01l-3-3" />,
    alertTriangle: <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3zM12 9v4M12 17h.01" />,
    clock: <path d="M12 6v6l4 2M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z" />,
    search: <path d="m21 21-4.35-4.35M19 11a8 8 0 1 1-16 0 8 8 0 0 1 16 0z" />,
    plus: <path d="M5 12h14M12 5v14" />,
    user: <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z" />,
    logOut: <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />,
    fileText: <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2zM14 2v6h6" />,
    mapPin: <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0zM12 10a2 2 0 1 0 0-4 2 2 0 0 0 0 4z" />,
    phone: <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />,
    mail: <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2zM22 6l-10 7L2 6" />,
    eye: <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z" />,
    eyeOff: <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24M1 1l22 22" />,
    sun: <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10z" />,
    moon: <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />,
    cpu: <path d="M18 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zM9 9h6v6H9zM15 2v2M9 2v2M15 20v2M9 20v2M2 15h2M2 9h2M20 15h2M20 9h2" />,
    map: <polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6" />,
    camera: <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z" />,
    dollarSign: <path d="M12 1v22M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />,
    x: <path d="M18 6 6 18M6 6l12 12" />
  };

  return (
    <svg 
      xmlns="http://www.w3.org/2000/svg" 
      viewBox="0 0 24 24" 
      fill="none" 
      stroke="currentColor" 
      strokeWidth="2" 
      strokeLinecap="round" 
      strokeLinejoin="round" 
      className={className}
      onClick={onClick}
    >
      {icons[name] || <circle cx="12" cy="12" r="10" />}
    </svg>
  );
};

// Official AidBridge Branding Logo matching Screenshot 3
const AidBridgeLogo = ({ className = "h-8" }) => (
  <div className={`flex items-center gap-2.5 select-none ${className}`}>
    <div className="relative w-9 h-9 rounded-xl bg-gradient-to-tr from-[#0F766E] via-[#14B8A6] to-[#2DD4BF] p-0.5 shadow-md flex items-center justify-center shrink-0">
      <div className="w-full h-full bg-[#0F766E] rounded-[10px] flex items-center justify-center relative overflow-hidden">
        {/* Abstracted AB Bridge & People Arc Icon matching Screenshot 3 */}
        <svg viewBox="0 0 100 100" className="w-7 h-7 text-white fill-current">
          <circle cx="50" cy="22" r="8" />
          <circle cx="28" cy="32" r="6" />
          <circle cx="72" cy="32" r="6" />
          <path d="M 20,48 Q 50,28 80,48 Q 80,54 75,54 Q 50,38 25,54 Q 20,54 20,48 Z" />
          <path d="M 18,80 L 38,52 L 52,52 L 36,80 Z" />
          <path d="M 46,80 L 46,52 L 78,52 C 84,52 86,64 80,68 C 76,71 84,80 84,80 L 68,80 L 62,70 L 58,70 L 58,80 Z M 58,60 L 66,60 C 68,60 70,58 68,56 C 66,54 62,54 58,54 Z" />
        </svg>
      </div>
    </div>
    <div className="flex items-center font-black tracking-tight text-xl font-sans">
      <span className="text-[#17212F] dark:text-white">Aid</span>
      <span className="text-[#0F766E] dark:text-[#2DD4BF]">Bridge</span>
    </div>
  </div>
);

// ==========================================
// 4. COMMON REUSABLE UI COMPONENTS
// ==========================================

const StatusBadge = ({ status }) => {
  const styles = {
    'Pending Review': 'bg-[#FEF3C7] text-[#92400E] dark:bg-[#422B12]/80 dark:text-[#FCD34D] border-[#D97706] dark:border-[#92400E]',
    'Approved': 'bg-[#DCFCE7] text-[#166534] dark:bg-[#123524]/80 dark:text-[#86EFAC] border-[#15803D] dark:border-[#166534]',
    'Dispatched': 'bg-[#DBEAFE] text-[#1E40AF] dark:bg-[#172D50]/80 dark:text-[#93C5FD] border-[#2563EB] dark:border-[#1E40AF]',
    'Completed': 'bg-[#F1F5F9] text-[#17212F] dark:bg-[#111C2E] dark:text-[#CBD5E1] border-[#C5D0DC] dark:border-[#2B3A4D]',
    'Rejected': 'bg-[#FEE2E2] text-[#991B1B] dark:bg-[#451A1A]/80 dark:text-[#FCA5A5] border-[#DC2626] dark:border-[#991B1B]'
  };

  return (
    <span className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${styles[status] || 'bg-[#E2E8F0] text-[#334155] dark:bg-[#111C2E] dark:text-[#CBD5E1]'}`}>
      {status}
    </span>
  );
};

const Modal = ({ isOpen, onClose, title, children }) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B1220]/70 backdrop-blur-sm animate-fade-in">
      <div className="bg-white dark:bg-[#111C2E] rounded-2xl shadow-2xl border border-[#DCE4EC] dark:border-[#2B3A4D] w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-6 py-4 bg-[#0B1220] text-white flex justify-between items-center">
          <h3 className="text-lg font-bold flex items-center gap-2">
            <Icon name="shield" className="w-5 h-5 text-[#2DD4BF]" />
            {title}
          </h3>
          <button onClick={onClose} className="p-1 hover:bg-[#1E2B3D] rounded-lg transition-colors text-[#718096] hover:text-white">
            <Icon name="x" className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6 overflow-y-auto space-y-4 text-[#17212F] dark:text-[#CBD5E1]">
          {children}
        </div>
      </div>
    </div>
  );
};

// ==========================================
// 5. NAVIGATION & HEADER
// ==========================================

const HeaderNavbar = ({
    currentRoute,
    navigateTo
}) => {
  const { user, darkMode, toggleDarkMode } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
 

  

  return (
    <>
      <header className="sticky top-0 z-40 bg-white dark:bg-[#111C2E] text-[#17212F] dark:text-white border-b border-[#DCE4EC] dark:border-[#243246] shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          
          {/* Logo matching Screenshot 3 */}
                  <div className="cursor-pointer" onClick={() => navigateTo('/services')}>
            <AidBridgeLogo />
          </div>

          {/* Primary Navigation Bar */}
          <nav className="hidden lg:flex items-center gap-1 text-sm font-semibold">
            {[
              { label: 'Home', route: '/' },
              { label: 'Services', route: '/services' },
              { label: 'How it works', route: '/how-it-works' },
              { label: 'About', route: '/about' },
              { label: 'Contact', route: '/contact' }
            ].map((nav) => {
              const isActive = currentRoute === nav.route;
              return (
                <button
                  key={nav.route}
                  onClick={() => navigateTo(nav.route)}
                  className={`px-4 py-1.5 rounded-full transition-all ${
                    isActive 
                      ? 'bg-[#F0FDFA] dark:bg-[#0F3D3E]/60 text-[#0F766E] dark:text-[#5EEAD4] font-bold' 
                      : 'text-[#526174] dark:text-[#CBD5E1] hover:text-[#0F766E] dark:hover:text-[#2DD4BF]'
                  }`}
                >
                  {nav.label}
                </button>
              );
            })}
          </nav>

          {/* Right Action Controls */}
          <div className="flex items-center gap-3">
            <button 
              onClick={toggleDarkMode}
              className="p-2 rounded-xl bg-[#F1F5F9] dark:bg-[#111C2E] hover:bg-[#E9EFF5] dark:hover:bg-[#243449] text-[#526174] dark:text-[#CBD5E1] transition-colors"
              title={darkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
            >
              <Icon name={darkMode ? "sun" : "moon"} className="w-5 h-5 text-[#D97706]" />
            </button>

            {user ? (
              <div className="flex items-center gap-2">
                <button 
                  onClick={() => navigateTo('/admin-dashboard')}
                  className="px-4 py-2 bg-[#F1F5F9] dark:bg-[#111C2E] hover:bg-[#E9EFF5] dark:hover:bg-[#243449] text-[#17212F] dark:text-white font-bold text-xs rounded-xl transition-all"
                >
                  Dashboard
                </button>
                <button 
                  onClick={() => navigateTo('/login')} 
                  className="w-9 h-9 rounded-full bg-[#0F766E] border-2 border-[#2DD4BF] text-white font-bold text-xs flex items-center justify-center overflow-hidden hover:ring-2 hover:ring-[#5EEAD4] transition-all"
                  title="View Profile"
                >
                  {user.profilePic ? (
                    <img src={user.profilePic} alt="Profile" className="w-full h-full object-cover" />
                  ) : (
                    user.name.charAt(0)
                  )}
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <button 
                  onClick={() => navigateTo('/login')}
                  className="px-4 py-2 bg-[#F1F5F9] dark:bg-[#111C2E] hover:bg-[#E9EFF5] dark:hover:bg-[#243449] text-[#526174] dark:text-[#CBD5E1] text-xs font-bold rounded-xl transition-colors"
                >
                  Login
                </button>
                <button 
                  onClick={() => navigateTo('/request-assistance')}
                  className="px-4 py-2 bg-[#0F766E] hover:bg-[#115E59] text-white text-xs font-bold rounded-xl transition-colors shadow-sm"
                >
                  Request Assistance
                </button>
              </div>
            )}

            <button 
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 text-[#526174] dark:text-[#CBD5E1]"
            >
              <Icon name="activity" className="w-6 h-6" />
            </button>
          </div>
        </div>

        {/* Mobile Dropdown */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-[#DCE4EC] dark:border-[#243246] bg-white dark:bg-[#111C2E] px-4 pt-2 pb-4 space-y-2 text-sm font-medium">
            <button onClick={() => { navigateTo('/'); setMobileMenuOpen(false); }} className="block w-full text-left py-2 text-[#526174] dark:text-[#CBD5E1]">Home</button>
                      <button onClick={() => { navigateTo('/services'); setMobileMenuOpen(false); }} className="block w-full text-left py-2 text-[#526174] dark:text-[#CBD5E1]">Services</button>
                      <button onClick={() => { navigateTo('/how-it-works'); setMobileMenuOpen(false); }} className="block w-full text-left py-2 text-[#526174] dark:text-[#CBD5E1]">How it works</button>
                      <button onClick={() => { navigateTo('/about'); setMobileMenuOpen(false); }} className="block w-full text-left py-2 text-[#526174] dark:text-[#CBD5E1]">About</button>
                      <button onClick={() => { navigateTo('/contact'); setMobileMenuOpen(false); }} className="block w-full text-left py-2 text-[#526174] dark:text-[#CBD5E1]">Contact</button>
          </div>
        )}
      </header>

     
    </>
  );
};

// Sidebar for Dashboard Views
const DashboardSidebar = ({
    currentRoute,
    navigateTo
}) => {
  const { user, logout } = useAuth();

  const navItems = [
    { label: 'Operations Command', route: user?.role === ROLES.CITIZEN ? '/citizen-dashboard' : '/admin-dashboard', icon: 'activity', roles: Object.values(ROLES) },
    { label: 'AI Decision Support', route: '/ai-decision-support', icon: 'cpu', roles: [ROLES.ADMIN, ROLES.COORDINATOR] },
    { label: 'GIS Relief Map', route: '/gis-map', icon: 'map', roles: Object.values(ROLES) },
    { label: 'Resources & Shelters', route: '/resources', icon: 'box', roles: [ROLES.ADMIN, ROLES.COORDINATOR] },
    { label: 'Donation Management', route: '/donations', icon: 'dollarSign', roles: [ROLES.ADMIN, ROLES.COORDINATOR] },
    { label: 'Volunteers Roster', route: '/volunteers', icon: 'users', roles: [ROLES.ADMIN, ROLES.COORDINATOR, ROLES.VOLUNTEER] },
    { label: 'Notifications', route: '/notifications', icon: 'bell', roles: Object.values(ROLES) },
    { label: 'User Management System', route: '/users', icon: 'users', roles: [ROLES.ADMIN] },
    { label: 'My Profile', route: '/profile', icon: 'user', roles: Object.values(ROLES) }
  ];

  const allowedItems = navItems.filter(item => item.roles.includes(user?.role));

  return (
    <aside className="w-64 bg-[#0B1220] text-[#CBD5E1] border-r border-[#243246] flex flex-col justify-between p-4 shrink-0 hidden md:flex rounded-2xl my-2 shadow-lg">
      <div className="space-y-6">
        <div className="p-3 bg-[#111C2E] rounded-xl border border-[#2B3A4D] flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-[#0F766E] text-white font-bold flex items-center justify-center text-sm shadow overflow-hidden">
            {user?.profilePic ? <img src={user.profilePic} alt="User" className="w-full h-full object-cover" /> : user?.name?.charAt(0)}
          </div>
          <div className="overflow-hidden">
            <p className="font-semibold text-white text-sm truncate">{user?.name}</p>
            <span className="inline-block px-2 py-0.5 bg-[#0F3D3E] text-[#2DD4BF] border border-[#145354] text-[10px] font-medium rounded-md uppercase tracking-wider">
              {user?.role}
            </span>
          </div>
        </div>

        <nav className="space-y-1">
          {allowedItems.map((item) => {
            const active = currentRoute === item.route;
            return (
              <button
                key={item.route}
                onClick={() => {
                    if (typeof navigateTo === 'function') {
                        navigateTo(item.route);
                    }
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                  active 
                    ? 'bg-[#0F766E] text-white shadow-md' 
                    : 'hover:bg-[#1E2B3D] text-[#718096] hover:text-[#F8FAFC]'
                }`}
              >
                <Icon name={item.icon} className={`w-4 h-4 ${active ? 'text-white' : 'text-[#718096]'}`} />
                {item.label}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="pt-4 border-t border-[#243246]">
        <button 
          onClick={logout}
          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-[#F87171] hover:bg-[#451A1A]/30 transition-colors"
        >
          <Icon name="logOut" className="w-4 h-4" />
          Sign Out
        </button>
      </div>
    </aside>
  );
};

// Footer Component
const Footer = ({ navigateTo }) => {
    return (
        <footer className="bg-[#0B1220] text-[#718096] border-t border-[#243246] mt-16 text-xs">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 md:grid-cols-4 gap-8">

                <div className="space-y-3">
                    <AidBridgeLogo className="h-8" />

                    <p className="text-[#718096] leading-relaxed mt-2">
                        Integrated Emergency Humanitarian Assistance Coordination Platform for disaster relief management.
                    </p>
                </div>

                <div>
                    <h4 className="text-white font-semibold mb-3">
                        Quick Navigation
                    </h4>

                    <ul className="space-y-2">
                        <li>
                            <button
                                onClick={() => navigateTo('/')}
                                className="hover:text-white"
                            >
                                Home Portal
                            </button>
                        </li>

                        <li>
                            <button
                                onClick={() => navigateTo('/how-it-works')}
                                className="hover:text-white"
                            >
                                How it works
                            </button>
                        </li>

                        <li>
                            <button
                                onClick={() => navigateTo('/about')}
                                className="hover:text-white"
                            >
                                About
                            </button>
                        </li>

                        <li>
                            <button
                                onClick={() => navigateTo('/contact')}
                                className="hover:text-white"
                            >
                                Contact
                            </button>
                        </li>
                    </ul>
                </div>

                <div>
                    <h3 className="text-sm font-bold text-white mb-4">
                        Emergency Services
                    </h3>

                    <div className="space-y-2 text-sm text-[#94A3B8]">
                        <p>🚨 Emergency Assistance</p>
                        <p>🏠 Shelter & Resource Support</p>
                        <p>🤝 Volunteer Coordination</p>
                    </div>
                </div>

                <div>
                    <h4 className="text-white font-semibold mb-3">
                        Emergency Hotline
                    </h4>

                    <p className="text-[#2DD4BF] font-bold text-base mb-1">
                        +94 11 000 0000
                    </p>

                    <p className="text-[#718096]">
                        Head Office: Colombo, Sri Lanka
                    </p>
                </div>

            </div>

            <div className="border-t border-[#243246] py-4 text-center text-[#718096]">
                © 2026 AidBridge Humanitarian Management System.
            </div>
        </footer>
    );
};

// ==========================================
// 6. PAGE COMPONENTS
// ==========================================

// --- PAGE 1: CONTACT PAGE (MATCHES SCREENSHOT 1 EXACTLY) ---
const ContactPage = () => {
  return (
    <div className="max-w-6xl mx-auto px-4 py-16 text-center space-y-12">
      {/* Section Header matching Screenshot 1 */}
      <div className="space-y-3 max-w-2xl mx-auto">
        <span className="text-xs font-bold tracking-widest text-[#0F766E] dark:text-[#2DD4BF] uppercase">
          CONTACT
        </span>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-[#17212F] dark:text-white">
          Get in touch
        </h1>
        <p className="text-[#718096] dark:text-[#94A3B8] text-sm">
          Sample contact details for this demonstration project.
        </p>
      </div>

      {/* 4 Cards Single Horizontal Row matching Screenshot 1 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 text-left">
        {/* Card 1: Email */}
        <div className="bg-[#F7F9FC]/80 dark:bg-[#111C2E]/80 p-6 rounded-2xl border border-[#E8EDF2] dark:border-[#2B3A4D]/60 shadow-sm flex items-start gap-4">
          <div className="text-[#0F766E] dark:text-[#2DD4BF] shrink-0 mt-1">
            <Icon name="mail" className="w-6 h-6" />
          </div>
          <div className="space-y-1 overflow-hidden">
            <h3 className="font-bold text-[#17212F] dark:text-white text-base">Email</h3>
            <a href="mailto:contact@aidbridge.org" className="text-[#0F766E] dark:text-[#2DD4BF] text-sm underline break-all block hover:text-[#0F766E]">
             contact@aidbridge.org
            </a>
          </div>
        </div>

        {/* Card 2: Phone */}
        <div className="bg-[#F7F9FC]/80 dark:bg-[#111C2E]/80 p-6 rounded-2xl border border-[#E8EDF2] dark:border-[#2B3A4D]/60 shadow-sm flex items-start gap-4">
          <div className="text-[#0F766E] dark:text-[#2DD4BF] shrink-0 mt-1">
            <Icon name="phone" className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h3 className="font-bold text-[#17212F] dark:text-white text-base">Phone</h3>
            <p className="text-[#526174] dark:text-[#CBD5E1] text-sm">
              +94 752701044
            </p>
          </div>
        </div>

        {/* Card 3: Head office */}
        <div className="bg-[#F7F9FC]/80 dark:bg-[#111C2E]/80 p-6 rounded-2xl border border-[#E8EDF2] dark:border-[#2B3A4D]/60 shadow-sm flex items-start gap-4">
          <div className="text-[#0F766E] dark:text-[#2DD4BF] shrink-0 mt-1">
            <Icon name="mapPin" className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h3 className="font-bold text-[#17212F] dark:text-white text-base">Head office</h3>
            <p className="text-[#526174] dark:text-[#CBD5E1] text-sm">
              Colombo, Sri Lanka
            </p>
          </div>
        </div>

        {/* Card 4: Office hours */}
        <div className="bg-[#F7F9FC]/80 dark:bg-[#111C2E]/80 p-6 rounded-2xl border border-[#E8EDF2] dark:border-[#2B3A4D]/60 shadow-sm flex items-start gap-4">
          <div className="text-[#0F766E] dark:text-[#2DD4BF] shrink-0 mt-1">
            <Icon name="clock" className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h3 className="font-bold text-[#17212F] dark:text-white text-base">Office hours</h3>
            <p className="text-[#526174] dark:text-[#CBD5E1] text-sm">
              Mon–Fri, 8:30 – 17:00
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

// --- PAGE 2: HOW IT WORKS PAGE (MATCHES SCREENSHOT 2 EXACTLY) ---
const HowItWorksPage = () => {
  const steps = [
    {
      num: 1,
      title: "Submit a request",
      desc: "Tell us what you need, how many people are affected and where you are."
    },
    {
      num: 2,
      title: "Priority review",
      desc: "Coordinators review every request. Automated scores only guide — people decide."
    },
    {
      num: 3,
      title: "Resources allocated",
      desc: "Approved requests are matched with food, supplies or shelter space."
    },
    {
      num: 4,
      title: "Volunteers deliver",
      desc: "Volunteers receive the task, deliver help and update the status."
    }
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 py-16 text-center space-y-12">
      {/* Section Header matching Screenshot 2 */}
      <div className="space-y-3 max-w-2xl mx-auto">
        <span className="text-xs font-bold tracking-widest text-[#0F766E] dark:text-[#2DD4BF] uppercase">
          HOW IT WORKS
        </span>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-[#17212F] dark:text-white">
          From request to delivery in four steps
        </h1>
      </div>

      {/* 4 Cards Horizontal Grid matching Screenshot 2 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 text-left">
        {steps.map((step) => (
          <div key={step.num} className="bg-[#F7F9FC]/80 dark:bg-[#111C2E]/80 p-8 rounded-3xl border border-[#E8EDF2] dark:border-[#2B3A4D]/60 shadow-sm relative flex flex-col justify-between">
            <div>
              {/* Top Row: Number Label & Circular Indicator */}
              <div className="flex items-center gap-3 mb-6">
                <span className="text-[#718096] text-sm font-semibold">{step.num}.</span>
                <div className="w-11 h-11 rounded-full bg-[#0F766E] text-white font-black text-lg flex items-center justify-center shadow-md">
                  {step.num}
                </div>
              </div>

              {/* Title & Description */}
              <h3 className="text-xl font-extrabold text-[#17212F] dark:text-white mb-3">
                {step.title}
              </h3>
              <p className="text-[#718096] dark:text-[#94A3B8] text-sm leading-relaxed">
                {step.desc}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};


const RequestAssistancePage = ({ setCurrentRoute }) => {
    const savedUser = JSON.parse(
        localStorage.getItem('aidbridge_user') || '{}'
    );

    const [formData, setFormData] = useState({
        fullName: savedUser.name || '',
        phone: savedUser.phone || '',
        email: savedUser.email || '',
        category: 'Emergency Shelter',
        description: '',
        peopleCount: 1,
        urgency: 'Medium',
        address: '',
        lat: '',
        lng: ''
    });

    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');
    const [submittedRequest, setSubmittedRequest] = useState(null);

    const handleChange = (e) => {
        const { name, value } = e.target;

        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const handleGetLocation = () => {
        if (!navigator.geolocation) {
            setError('Geolocation is not supported by this browser.');
            return;
        }

        setError('');

        navigator.geolocation.getCurrentPosition(
            (position) => {
                setFormData(prev => ({
                    ...prev,
                    lat: position.coords.latitude.toString(),
                    lng: position.coords.longitude.toString()
                }));

                setMessage('Location captured successfully!');
            },
            () => {
                setError('Unable to get location. Please allow location access.');
            },
            {
                enableHighAccuracy: true,
                timeout: 10000
            }
        );
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        try {
            setLoading(true);
            setError('');
            setMessage('');
            setSubmittedRequest(null);

            const userData = JSON.parse(
                localStorage.getItem('aidbridge_user') || '{}'
            );

            const headers = {
                'Content-Type': 'application/json'
            };

            if (userData.token) {
                headers.Authorization = `Bearer ${userData.token}`;
            }

            const payload = {
                fullName: formData.fullName.trim(),
                phone: formData.phone.trim(),
                email: formData.email.trim(),
                category: formData.category,
                description: formData.description.trim(),
                peopleCount: Number(formData.peopleCount),
                urgency: formData.urgency,
                address: formData.address.trim(),
                lat: formData.lat ? Number(formData.lat) : 0,
                lng: formData.lng ? Number(formData.lng) : 0,
                status: 'Pending Review',
                vulnerabilityFlagsJson: '[]'
            };

            const response = await fetch(
                `${API_BASE_URL}/requests`,
                {
                    method: 'POST',
                    headers,
                    body: JSON.stringify(payload)
                }
            );

            const responseText = await response.text();

            let data = {};

            try {
                data = responseText ? JSON.parse(responseText) : {};
            } catch {
                data = { message: responseText };
            }

            if (!response.ok) {
                throw new Error(
                    data.message ||
                    data.title ||
                    `Request submission failed. HTTP ${response.status}`
                );
            }

            setSubmittedRequest(data);
            setMessage('Assistance request submitted successfully!');

            setFormData({
                fullName: '',
                phone: '',
                email: '',
                category: 'Emergency Shelter',
                description: '',
                peopleCount: 1,
                urgency: 'Medium',
                address: '',
                lat: '',
                lng: ''
            });

        } catch (err) {
            setError(err.message || 'Unable to submit request.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="max-w-4xl mx-auto space-y-6">

            <div className="bg-white dark:bg-[#111C2E] p-6 rounded-2xl border border-[#DCE4EC] dark:border-[#2B3A4D]">

                <h1 className="text-2xl font-black text-[#17212F] dark:text-white">
                    Request Emergency Assistance
                </h1>

                <p className="text-sm text-[#718096] mt-2">
                    Please provide accurate information so our emergency
                    response team can assess your situation.
                </p>
            </div>

            <form
                onSubmit={handleSubmit}
                className="bg-white dark:bg-[#111C2E] p-6 rounded-2xl border border-[#DCE4EC] dark:border-[#2B3A4D] space-y-5"
            >

                <h2 className="text-lg font-bold text-[#17212F] dark:text-white">
                    Contact Information
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                    <div>
                        <label className="block text-sm font-semibold mb-2">
                            Full Name *
                        </label>

                        <input
                            name="fullName"
                            value={formData.fullName}
                            onChange={handleChange}
                            required
                            maxLength={150}
                            placeholder="Enter your full name"
                            className="w-full p-3 rounded-lg bg-slate-800 text-white border border-slate-600"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-semibold mb-2">
                            Phone Number *
                        </label>

                        <input
                            name="phone"
                            value={formData.phone}
                            onChange={handleChange}
                            required
                            maxLength={30}
                            placeholder="Enter phone number"
                            className="w-full p-3 rounded-lg bg-slate-800 text-white border border-slate-600"
                        />
                    </div>

                    <div className="md:col-span-2">
                        <label className="block text-sm font-semibold mb-2">
                            Email Address
                        </label>

                        <input
                            type="email"
                            name="email"
                            value={formData.email}
                            onChange={handleChange}
                            maxLength={150}
                            placeholder="Enter email address"
                            className="w-full p-3 rounded-lg bg-slate-800 text-white border border-slate-600"
                        />
                    </div>

                </div>

                <div className="border-t border-slate-700 pt-5 space-y-4">

                    <h2 className="text-lg font-bold">
                        Assistance Information
                    </h2>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                        <div>
                            <label className="block text-sm font-semibold mb-2">
                                Assistance Category *
                            </label>

                            <select
                                name="category"
                                value={formData.category}
                                onChange={handleChange}
                                required
                                className="w-full p-3 rounded-lg bg-slate-800 text-white border border-slate-600"
                            >
                                <option value="Emergency Shelter">Emergency Shelter</option>
                                <option value="Medical Support">Medical Support</option>
                                <option value="Food & Water">Food & Water</option>
                                <option value="Water">Water</option>
                                <option value="Food">Food</option>
                                <option value="Clothing">Clothing</option>
                                <option value="Other">Other</option>
                            </select>
                        </div>

                        <div>
                            <label className="block text-sm font-semibold mb-2">
                                Urgency Level *
                            </label>

                            <select
                                name="urgency"
                                value={formData.urgency}
                                onChange={handleChange}
                                required
                                className="w-full p-3 rounded-lg bg-slate-800 text-white border border-slate-600"
                            >
                                <option value="Critical">Critical</option>
                                <option value="High">High</option>
                                <option value="Medium">Medium</option>
                                <option value="Low">Low</option>
                            </select>
                        </div>

                        <div>
                            <label className="block text-sm font-semibold mb-2">
                                Number of People *
                            </label>

                            <input
                                type="number"
                                name="peopleCount"
                                min="1"
                                max="10000"
                                value={formData.peopleCount}
                                onChange={handleChange}
                                required
                                className="w-full p-3 rounded-lg bg-slate-800 text-white border border-slate-600"
                            />
                        </div>

                    </div>

                    <div>
                        <label className="block text-sm font-semibold mb-2">
                            Description of Emergency *
                        </label>

                        <textarea
                            name="description"
                            value={formData.description}
                            onChange={handleChange}
                            required
                            minLength={10}
                            maxLength={2000}
                            rows={4}
                            placeholder="Explain what happened and what assistance is required..."
                            className="w-full p-3 rounded-lg bg-slate-800 text-white border border-slate-600"
                        />
                    </div>

                </div>

                <div className="border-t border-slate-700 pt-5 space-y-4">

                    <h2 className="text-lg font-bold">
                        Location Information
                    </h2>

                    <div>
                        <label className="block text-sm font-semibold mb-2">
                            Emergency Address *
                        </label>

                        <textarea
                            name="address"
                            value={formData.address}
                            onChange={handleChange}
                            required
                            maxLength={300}
                            rows={2}
                            placeholder="Enter your current address or emergency location"
                            className="w-full p-3 rounded-lg bg-slate-800 text-white border border-slate-600"
                        />
                    </div>

                    <button
                        type="button"
                        onClick={handleGetLocation}
                        className="px-4 py-2 rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-700"
                    >
                        Capture My Current Location
                    </button>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                        <div>
                            <label className="block text-sm font-semibold mb-2">
                                Latitude
                            </label>

                            <input
                                type="number"
                                step="any"
                                name="lat"
                                value={formData.lat}
                                onChange={handleChange}
                                placeholder="Latitude"
                                className="w-full p-3 rounded-lg bg-slate-800 text-white border border-slate-600"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-semibold mb-2">
                                Longitude
                            </label>

                            <input
                                type="number"
                                step="any"
                                name="lng"
                                value={formData.lng}
                                onChange={handleChange}
                                placeholder="Longitude"
                                className="w-full p-3 rounded-lg bg-slate-800 text-white border border-slate-600"
                            />
                        </div>

                    </div>

                </div>

                {error && (
                    <p className="text-sm font-semibold text-red-500">
                        {error}
                    </p>
                )}

                {message && (
                    <div className="p-4 rounded-lg bg-green-900/30 text-green-400 space-y-2">

                        <p className="font-semibold">
                            {message}
                        </p>

                        {submittedRequest && (
                            <>
                                <p className="text-sm">
                                    Request ID: {submittedRequest.id ?? submittedRequest.Id}
                                </p>

                                <p className="text-sm">
                                    AI Priority Score: {
                                        submittedRequest.priorityScore ??
                                        submittedRequest.PriorityScore ??
                                        'Calculated'
                                    }
                                </p>
                            </>
                        )}

                    </div>
                )}

                <button
                    type="submit"
                    disabled={loading}
                    className="w-full md:w-auto px-6 py-3 rounded-lg bg-[#0F766E] hover:bg-[#115E59] text-white font-bold disabled:opacity-50"
                >
                    {loading ? 'Submitting Request...' : 'Submit Assistance Request'}
                </button>

                <button
                    type="button"
                    onClick={() => setCurrentRoute('/')}
                    className="ml-3 px-5 py-3 rounded-lg border border-slate-600 text-slate-300 hover:bg-slate-800"
                >
                    Back to Home
                </button>

            </form>
        </div>
    );
};

// --- PAGE: SERVICES PAGE ---
const ServicesPage = ({ setCurrentRoute }) => {
    const services = [
        {
            title: 'Emergency Food & Water',
            icon: 'box',
            description:
                'Access emergency food packages and clean drinking water for individuals and families affected by disasters.',
            features: [
                'Emergency food ration distribution',
                'Clean drinking water support',
                'Resource availability tracking',
                'Priority-based assistance'
            ]
        },
        {
            title: 'Medical Support',
            icon: 'activity',
            description:
                'Connect people affected by emergencies with medical assistance, essential medicines, and urgent healthcare support.',
            features: [
                'Emergency medical assistance',
                'Medication support',
                'Medical request prioritization',
                'Coordination with relief teams'
            ]
        },
        {
            title: 'Emergency Shelter',
            icon: 'home',
            description:
                'Find available emergency shelters and monitor shelter capacity for displaced individuals and families.',
            features: [
                'Available shelter information',
                'Live capacity tracking',
                'Family accommodation support',
                'Shelter coordination'
            ]
        },
        {
            title: 'Essential Supplies',
            icon: 'shield',
            description:
                'Receive essential relief supplies such as hygiene kits, blankets, clothing, and other emergency necessities.',
            features: [
                'Hygiene kits',
                'Blankets and basic supplies',
                'Emergency equipment',
                'Distribution management'
            ]
        }
    ];

    return (
        <div className="space-y-10 pb-12">

            {/* Header */}
            <section className="bg-gradient-to-br from-[#0B1220] via-[#111C2E] to-[#0F3D3E] rounded-3xl p-8 sm:p-12 text-white">

                <div className="max-w-4xl mx-auto text-center">

                    <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#145354]/60 border border-[#0F766E]/40 text-[#5EEAD4] text-xs font-semibold uppercase tracking-wider">
                        <Icon
                            name="activity"
                            className="w-4 h-4 text-[#2DD4BF]"
                        />
                        AidBridge Services
                    </span>

                    <h1 className="text-4xl sm:text-5xl font-black mt-5">
                        Emergency Relief Services
                    </h1>

                    <p className="text-[#CBD5E1] text-lg mt-4 max-w-3xl mx-auto leading-relaxed">
                        AidBridge provides coordinated humanitarian support
                        during emergencies by connecting citizens with
                        essential resources, shelters, medical assistance,
                        and relief teams.
                    </p>

                </div>

            </section>

            {/* Services */}
            <section className="max-w-7xl mx-auto">

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

                    {services.map((service, index) => (
                        <div
                            key={index}
                            className="bg-white dark:bg-[#111C2E] border border-[#DCE4EC] dark:border-[#2B3A4D] rounded-2xl p-7 shadow-sm hover:shadow-xl transition"
                        >

                            <div className="flex items-start gap-5">

                                <div className="w-14 h-14 rounded-xl bg-[#0F766E]/10 flex items-center justify-center flex-shrink-0">
                                    <Icon
                                        name={service.icon}
                                        className="w-7 h-7 text-[#0F766E] dark:text-[#2DD4BF]"
                                    />
                                </div>

                                <div className="flex-1">

                                    <h2 className="text-xl font-bold text-[#17212F] dark:text-white">
                                        {service.title}
                                    </h2>

                                    <p className="text-sm text-[#526174] dark:text-[#94A3B8] mt-2 leading-relaxed">
                                        {service.description}
                                    </p>

                                </div>

                            </div>

                            <div className="mt-6">

                                <h3 className="text-sm font-bold text-[#17212F] dark:text-white mb-3">
                                    What we provide
                                </h3>

                                <ul className="space-y-2">

                                    {service.features.map((feature, featureIndex) => (
                                        <li
                                            key={featureIndex}
                                            className="flex items-center gap-2 text-sm text-[#526174] dark:text-[#CBD5E1]"
                                        >
                                            <span className="w-2 h-2 rounded-full bg-[#0F766E]" />
                                            {feature}
                                        </li>
                                    ))}

                                </ul>

                            </div>

                            <button
                                onClick={() =>
                                    setCurrentRoute('/request-assistance')
                                }
                                className="mt-6 px-5 py-3 bg-[#0F766E] hover:bg-[#14B8A6] text-white font-semibold rounded-xl transition"
                            >
                                Request Assistance
                            </button>

                        </div>
                    ))}

                </div>

            </section>

            {/* Bottom CTA */}
            <section className="max-w-7xl mx-auto bg-[#111C2E] dark:bg-[#111C2E] rounded-2xl p-8 text-center">

                <h2 className="text-2xl font-bold text-white">
                    Need emergency assistance?
                </h2>

                <p className="text-[#94A3B8] mt-2">
                    Submit your request and connect with the appropriate
                    humanitarian support service.
                </p>

                <button
                    onClick={() =>
                        setCurrentRoute('/request-assistance')
                    }
                    className="mt-5 px-6 py-3 bg-[#0F766E] hover:bg-[#14B8A6] text-white font-bold rounded-xl"
                >
                    Request Assistance
                </button>

            </section>

        </div>
    );
};


// --- PAGE: LANDING PAGE ---
const LandingPage = ({ setCurrentRoute, scrollToServices }) => {

    useEffect(() => {
        if (scrollToServices) {
            setTimeout(() => {
                document.getElementById('services')?.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }, 100);
        }
    }, [scrollToServices]);

    return (
        <div className="space-y-16 pb-12">
            <section className="relative bg-gradient-to-br from-[#0B1220] via-[#111C2E] to-[#0F3D3E] text-white py-20 px-4 sm:px-6 lg:px-8 overflow-hidden rounded-3xl shadow-xl">
                <div className="max-w-5xl mx-auto text-center relative z-10 space-y-6">
                    <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#145354]/60 border border-[#0F766E]/40 text-[#5EEAD4] text-xs font-semibold uppercase tracking-wider">
                        <Icon name="activity" className="w-4 h-4 text-[#2DD4BF]" />
                        Disaster Response Management Platform
                    </span>
                    <h1 className="text-4xl sm:text-6xl font-black tracking-tight text-white leading-tight">
                        Rapid Humanitarian Aid in <span className="bg-gradient-to-r from-[#2DD4BF] to-[#5EEAD4] bg-clip-text text-transparent">Critical Emergencies</span>
                    </h1>
                    <p className="text-lg text-[#CBD5E1] max-w-3xl mx-auto leading-relaxed">
                        AidBridge connects citizens in distress with emergency coordinators, shelters, and relief logistics. Real-time mapping and decision support.
                    </p>
                    <div className="flex flex-wrap justify-center gap-4 pt-4">
                        <button onClick={() => setCurrentRoute('/request-assistance')} className="px-6 py-3.5 bg-[#0F766E] hover:bg-[#14B8A6] text-white font-bold rounded-xl shadow-lg flex items-center gap-2">
                            <Icon name="heart" className="w-5 h-5 text-[#FCA5A5]" />
                            Request Assistance
                        </button>
                        <button onClick={() => setCurrentRoute('/gis-map')} className="px-6 py-3.5 bg-[#111C2E] hover:bg-[#1B293B] text-white font-bold rounded-xl border border-[#2B3A4D] flex items-center gap-2">
                            <Icon name="map" className="w-5 h-5 text-[#2DD4BF]" />
                            Interactive Relief Map
                        </button>
                    </div>
                </div>
            </section>


            {/* Service Cards */}
            <section id="services" className="max-w-7xl mx-auto space-y-8">
                <div className="text-center space-y-2">
                    <h2 className="text-2xl sm:text-3xl font-extrabold text-[#17212F] dark:text-white">Relief Operations</h2>
                    <p className="text-[#526174] dark:text-[#94A3B8] text-sm">Targeted logistics for emergency stabilization.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                    {[
                        { title: 'Emergency Food & Water', icon: 'box', desc: 'Pre-packaged rations and clean water distribution.', color: 'text-[#0F766E]' },
                        { title: 'Medical Support', icon: 'activity', desc: 'Emergency triage and medication replenishment.', color: 'text-[#DC2626]' },
                        { title: 'Shelter Management', icon: 'home', desc: 'Live capacity tracking and bed allocations.', color: 'text-[#D97706]' },
                        { title: 'Essential Supplies', icon: 'shield', desc: 'Hygiene kits, blankets, and flashlights.', color: 'text-[#0F766E]' }
                    ].map((s, idx) => (
                        <div key={idx} className="bg-white dark:bg-[#111C2E] p-6 rounded-2xl border border-[#DCE4EC] dark:border-[#2B3A4D] shadow-sm space-y-3">
                            <Icon name={s.icon} className={`w-8 h-8 ${s.color}`} />
                            <h3 className="font-bold text-[#17212F] dark:text-white text-lg">{s.title}</h3>
                            <p className="text-[#526174] dark:text-[#94A3B8] text-xs">{s.desc}</p>
                        </div>
                    ))}
                </div>
            </section>
        </div>
    );
};

// --- PAGE: DASHBOARD (ADMIN / COORDINATOR / VOLUNTEER / CITIZEN) ---
const DashboardPage = ({ requests, setRequests, setCurrentRoute }) => {
    const { user } = useAuth();

    const [summary, setSummary] = useState(null);
    const [recentRequests, setRecentRequests] = useState([]);
    const [dashboardLoading, setDashboardLoading] = useState(true);
    const [dashboardError, setDashboardError] = useState('');
    // Request Management States
    const [selectedRequest, setSelectedRequest] = useState(null);
    const [requestDetailsLoading, setRequestDetailsLoading] = useState(false);
    const [updatingRequestId, setUpdatingRequestId] = useState(null);
    const [requestActionMessage, setRequestActionMessage] = useState('');
    const [requestActionMessageType, setRequestActionMessageType] = useState('');
    // Request Assignment States
    const [assignmentVolunteers, setAssignmentVolunteers] = useState([]);
    const [assignmentResources, setAssignmentResources] = useState([]);
    const [assignmentShelters, setAssignmentShelters] = useState([]);

    const [selectedVolunteerId, setSelectedVolunteerId] = useState('');
    const [selectedResourceId, setSelectedResourceId] = useState('');
    const [resourceQuantity, setResourceQuantity] = useState(1);

    const [selectedShelterId, setSelectedShelterId] = useState('');
    const [shelterPeopleCount, setShelterPeopleCount] = useState(1);

    const [assignmentLoading, setAssignmentLoading] = useState(false);

    const visibleRequests =
        user?.role === 'Citizen'
            ? recentRequests.filter(
                r =>
                    r.email?.toLowerCase() ===
                    user.email?.toLowerCase()
            )
            : recentRequests;

    useEffect(() => {
        const fetchDashboardData = async () => {
            try {
                const savedUser = localStorage.getItem('aidbridge_user');
                const userData = savedUser ? JSON.parse(savedUser) : null;
                const token = userData?.token;

                if (!token) {
                    throw new Error('Please sign in again.');
                }

                const headers = {
                    Authorization: `Bearer ${token}`
                };

                const [summaryResponse, requestsResponse] = await Promise.all([
                    fetch(`${API_BASE_URL}/dashboard/summary`, { headers }),
                    fetch(`${API_BASE_URL}/dashboard/recent-requests`, { headers })
                ]);

                if (!summaryResponse.ok || !requestsResponse.ok) {
                    throw new Error('Failed to load dashboard data.');
                }

                const summaryData = await summaryResponse.json();
                const requestsData = await requestsResponse.json();

                setSummary(summaryData);
                setRecentRequests(
                    Array.isArray(requestsData) ? requestsData : []
                );
            } catch (error) {
                console.error('Dashboard error:', error);
                setDashboardError(error.message);
            } finally {
                setDashboardLoading(false);
            }
        };

        fetchDashboardData();
    }, []);

    const createRequest = async (requestData) => {
        try {
            const savedUser = localStorage.getItem('aidbridge_user');
            const userData = savedUser ? JSON.parse(savedUser) : null;
            const token = userData?.token;

            if (!token) {
                throw new Error('Please sign in again.');
            }

            const response = await fetch(`${API_BASE_URL}/requests`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify(requestData)
            });

            if (!response.ok) {
                const errorText = await response.text();
                throw new Error(errorText || 'Failed to create request.');
            }

            const createdRequest = await response.json();

            setRequests(prev => [createdRequest, ...prev]);
            setRecentRequests(prev => [createdRequest, ...prev]);

            return createdRequest;

        } catch (error) {
            console.error('Create request error:', error);
            throw error;
        }
    };

    const updateRequestStatus = async (requestId, status, remarks = '') => {
        try {
            const savedUser = localStorage.getItem('aidbridge_user');
            const userData = savedUser ? JSON.parse(savedUser) : null;
            const token = userData?.token;

            if (!token) {
                throw new Error('Please sign in again.');
            }

            const response = await fetch(
                `${API_BASE_URL}/requests/${requestId}/status`,
                {
                    method: 'PATCH',
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${token}`
                    },
                    body: JSON.stringify({
                        status: status,
                        remarks: remarks,
                        officerEmail: userData?.email
                    })
                }
            );

            if (!response.ok) {
                const errorText = await response.text();
                throw new Error(errorText || 'Failed to update request status.');
            }

            const updatedRequest = await response.json();

            setRequests(prev =>
                prev.map(r =>
                    r.id === requestId ? updatedRequest : r
                )
            );

            setRecentRequests(prev =>
                prev.map(r =>
                    r.id === requestId ? updatedRequest : r
                )
            );

            return updatedRequest;

        } catch (error) {
            console.error('Update request status error:', error);
            throw error;
        }
    };

    useEffect(() => {
        const fetchAssignmentOptions = async () => {
            try {
                setAssignmentLoading(true);

                const savedUser = localStorage.getItem('aidbridge_user');
                const userData = savedUser ? JSON.parse(savedUser) : null;

                if (!userData?.token) {
                    throw new Error('Please sign in again.');
                }

                const headers = {
                    Authorization: `Bearer ${userData.token}`
                };

                const [volunteerResponse, resourceResponse, shelterResponse] =
                    await Promise.all([
                        fetch(`${API_BASE_URL}/volunteers`, { headers }),
                        fetch(`${API_BASE_URL}/resources`, { headers }),
                        fetch(`${API_BASE_URL}/shelters`, { headers })
                    ]);

                if (!volunteerResponse.ok) {
                    throw new Error('Failed to load volunteers.');
                }

                if (!resourceResponse.ok) {
                    throw new Error('Failed to load resources.');
                }

                if (!shelterResponse.ok) {
                    throw new Error('Failed to load shelters.');
                }

                const [volunteersData, resourcesData, sheltersData] =
                    await Promise.all([
                        volunteerResponse.json(),
                        resourceResponse.json(),
                        shelterResponse.json()
                    ]);

                setAssignmentVolunteers(
                    Array.isArray(volunteersData) ? volunteersData : []
                );

                setAssignmentResources(
                    Array.isArray(resourcesData) ? resourcesData : []
                );

                setAssignmentShelters(
                    Array.isArray(sheltersData) ? sheltersData : []
                );

            } catch (error) {
                setRequestActionMessage(error.message);
                setRequestActionMessageType('error');
            } finally {
                setAssignmentLoading(false);
            }
        };

        fetchAssignmentOptions();
    }, []);

    const handleViewRequest = async (request) => {
        const requestId = request.id ?? request.Id;

        try {
            setRequestDetailsLoading(true);
            setSelectedRequest(null);
            setRequestActionMessage('');

            const savedUser = localStorage.getItem('aidbridge_user');
            const userData = savedUser ? JSON.parse(savedUser) : null;

            if (!userData?.token) {
                throw new Error('Please sign in again.');
            }

            const response = await fetch(
                `${API_BASE_URL}/requests/${encodeURIComponent(requestId)}`,
                {
                    method: 'GET',
                    headers: {
                        Authorization: `Bearer ${userData.token}`
                    }
                }
            );

            const responseText = await response.text();

            let data = {};

            try {
                data = responseText ? JSON.parse(responseText) : {};
            } catch {
                data = { message: responseText };
            }

            if (!response.ok) {
                throw new Error(
                    data.message || data.title ||
                    'Failed to load request details.'
                );
            }

            setSelectedRequest(data);

        } catch (error) {
            setRequestActionMessage(error.message);
            setRequestActionMessageType('error');
        } finally {
            setRequestDetailsLoading(false);
        }
    };
        const handleUpdateRequestStatus = async (request, newStatus) => {
    const requestId = request.id ?? request.Id;

    const confirmed = window.confirm(
        `Are you sure you want to ${newStatus.toLowerCase()} this request?`
    );

    if (!confirmed) return;

    try {
        setUpdatingRequestId(requestId);
        setRequestActionMessage('');

        const savedUser = localStorage.getItem('aidbridge_user');
        const userData = savedUser ? JSON.parse(savedUser) : null;

        if (!userData?.token) {
            throw new Error('Please sign in again.');
        }

        const response = await fetch(
            `${API_BASE_URL}/requests/${encodeURIComponent(requestId)}/status`,
            {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${userData.token}`
                },
                body: JSON.stringify({
                    status: newStatus,
                    officerEmail: userData.email ?? user?.email,
                    remarks: `${newStatus} by Admin through Operations Command.`
                })
            }
        );

        const responseText = await response.text();

        let data = {};
        try {
            data = responseText ? JSON.parse(responseText) : {};
        } catch {
            data = { message: responseText };
        }

        if (!response.ok) {
            throw new Error(
                data.message || data.title ||
                'Failed to update request status.'
            );
        }

        setRecentRequests(prev =>
            prev.map(r =>
                (r.id ?? r.Id) === requestId ? data : r
            )
        );

        setRequests(prev =>
            prev.map(r =>
                (r.id ?? r.Id) === requestId ? data : r
            )
        );

        setSelectedRequest(data);

        setRequestActionMessage(
            `Request ${newStatus.toLowerCase()} successfully!`
        );
        setRequestActionMessageType('success');

    } catch (error) {
        setRequestActionMessage(error.message);
        setRequestActionMessageType('error');
    } finally {
        setUpdatingRequestId(null);
    }
        };

    const handleAssignVolunteer = async () => {
        if (!selectedRequest || !selectedVolunteerId) {
            setRequestActionMessage('Please select a volunteer.');
            setRequestActionMessageType('error');
            return;
        }

        const requestId = selectedRequest.id ?? selectedRequest.Id;

        try {
            setAssignmentLoading(true);
            setRequestActionMessage('');

            const userData = JSON.parse(
                localStorage.getItem('aidbridge_user') || '{}'
            );

            const response = await fetch(
                `${API_BASE_URL}/request-assignments/volunteers`,
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${userData.token}`
                    },
                    body: JSON.stringify({
                        requestId,
                        volunteerId: selectedVolunteerId,
                        assignedBy: userData.email ?? user?.email ?? ''
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || data.title || 'Volunteer assignment failed.');
            }

            if (data.volunteer) {
                setAssignmentVolunteers(prev =>
                    prev.map(v =>
                        (v.id ?? v.Id) === selectedVolunteerId
                            ? data.volunteer
                            : v
                    )
                );
            }

            setSelectedVolunteerId('');
            setRequestActionMessage(
                data.message || 'Volunteer assigned successfully!'
            );
            setRequestActionMessageType('success');

        } catch (error) {
            setRequestActionMessage(error.message);
            setRequestActionMessageType('error');
        } finally {
            setAssignmentLoading(false);
        }
    };


    const handleAllocateRequestResource = async () => {
        if (!selectedRequest || !selectedResourceId) {
            setRequestActionMessage('Please select a resource.');
            setRequestActionMessageType('error');
            return;
        }

        if (Number(resourceQuantity) <= 0) {
            setRequestActionMessage('Enter a valid resource quantity.');
            setRequestActionMessageType('error');
            return;
        }

        const requestId = selectedRequest.id ?? selectedRequest.Id;

        try {
            setAssignmentLoading(true);
            setRequestActionMessage('');

            const userData = JSON.parse(
                localStorage.getItem('aidbridge_user') || '{}'
            );

            const response = await fetch(
                `${API_BASE_URL}/request-assignments/resources`,
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${userData.token}`
                    },
                    body: JSON.stringify({
                        requestId,
                        resourceId: selectedResourceId,
                        quantity: Number(resourceQuantity),
                        allocatedBy: userData.email ?? user?.email ?? '',
                        notes: 'Allocated through Operations Command.'
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || data.title || 'Resource allocation failed.');
            }

            if (data.resource) {
                setAssignmentResources(prev =>
                    prev.map(r =>
                        (r.id ?? r.Id) === selectedResourceId
                            ? data.resource
                            : r
                    )
                );
            }

            setSelectedResourceId('');
            setResourceQuantity(1);

            setRequestActionMessage(
                data.message || 'Resource allocated successfully!'
            );
            setRequestActionMessageType('success');

        } catch (error) {
            setRequestActionMessage(error.message);
            setRequestActionMessageType('error');
        } finally {
            setAssignmentLoading(false);
        }
    };


    const handleAssignShelter = async () => {
        if (!selectedRequest || !selectedShelterId) {
            setRequestActionMessage('Please select a shelter.');
            setRequestActionMessageType('error');
            return;
        }

        if (Number(shelterPeopleCount) <= 0) {
            setRequestActionMessage('Enter a valid people count.');
            setRequestActionMessageType('error');
            return;
        }

        const requestId = selectedRequest.id ?? selectedRequest.Id;

        try {
            setAssignmentLoading(true);
            setRequestActionMessage('');

            const userData = JSON.parse(
                localStorage.getItem('aidbridge_user') || '{}'
            );

            const response = await fetch(
                `${API_BASE_URL}/request-assignments/shelters`,
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${userData.token}`
                    },
                    body: JSON.stringify({
                        requestId,
                        shelterId: selectedShelterId,
                        peopleCount: Number(shelterPeopleCount),
                        assignedBy: userData.email ?? user?.email ?? ''
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || data.title || 'Shelter assignment failed.');
            }

            if (data.shelter) {
                setAssignmentShelters(prev =>
                    prev.map(s =>
                        (s.id ?? s.Id) === selectedShelterId
                            ? data.shelter
                            : s
                    )
                );
            }

            setSelectedShelterId('');
            setShelterPeopleCount(1);

            setRequestActionMessage(
                data.message || 'Shelter assigned successfully!'
            );
            setRequestActionMessageType('success');

        } catch (error) {
            setRequestActionMessage(error.message);
            setRequestActionMessageType('error');
        } finally {
            setAssignmentLoading(false);
        }
    };




  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-[#111C2E] p-6 rounded-2xl border border-[#DCE4EC] dark:border-[#2B3A4D] shadow-sm flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-black text-[#17212F] dark:text-white">
            {user?.role} Operations Dashboard
          </h1>
          <p className="text-xs text-[#718096] dark:text-[#94A3B8]">
            Real-time emergency triage, allocation status, and field dispatches.
          </p>
        </div>
        <button 
          onClick={() => setCurrentRoute('/ai-decision-support')}
          className="px-4 py-2 bg-[#0F766E] hover:bg-[#115E59] text-white text-xs font-bold rounded-xl shadow flex items-center gap-2"
        >
          <Icon name="cpu" className="w-4 h-4" />
          AI Decision Support
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div 
          onClick={() => setCurrentRoute('/gis-map')} 
          className="bg-white dark:bg-[#111C2E] p-5 rounded-2xl border border-[#DCE4EC] dark:border-[#2B3A4D] shadow-sm cursor-pointer hover:border-[#14B8A6] transition-all"
        >
          <div className="flex justify-between items-center mb-3">
                      <span className="text-xs font-bold text-[#718096] uppercase">Total Requests</span>
            <Icon name="activity" className="w-5 h-5 text-[#D97706]" />
          </div>
                  <h3 className="text-3xl font-black text-[#17212F] dark:text-white">{summary?.requests?.total ?? 0}</h3>
          <p className="text-xs text-[#718096] mt-1">Click to view GIS map details →</p>
        </div>

        <div 
          onClick={() => setCurrentRoute('/resources')} 
          className="bg-white dark:bg-[#111C2E] p-5 rounded-2xl border border-[#DCE4EC] dark:border-[#2B3A4D] shadow-sm cursor-pointer hover:border-[#14B8A6] transition-all"
        >
          <div className="flex justify-between items-center mb-3">
                      <span className="text-xs font-bold text-[#718096] uppercase">
                          Total Shelters
                      </span>
            <Icon name="home" className="w-5 h-5 text-[#0F766E]" />
          </div>
                  <h3 className="text-3xl font-black text-[#17212F] dark:text-white">
                      {summary?.shelters?.total ?? 0} Total
                  </h3>
          <p className="text-xs text-[#718096] mt-1">Click to view inventory & beds →</p>
        </div>

        <div 
          onClick={() => setCurrentRoute('/volunteers')} 
          className="bg-white dark:bg-[#111C2E] p-5 rounded-2xl border border-[#DCE4EC] dark:border-[#2B3A4D] shadow-sm cursor-pointer hover:border-[#14B8A6] transition-all"
        >
          <div className="flex justify-between items-center mb-3">
                      <span className="text-xs font-bold text-[#718096] uppercase">
                          Available Volunteers
                      </span>
            <Icon name="users" className="w-5 h-5 text-[#15803D]" />
          </div>
                  <h3 className="text-3xl font-black text-[#17212F] dark:text-white">
                      {summary?.volunteers?.available ?? 0} Available
                  </h3>
          <p className="text-xs text-[#718096] mt-1">Click to view volunteer roster →</p>
        </div>
      </div>

      {/* Requests Table */}
      <div className="bg-white dark:bg-[#111C2E] rounded-2xl border border-[#DCE4EC] dark:border-[#2B3A4D] overflow-hidden shadow-sm">
        <div className="p-4 border-b border-[#DCE4EC] dark:border-[#2B3A4D] font-bold text-sm text-[#17212F] dark:text-white">
          Active Emergency Triage Queue
        </div>
        <table className="w-full text-left text-xs text-[#526174] dark:text-[#CBD5E1]">
          <thead className="bg-[#F1F5F9] dark:bg-[#111C2E] text-[#526174] dark:text-[#CBD5E1] uppercase font-bold text-[10px] border-b border-[#DCE4EC] dark:border-[#2B3A4D]">
            <tr>
              <th className="p-3.5">ID</th>
              <th className="p-3.5">Requester</th>
              <th className="p-3.5">Category</th>
              <th className="p-3.5">Urgency</th>
              <th className="p-3.5">Priority</th>
              <th className="p-3.5">Status</th>
              <th className="p-3.5">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E8EDF2] dark:divide-[#2B3A4D]">
                      {recentRequests
                          .filter(r => {
                              if (
                                  user?.role === 'Admin' ||
                                  user?.role === 'Coordinator' ||
                                  user?.role === 'Volunteer'
                              ) {
                                  return true;
                              }

                              if (user?.role === 'Citizen') {
                                  return (
                                      r.email?.toLowerCase() ===
                                      user?.email?.toLowerCase()
                                  );
                              }

                              return false;
                          })
                          .map(r => (
              <tr key={r.id} className="hover:bg-[#F7F9FC] dark:hover:bg-[#243449]/50 cursor-pointer" onClick={() => setCurrentRoute('/gis-map')}>
                <td className="p-3.5 font-mono font-bold">{r.id}</td>
                <td className="p-3.5 font-semibold text-[#17212F] dark:text-white">{r.fullName}</td>
                <td className="p-3.5">{r.category}</td>
                <td className="p-3.5 font-bold text-[#DC2626]">{r.urgency}</td>
                <td className="p-3.5 font-mono font-bold text-[#0F766E]">{r.priorityScore}</td>
                <td className="p-3.5"><StatusBadge status={r.status} /></td>
                              <td className="p-3.5">
                                  <button
                                      type="button"
                                      onClick={(e) => {
                                          e.stopPropagation();
                                          handleViewRequest(r);
                                      }}
                                      disabled={requestDetailsLoading}
                                      className="px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg disabled:opacity-50"
                                  >
                                      View Details
                                  </button>
                              </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

          <Modal
              isOpen={requestDetailsLoading || !!selectedRequest}
              onClose={() => {
                  setSelectedRequest(null);
                  setRequestDetailsLoading(false);
              }}
              title={
                  selectedRequest
                      ? `Request Details - ${selectedRequest.id ?? selectedRequest.Id}`
                      : 'Request Details'
              }
          >
              {requestDetailsLoading ? (
                  <p className="text-center py-8">
                      Loading request details...
                  </p>
              ) : selectedRequest ? (
                  <div className="space-y-5">

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                              <p className="text-xs text-slate-500">Requester Name</p>
                              <p className="font-semibold">
                                  {selectedRequest.fullName ?? selectedRequest.FullName}
                              </p>
                          </div>

                          <div>
                              <p className="text-xs text-slate-500">Category</p>
                              <p className="font-semibold">
                                  {selectedRequest.category ?? selectedRequest.Category}
                              </p>
                          </div>

                          <div>
                              <p className="text-xs text-slate-500">Phone</p>
                              <p className="font-semibold">
                                  {selectedRequest.phone ?? selectedRequest.Phone ?? 'N/A'}
                              </p>
                          </div>

                          <div>
                              <p className="text-xs text-slate-500">Email</p>
                              <p className="font-semibold">
                                  {selectedRequest.email ?? selectedRequest.Email ?? 'N/A'}
                              </p>
                          </div>

                          <div>
                              <p className="text-xs text-slate-500">People Count</p>
                              <p className="font-semibold">
                                  {selectedRequest.peopleCount ?? selectedRequest.PeopleCount}
                              </p>
                          </div>

                          <div>
                              <p className="text-xs text-slate-500">Urgency</p>
                              <p className="font-semibold text-red-500">
                                  {selectedRequest.urgency ?? selectedRequest.Urgency}
                              </p>
                          </div>

                          <div>
                              <p className="text-xs text-slate-500">Priority Score</p>
                              <p className="font-semibold">
                                  {selectedRequest.priorityScore ?? selectedRequest.PriorityScore}
                              </p>
                          </div>

                          <div>
                              <p className="text-xs text-slate-500">Current Status</p>
                              <StatusBadge
                                  status={selectedRequest.status ?? selectedRequest.Status}
                              />
                          </div>
                      </div>

                      <div>
                          <p className="text-xs text-slate-500 mb-1">Description</p>
                          <p className="p-3 rounded-lg bg-slate-100 dark:bg-slate-800">
                              {selectedRequest.description ?? selectedRequest.Description ?? 'No description provided.'}
                          </p>
                      </div>

                      <div>
                          <p className="text-xs text-slate-500 mb-1">Address</p>
                          <p className="font-semibold">
                              {selectedRequest.address ?? selectedRequest.Address ?? 'N/A'}
                          </p>
                      </div>

                      <div>
                          <p className="text-xs text-slate-500 mb-1">Location Coordinates</p>
                          <p className="font-semibold">
                              {selectedRequest.lat ?? selectedRequest.Lat ?? 'N/A'},
                              {' '}
                              {selectedRequest.lng ?? selectedRequest.Lng ?? 'N/A'}
                          </p>
                      </div>

                      <div>
                          <p className="text-xs text-slate-500 mb-1">Vulnerability Flags</p>
                          <p className="font-semibold">
                              {(() => {
                                  const flags =
                                      selectedRequest.vulnerabilityFlagsJson ??
                                      selectedRequest.VulnerabilityFlagsJson ?? '[]';

                                  try {
                                      const parsed = JSON.parse(flags);
                                      return Array.isArray(parsed) && parsed.length > 0
                                          ? parsed.join(', ')
                                          : 'None';
                                  } catch {
                                      return flags || 'None';
                                  }
                              })()}
                          </p>
                      </div>

                      <div>
                          <p className="text-xs text-slate-500 mb-1">Created At</p>
                          <p className="font-semibold">
                              {(selectedRequest.createdAt ?? selectedRequest.CreatedAt)
                                  ? new Date(
                                      selectedRequest.createdAt ?? selectedRequest.CreatedAt
                                  ).toLocaleString()
                                  : 'N/A'}
                          </p>
                      </div>
                          {requestActionMessage && (
                              <p className={
                                  requestActionMessageType === 'success'
                                      ? 'text-green-500 font-semibold'
                                      : 'text-red-500 font-semibold'
                              }>
                                  {requestActionMessage}
                              </p>
                          )}

                          {(selectedRequest.status ?? selectedRequest.Status) === 'Pending Review' && (
                              <div className="flex gap-3 pt-4 border-t border-slate-700">

                                  <button
                                      type="button"
                                      onClick={() =>
                                          handleUpdateRequestStatus(selectedRequest, 'Approved')
                                      }
                                      disabled={updatingRequestId === (selectedRequest.id ?? selectedRequest.Id)}
                                      className="px-5 py-3 bg-green-600 hover:bg-green-700 text-white font-semibold rounded-lg disabled:opacity-50"
                                  >
                                      {updatingRequestId === (selectedRequest.id ?? selectedRequest.Id)
                                          ? 'Updating...'
                                          : 'Approve Request'}
                                  </button>

                                  <button
                                      type="button"
                                      onClick={() =>
                                          handleUpdateRequestStatus(selectedRequest, 'Rejected')
                                      }
                                      disabled={updatingRequestId === (selectedRequest.id ?? selectedRequest.Id)}
                                      className="px-5 py-3 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-lg disabled:opacity-50"
                                  >
                                      {updatingRequestId === (selectedRequest.id ?? selectedRequest.Id)
                                          ? 'Updating...'
                                          : 'Reject Request'}
                                  </button>

                              </div>
                          )}

                          {/* Request Assignment Management */}
                          {['Approved', 'Dispatched'].includes(
                              selectedRequest.status ?? selectedRequest.Status
                          ) && (
                                  <div className="space-y-5 pt-5 border-t border-slate-700">

                                      <h3 className="text-lg font-bold">
                                          Request Assignment Management
                                      </h3>

                                      {/* Assign Volunteer */}
                                      <div className="p-4 rounded-xl border border-slate-700 space-y-3">
                                          <h4 className="font-semibold text-teal-400">Assign Volunteer</h4>

                                          <select
                                              value={selectedVolunteerId}
                                              onChange={(e) => setSelectedVolunteerId(e.target.value)}
                                              className="w-full p-3 rounded-lg bg-slate-800 text-white border border-slate-600"
                                          >
                                              <option value="">Select Volunteer</option>
                                              {assignmentVolunteers
                                                  .filter(v => (v.availability ?? v.Availability) !== 'Unavailable')
                                                  .map(v => (
                                                      <option key={v.id ?? v.Id} value={v.id ?? v.Id}>
                                                          {v.name ?? v.Name} - {v.availability ?? v.Availability}
                                                      </option>
                                                  ))}
                                          </select>

                                          <button
                                              type="button"
                                              onClick={handleAssignVolunteer}
                                              disabled={assignmentLoading || !selectedVolunteerId}
                                              className="px-4 py-2 bg-teal-600 text-white rounded-lg disabled:opacity-50"
                                          >
                                              Assign Volunteer
                                          </button>
                                      </div>

                                      {/* Allocate Resource */}
                                      <div className="p-4 rounded-xl border border-slate-700 space-y-3">
                                          <h4 className="font-semibold text-blue-400">Allocate Resource</h4>

                                          <select
                                              value={selectedResourceId}
                                              onChange={(e) => setSelectedResourceId(e.target.value)}
                                              className="w-full p-3 rounded-lg bg-slate-800 text-white border border-slate-600"
                                          >
                                              <option value="">Select Resource</option>
                                              {assignmentResources
                                                  .filter(r => Number(r.availableQuantity ?? r.AvailableQuantity) > 0)
                                                  .map(r => (
                                                      <option key={r.id ?? r.Id} value={r.id ?? r.Id}>
                                                          {r.name ?? r.Name} - Available: {r.availableQuantity ?? r.AvailableQuantity} {r.unit ?? r.Unit}
                                                      </option>
                                                  ))}
                                          </select>

                                          <input
                                              type="number"
                                              min="1"
                                              value={resourceQuantity}
                                              onChange={(e) => setResourceQuantity(e.target.value)}
                                              placeholder="Enter quantity"
                                              className="w-full p-3 rounded-lg bg-slate-800 text-white border border-slate-600"
                                          />

                                          <button
                                              type="button"
                                              onClick={handleAllocateRequestResource}
                                              disabled={assignmentLoading || !selectedResourceId}
                                              className="px-4 py-2 bg-blue-600 text-white rounded-lg disabled:opacity-50"
                                          >
                                              Allocate Resource
                                          </button>
                                      </div>

                                      {/* Assign Shelter */}
                                      <div className="p-4 rounded-xl border border-slate-700 space-y-3">
                                          <h4 className="font-semibold text-purple-400">Assign Shelter</h4>

                                          <select
                                              value={selectedShelterId}
                                              onChange={(e) => setSelectedShelterId(e.target.value)}
                                              className="w-full p-3 rounded-lg bg-slate-800 text-white border border-slate-600"
                                          >
                                              <option value="">Select Shelter</option>
                                              {assignmentShelters
                                                  .filter(s =>
                                                      Number(s.totalCapacity ?? s.TotalCapacity) -
                                                      Number(s.occupied ?? s.Occupied) > 0
                                                  )
                                                  .map(s => (
                                                      <option key={s.id ?? s.Id} value={s.id ?? s.Id}>
                                                          {s.name ?? s.Name} - Available: {
                                                              Number(s.totalCapacity ?? s.TotalCapacity) -
                                                              Number(s.occupied ?? s.Occupied)
                                                          } spaces
                                                      </option>
                                                  ))}
                                          </select>

                                          <input
                                              type="number"
                                              min="1"
                                              max={selectedRequest.peopleCount ?? selectedRequest.PeopleCount}
                                              value={shelterPeopleCount}
                                              onChange={(e) => setShelterPeopleCount(e.target.value)}
                                              placeholder="Number of people"
                                              className="w-full p-3 rounded-lg bg-slate-800 text-white border border-slate-600"
                                          />

                                          <button
                                              type="button"
                                              onClick={handleAssignShelter}
                                              disabled={assignmentLoading || !selectedShelterId}
                                              className="px-4 py-2 bg-purple-600 text-white rounded-lg disabled:opacity-50"
                                          >
                                              Assign Shelter
                                          </button>
                                      </div>

                                      {assignmentLoading && (
                                          <p className="text-teal-400">Processing assignment...</p>
                                      )}
                                  </div>
                              )}


                  </div>
              ) : null}
          </Modal>

    </div>
  );
};

// --- PAGE: SIGN-IN ---
const AuthPage = ({ mode = 'login', setCurrentRoute }) => {
  const { login } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    fullName: '',
    phone: '',
    role: ROLES.CITIZEN,
    confirmPassword: ''
  });
  const [error, setError] = useState('');


    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        if (
            mode === 'register' &&
            formData.password !== formData.confirmPassword
        ) {
            setError('Passwords do not match.');
            return;
        }

        try {
            const isRegister = mode === 'register';

            const payload = isRegister
                ? {
                    fullName: formData.fullName.trim(),
                    email: formData.email.trim(),
                    phone: formData.phone.trim(),
                    password: formData.password
                }
                : {
                    email: formData.email.trim(),
                    password: formData.password
                };

            const response = await fetch(
                `${API_BASE_URL}/auth/${isRegister ? 'register' : 'login'}`,
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(payload)
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || data.title || 'Authentication failed.'
                );
            }

            // Get the REAL JWT and user details from the backend
            const authUser = {
                id: data.id ?? data.Id,
                name: data.name ?? data.Name ?? formData.email.split('@')[0],
                email: data.email ?? data.Email ?? formData.email,
                phone: data.phone ?? data.Phone ?? formData.phone,
                role: data.role ?? data.Role,
                profilePic: getProfilePictureUrl(
                    data.profilePic ?? data.ProfilePic ?? null
                ),
                token: data.token ?? data.Token
            };

            if (!authUser.token) {
                throw new Error('Backend did not return a JWT token.');
            }

            if (!authUser.role) {
                throw new Error('Backend did not return a user role.');
            }

            // Save the real backend user and JWT
            login(authUser);

            // Navigate according to the REAL database role
            setCurrentRoute(
                authUser.role === ROLES.CITIZEN
                    ? '/citizen-dashboard'
                    : '/admin-dashboard'
            );

        } catch (error) {
            console.error('Authentication error:', error);
            setError(error.message || 'Unable to connect to the server.');
        }
    };


  return (
    <div className="max-w-md mx-auto my-12 p-8 bg-white dark:bg-[#111C2E] rounded-2xl border border-[#DCE4EC] dark:border-[#2B3A4D] shadow-xl space-y-6">
      <div className="text-center space-y-2">
        <AidBridgeLogo className="justify-center h-10 mb-2" />
        <h2 className="text-2xl font-black text-[#17212F] dark:text-white">
          {mode === 'login' ? 'Portal Sign In' : 'Register Account'}
        </h2>
        <p className="text-xs text-[#718096] dark:text-[#94A3B8]">
          Enter your credentials to access relief features
        </p>
      </div>

      {error && (
        <div className="p-3 bg-[#FEE2E2] border border-[#FEE2E2] text-[#B91C1C] text-xs rounded-lg flex items-center gap-2">
          <Icon name="alertTriangle" className="w-4 h-4 shrink-0" />
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {mode === 'register' && (
          <>
            <div>
              <label className="block text-xs font-bold text-[#526174] dark:text-[#CBD5E1] mb-1">Full Name</label>
              <input type="text" required value={formData.fullName} onChange={(e) => setFormData({...formData, fullName: e.target.value})} className="w-full px-3.5 py-2 border border-[#C5D0DC] dark:border-[#2B3A4D] rounded-lg text-sm bg-white dark:bg-[#111C2E] text-[#17212F] dark:text-white" />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#526174] dark:text-[#CBD5E1] mb-1">Phone Number</label>
              <input type="tel" required value={formData.phone} onChange={(e) => setFormData({...formData, phone: e.target.value})} className="w-full px-3.5 py-2 border border-[#C5D0DC] dark:border-[#2B3A4D] rounded-lg text-sm bg-white dark:bg-[#111C2E] text-[#17212F] dark:text-white" />
            </div>
          </>
        )}


              <div>
                  <label className="block text-xs font-bold text-[#526174] dark:text-[#CBD5E1] mb-1">
                      Email Address
                  </label>
                  <input
                      type="email"
                      required
                      value={formData.email}
                      onChange={(e) =>
                          setFormData({ ...formData, email: e.target.value })
                      }
                      className="w-full px-3.5 py-2 border border-[#C5D0DC] dark:border-[#2B3A4D] rounded-lg text-sm bg-white dark:bg-[#111C2E] text-[#17212F] dark:text-white"
                  />
              </div>


        <div>
          <label className="block text-xs font-bold text-[#526174] dark:text-[#CBD5E1] mb-1">Password</label>
          <div className="relative">
            <input type={showPassword ? 'text' : 'password'} required value={formData.password} onChange={(e) => setFormData({...formData, password: e.target.value})} className="w-full px-3.5 py-2 border border-[#C5D0DC] dark:border-[#2B3A4D] rounded-lg text-sm bg-white dark:bg-[#111C2E] text-[#17212F] dark:text-white pr-10" />
            <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-2.5 text-[#718096]">
              <Icon name={showPassword ? 'eyeOff' : 'eye'} className="w-4 h-4" />
            </button>
          </div>
        </div>

        {mode === 'register' && (
          <div>
            <label className="block text-xs font-bold text-[#526174] dark:text-[#CBD5E1] mb-1">Confirm Password</label>
            <input type="password" required value={formData.confirmPassword} onChange={(e) => setFormData({...formData, confirmPassword: e.target.value})} className="w-full px-3.5 py-2 border border-[#C5D0DC] dark:border-[#2B3A4D] rounded-lg text-sm bg-white dark:bg-[#111C2E] text-[#17212F] dark:text-white" />
          </div>
        )}

        <button type="submit" className="w-full py-3 bg-[#0F766E] hover:bg-[#14B8A6] text-white font-bold rounded-xl shadow transition-all">
          {mode === 'login' ? 'Sign In' : 'Create Account'}
              </button>

              {mode === 'login' ? (
                  <p className="text-center text-sm text-[#718096] dark:text-[#94A3B8]">
                      Don't have an account?{' '}
                      <button
                          type="button"
                          onClick={() => setCurrentRoute('/register')}
                          className="font-bold text-[#0F766E] hover:text-[#14B8A6]"
                      >
                          Create an account
                      </button>
                  </p>
              ) : (
                  <p className="text-center text-sm text-[#718096] dark:text-[#94A3B8]">
                      Already have an account?{' '}
                      <button
                          type="button"
                          onClick={() => setCurrentRoute('/login')}
                          className="font-bold text-[#0F766E] hover:text-[#14B8A6]"
                      >
                          Sign in
                      </button>
                  </p>
              )}
      </form>
    </div>
  );
};


const DonationManagementPage = () => {
    const [donations, setDonations] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    // Donation Form States
    const [formData, setFormData] = useState({
        donorName: '',
        type: 'Money',
        category: '',
        details: '',
        amount: '',
        date: new Date().toISOString().split('T')[0],
        status: 'Received'
    });

    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState('');
    const [messageType, setMessageType] = useState('');
    const [editingDonationId, setEditingDonationId] = useState(null);
    const [deletingDonationId, setDeletingDonationId] = useState(null);
    const [statusSelections, setStatusSelections] = useState({});
    const [updatingDonationId, setUpdatingDonationId] = useState(null);

    useEffect(() => {
        const fetchDonations = async () => {
            try {
                const userData = JSON.parse(
                    localStorage.getItem('aidbridge_user') || '{}'
                );

                if (!userData.token) {
                    throw new Error('Please login again.');
                }

                const response = await fetch(
                    `${API_BASE_URL}/donations`,
                    {
                        method: 'GET',
                        headers: {
                            Authorization: `Bearer ${userData.token}`
                        }
                    }
                );

                if (!response.ok) {
                    throw new Error('Failed to load donations.');
                }

                const data = await response.json();

                setDonations(Array.isArray(data) ? data : []);

            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };

        fetchDonations();
    }, []);

    const handleCreateDonation = async (e) => {
        e.preventDefault();

        try {
            setSaving(true);
            setMessage('');

            const userData = JSON.parse(
                localStorage.getItem('aidbridge_user') || '{}'
            );

            if (!userData.token) {
                throw new Error('Please login again.');
            }

            const response = await fetch(`${API_BASE_URL}/donations`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${userData.token}`
                },
                body: JSON.stringify(formData)
            });

            const responseText = await response.text();

            let data = {};
            try {
                data = responseText ? JSON.parse(responseText) : {};
            } catch {
                data = { message: responseText };
            }

            if (!response.ok) {
                throw new Error(
                    data.message || data.title || 'Failed to create donation.'
                );
            }

            setDonations(prev => [data, ...prev]);

            setFormData({
                donorName: '',
                type: 'Money',
                category: '',
                details: '',
                amount: '',
                date: new Date().toISOString().split('T')[0],
                status: 'Received'
            });

            setMessage('Donation added successfully!');
            setMessageType('success');

        } catch (err) {
            setMessage(err.message);
            setMessageType('error');
        } finally {
            setSaving(false);
        }
    };

    const handleEditDonation = (donation) => {
        const donationId = donation.id ?? donation.Id;

        setEditingDonationId(donationId);

        setFormData({
            donorName: donation.donorName ?? donation.DonorName ?? '',
            type: donation.type ?? donation.Type ?? 'Money',
            category: donation.category ?? donation.Category ?? '',
            details: donation.details ?? donation.Details ?? '',
            amount: donation.amount ?? donation.Amount ?? '',
            date: (donation.date ?? donation.Date ?? '').slice(0, 10),
            status: donation.status ?? donation.Status ?? 'Received'
        });

        setMessage('');
        setMessageType('');
    };

    const handleUpdateDonation = async (e) => {
        e.preventDefault();

        if (!editingDonationId) return;

        try {
            setSaving(true);
            setMessage('');

            const userData = JSON.parse(
                localStorage.getItem('aidbridge_user') || '{}'
            );

            if (!userData.token) {
                throw new Error('Please login again.');
            }

            const response = await fetch(
                `${API_BASE_URL}/donations/${encodeURIComponent(editingDonationId)}`,
                {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${userData.token}`
                    },
                    body: JSON.stringify(formData)
                }
            );

            const responseText = await response.text();

            let data = {};
            try {
                data = responseText ? JSON.parse(responseText) : {};
            } catch {
                data = { message: responseText };
            }

            if (!response.ok) {
                throw new Error(
                    data.message || data.title || 'Failed to update donation.'
                );
            }

            setDonations(prev =>
                prev.map(donation =>
                    (donation.id ?? donation.Id) === editingDonationId
                        ? data
                        : donation
                )
            );

            setEditingDonationId(null);

            setFormData({
                donorName: '',
                type: 'Money',
                category: '',
                details: '',
                amount: '',
                date: new Date().toISOString().split('T')[0],
                status: 'Received'
            });

            setMessage('Donation updated successfully!');
            setMessageType('success');

        } catch (err) {
            setMessage(err.message);
            setMessageType('error');
        } finally {
            setSaving(false);
        }
    };

    const handleUpdateDonationStatus = async (donation) => {
        const donationId = donation.id ?? donation.Id;

        const selectedStatus =
            statusSelections[donationId] ??
            donation.status ??
            donation.Status ??
            'Received';

        try {
            setUpdatingDonationId(donationId);
            setMessage('');
            setMessageType('');

            const userData = JSON.parse(
                localStorage.getItem('aidbridge_user') || '{}'
            );

            if (!userData.token) {
                throw new Error('Please login again.');
            }

            const payload = {
                donorName: donation.donorName ?? donation.DonorName ?? '',
                type: donation.type ?? donation.Type ?? 'Money',
                category: donation.category ?? donation.Category ?? '',
                details: donation.details ?? donation.Details ?? '',
                amount: donation.amount ?? donation.Amount ?? '',
                date: (
                    donation.date ??
                    donation.Date ??
                    new Date().toISOString()
                ).slice(0, 10),
                status: selectedStatus
            };

            const response = await fetch(
                `${API_BASE_URL}/donations/${encodeURIComponent(donationId)}`,
                {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${userData.token}`
                    },
                    body: JSON.stringify(payload)
                }
            );

            const responseText = await response.text();

            let data = {};

            try {
                data = responseText ? JSON.parse(responseText) : {};
            } catch {
                data = {};
            }

            if (!response.ok) {
                throw new Error(
                    data.message ||
                    data.title ||
                    'Failed to update donation status.'
                );
            }

            setDonations(prev =>
                prev.map(item =>
                    (item.id ?? item.Id) === donationId
                        ? {
                            ...item,
                            ...data,
                            status: data.status ?? data.Status ?? selectedStatus
                        }
                        : item
                )
            );

            setMessage('Donation status updated successfully!');
            setMessageType('success');

        } catch (err) {
            setMessage(err.message);
            setMessageType('error');
        } finally {
            setUpdatingDonationId(null);
        }
    };


    const handleDeleteDonation = async (donation) => {
        const donationId = donation.id ?? donation.Id;
        const donorName = donation.donorName ?? donation.DonorName ?? 'this donation';

        if (!window.confirm(`Are you sure you want to delete ${donorName}?`)) {
            return;
        }

        try {
            setDeletingDonationId(donationId);
            setMessage('');

            const userData = JSON.parse(
                localStorage.getItem('aidbridge_user') || '{}'
            );

            if (!userData.token) {
                throw new Error('Please login again.');
            }

            const response = await fetch(
                `${API_BASE_URL}/donations/${encodeURIComponent(donationId)}`,
                {
                    method: 'DELETE',
                    headers: {
                        Authorization: `Bearer ${userData.token}`
                    }
                }
            );

            const responseText = await response.text();

            let data = {};
            try {
                data = responseText ? JSON.parse(responseText) : {};
            } catch {
                data = { message: responseText };
            }

            if (!response.ok) {
                throw new Error(
                    data.message || data.title || 'Failed to delete donation.'
                );
            }

            setDonations(prev =>
                prev.filter(d => (d.id ?? d.Id) !== donationId)
            );

            if (editingDonationId === donationId) {
                setEditingDonationId(null);
            }

            setMessage('Donation deleted successfully!');
            setMessageType('success');

        } catch (err) {
            setMessage(err.message);
            setMessageType('error');
        } finally {
            setDeletingDonationId(null);
        }
    };




    return (
        <div className="space-y-6">

            <div>
                <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                    Donation Management
                </h1>

                <p className="text-slate-500 mt-1">
                    Manage donations, donor details and distribution status.
                </p>
            </div>

            {/* ADD NEW DONATION FORM */}
            <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 p-5 space-y-4">

                <h2 className="text-lg font-semibold">
                    Add New Donation
                </h2>

                <form onSubmit={
                    editingDonationId
                        ? handleUpdateDonation
                        : handleCreateDonation
                } className="space-y-4">

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                        <div>
                            <label className="block text-sm font-medium mb-2">
                                Donor Name *
                            </label>
                            <input
                                type="text"
                                required
                                value={formData.donorName}
                                onChange={(e) => setFormData({
                                    ...formData,
                                    donorName: e.target.value
                                })}
                                placeholder="Enter donor name"
                                className="w-full p-3 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium mb-2">
                                Donation Type *
                            </label>
                            <select
                                value={formData.type}
                                onChange={(e) => setFormData({
                                    ...formData,
                                    type: e.target.value
                                })}
                                className="w-full p-3 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700"
                            >
                                <option value="Money">Money</option>
                                <option value="Supplies">Supplies</option>
                                <option value="Services">Services</option>
                            </select>
                        </div>

                        <div>
                            <label className="block text-sm font-medium mb-2">
                                Category *
                            </label>
                            <input
                                type="text"
                                required
                                value={formData.category}
                                onChange={(e) => setFormData({
                                    ...formData,
                                    category: e.target.value
                                })}
                                placeholder="Medical Relief, Food, Water..."
                                className="w-full p-3 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium mb-2">
                                Amount / Quantity *
                            </label>
                            <input
                                type="text"
                                required
                                value={formData.amount}
                                onChange={(e) => setFormData({
                                    ...formData,
                                    amount: e.target.value
                                })}
                                placeholder="e.g. 30000 LKR or 100 Packs"
                                className="w-full p-3 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium mb-2">
                                Donation Date
                            </label>
                            <input
                                type="date"
                                value={formData.date}
                                onChange={(e) => setFormData({
                                    ...formData,
                                    date: e.target.value
                                })}
                                className="w-full p-3 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium mb-2">
                                Donation Status
                            </label>
                            <select
                                value={formData.status}
                                onChange={(e) => setFormData({
                                    ...formData,
                                    status: e.target.value
                                })}
                                className="w-full p-3 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700"
                            >
                                <option value="Received">Received</option>
                                <option value="In Warehouse">In Warehouse</option>
                                <option value="Allocated">Allocated</option>
                                <option value="Distributed">Distributed</option>
                            </select>
                        </div>

                    </div>

                    <div>
                        <label className="block text-sm font-medium mb-2">
                            Donation Details
                        </label>
                        <textarea
                            rows="3"
                            value={formData.details}
                            onChange={(e) => setFormData({
                                ...formData,
                                details: e.target.value
                            })}
                            placeholder="Enter donation details..."
                            className="w-full p-3 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700"
                        />
                    </div>

                    {message && (
                        <p className={
                            messageType === 'success'
                                ? 'text-green-500 font-medium'
                                : 'text-red-500 font-medium'
                        }>
                            {message}
                        </p>
                    )}

                    <button
                        type="submit"
                        disabled={saving}
                        className="px-6 py-3 bg-teal-600 hover:bg-teal-700 text-white font-semibold rounded-lg disabled:opacity-50"
                    >
                        {saving
                            ? 'Saving...'
                            : editingDonationId
                                ? 'Update Donation'
                                : 'Add Donation'}
                    </button>
                    {editingDonationId && (
                        <button
                            type="button"
                            onClick={() => {
                                setEditingDonationId(null);
                                setFormData({
                                    donorName: '',
                                    type: 'Money',
                                    category: '',
                                    details: '',
                                    amount: '',
                                    date: new Date().toISOString().split('T')[0],
                                    status: 'Received'
                                });
                                setMessage('');
                                setMessageType('');
                            }}
                            className="ml-2 px-6 py-3 bg-slate-600 hover:bg-slate-700 text-white font-semibold rounded-lg"
                        >
                            Cancel Edit
                        </button>
                    )}

                </form>
            </div>


            <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 p-5">

                <h2 className="text-lg font-semibold mb-5">
                    Donation Records ({donations.length})
                </h2>

                {loading && (
                    <p className="text-slate-500">
                        Loading donations...
                    </p>
                )}

                {error && (
                    <p className="text-red-500">
                        {error}
                    </p>
                )}

                {!loading && !error && (
                    <div className="overflow-x-auto">

                        <table className="w-full text-left text-sm">

                            <thead className="bg-slate-100 dark:bg-slate-800">
                                <tr>
                                    <th className="p-3">Donation ID</th>
                                    <th className="p-3">Donor Name</th>
                                    <th className="p-3">Type</th>
                                    <th className="p-3">Category</th>
                                    <th className="p-3">Details</th>
                                    <th className="p-3">Amount</th>
                                    <th className="p-3">Date</th>
                                    <th className="p-3">Status</th>
                                    <th className="p-3">Actions</th>
                                </tr>
                            </thead>

                            <tbody>
                                {donations.length === 0 ? (
                                    <tr>
                                        <td colSpan="9" className="p-5 text-center text-slate-500">
                                            No donations found.
                                        </td>
                                    </tr>
                                ) : (
                                    donations.map(donation => (
                                        <tr
                                            key={donation.id ?? donation.Id}
                                            className="border-b border-slate-200 dark:border-slate-700"
                                        >
                                            <td className="p-3 font-mono">
                                                {donation.id ?? donation.Id}
                                            </td>

                                            <td className="p-3 font-semibold">
                                                {donation.donorName ?? donation.DonorName}
                                            </td>

                                            <td className="p-3">
                                                {donation.type ?? donation.Type}
                                            </td>

                                            <td className="p-3">
                                                {donation.category ?? donation.Category}
                                            </td>

                                            <td className="p-3">
                                                {donation.details ?? donation.Details}
                                            </td>

                                            <td className="p-3">
                                                {donation.amount ?? donation.Amount}
                                            </td>

                                            <td className="p-3">
                                                {donation.date ?? donation.Date}
                                            </td>

                                            <td className="p-3">
                                                <div className="flex min-w-40 flex-col gap-2">

                                                    <select
                                                        value={
                                                            statusSelections[donation.id ?? donation.Id] ??
                                                            donation.status ??
                                                            donation.Status ??
                                                            'Received'
                                                        }
                                                        onChange={(e) => setStatusSelections(prev => ({
                                                            ...prev,
                                                            [donation.id ?? donation.Id]: e.target.value
                                                        }))}
                                                        className="p-2 rounded-lg bg-slate-800 text-white border border-slate-600"
                                                    >
                                                        <option value="Received">Received</option>
                                                        <option value="In Warehouse">In Warehouse</option>
                                                        <option value="Allocated">Allocated</option>
                                                        <option value="Distributed">Distributed</option>
                                                    </select>

                                                    <button
                                                        type="button"
                                                        onClick={() => handleUpdateDonationStatus(donation)}
                                                        disabled={
                                                            updatingDonationId === (donation.id ?? donation.Id)
                                                        }
                                                        className="px-3 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg disabled:opacity-50"
                                                    >
                                                        {updatingDonationId === (donation.id ?? donation.Id)
                                                            ? 'Updating...'
                                                            : 'Update Status'}
                                                    </button>

                                                </div>
                                            </td>

                                            <td className="p-3">
                                                <div className="flex gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleEditDonation(donation)}
                                                        className="px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg"
                                                    >
                                                        Edit
                                                    </button>

                                                    <button
                                                        type="button"
                                                        onClick={() => handleDeleteDonation(donation)}
                                                        disabled={deletingDonationId === (donation.id ?? donation.Id)}
                                                        className="px-3 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg disabled:opacity-50"
                                                    >
                                                        {deletingDonationId === (donation.id ?? donation.Id)
                                                            ? 'Deleting...'
                                                            : 'Delete'}
                                                    </button>
                                                </div>
                                            </td>

                                        </tr>
                                    ))
                                )}
                            </tbody>

                        </table>
                    </div>
                )}
            </div>

        </div>
    );
};

const ResourcesSheltersPage = () => {
    const [resources, setResources] = useState([]);

    // Shelter Management States
    const [shelters, setShelters] = useState([]);
    const [shelterLoading, setShelterLoading] = useState(true);
    const [shelterError, setShelterError] = useState('');

    const [shelterFormData, setShelterFormData] = useState({
        name: '',
        address: '',
        lat: '',
        lng: '',
        totalCapacity: '',
        occupied: '',
        manager: '',
        contact: ''
    });

    const [shelterSaving, setShelterSaving] = useState(false);
    const [shelterMessage, setShelterMessage] = useState('');
    const [shelterMessageType, setShelterMessageType] = useState('');
    const [editingShelterId, setEditingShelterId] = useState(null);
    const [deletingShelterId, setDeletingShelterId] = useState(null);

    // Shelter Occupancy States
    const [occupancyCounts, setOccupancyCounts] = useState({});
    const [updatingOccupancyId, setUpdatingOccupancyId] = useState(null);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    //Add Resource Form States
    const [formData, setFormData] = useState({
        name: '',
        category: '',
        totalQuantity: '',
        availableQuantity: '',
        unit: ''
    });

    const [saving, setSaving] = useState(false);
    const [formMessage, setFormMessage] = useState('');
    const [formMessageType, setFormMessageType] = useState('');

    const [editingResourceId, setEditingResourceId] = useState(null);
    const [deletingResourceId, setDeletingResourceId] = useState(null);

    // Resource Allocation States
    const [allocationAmounts, setAllocationAmounts] = useState({});
    const [allocatingResourceId, setAllocatingResourceId] = useState(null);


    const fetchResources = async () => {
        setLoading(true);
        setError('');

        try {
            const savedUser = localStorage.getItem('aidbridge_user');
            const userData = savedUser ? JSON.parse(savedUser) : null;
            const token = userData?.token;

            if (!token) {
                throw new Error('Please sign in again.');
            }

            const response = await fetch(
                `${API_BASE_URL}/resources`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );
            if (!response.ok) {
                const message = await response.text();

                throw new Error(
                    message || `Failed to load resources. HTTP ${response.status}`
                );
            }

            const data = await response.json();

            setResources(Array.isArray(data) ? data : []);;

        } catch (err) {
            console.error('Resources error:', err);
            setError(err.message || 'Failed to load resources.');
        } finally {
            setLoading(false);
        }
    };


    const fetchShelters = async () => {
        setShelterLoading(true);
        setShelterError('');

        try {
            const savedUser = localStorage.getItem('aidbridge_user');
            const userData = savedUser ? JSON.parse(savedUser) : null;
            const token = userData?.token;

            if (!token) {
                throw new Error('Please sign in again.');
            }

            const response = await fetch(
                `${API_BASE_URL}/shelters`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            if (!response.ok) {
                throw new Error(
                    `Failed to load shelters: HTTP ${response.status}`
                );
            }

            const data = await response.json();

            setShelters(Array.isArray(data) ? data : []);

        } catch (err) {
            console.error('Shelters error:', err);
            setShelterError(
                err.message || 'Failed to load shelters.'
            );
        } finally {
            setShelterLoading(false);
        }
    };

    const handleCreateShelter = async (e) => {
        e.preventDefault();

        setShelterMessage('');
        setShelterSaving(true);

        try {
            const totalCapacity = Number(shelterFormData.totalCapacity);
            const occupied = Number(shelterFormData.occupied);
            const lat = Number(shelterFormData.lat);
            const lng = Number(shelterFormData.lng);

            if (!shelterFormData.name.trim()) {
                throw new Error('Shelter name is required.');
            }

            if (
                !Number.isInteger(totalCapacity) ||
                !Number.isInteger(occupied) ||
                totalCapacity <= 0 ||
                occupied < 0 ||
                occupied > totalCapacity
            ) {
                throw new Error('Please enter valid capacity and occupancy.');
            }

            if (
                shelterFormData.lat.trim() === '' ||
                shelterFormData.lng.trim() === '' ||
                !Number.isFinite(lat) ||
                !Number.isFinite(lng) ||
                lat < -90 || lat > 90 ||
                lng < -180 || lng > 180
            ) {
                throw new Error('Please enter valid latitude and longitude.');
            }

            const savedUser = localStorage.getItem('aidbridge_user');
            const userData = savedUser ? JSON.parse(savedUser) : null;
            const token = userData?.token;

            if (!token) {
                throw new Error('Please sign in again.');
            }

            const response = await fetch(
                `${API_BASE_URL}/shelters`,
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${token}`
                    },
                    body: JSON.stringify({
                        name: shelterFormData.name.trim(),
                        address: shelterFormData.address.trim(),
                        lat,
                        lng,
                        totalCapacity,
                        occupied,
                        manager: shelterFormData.manager.trim(),
                        contact: shelterFormData.contact.trim()
                    })
                }
            );

            if (!response.ok) {
                const message = await response.text();
                throw new Error(message || `HTTP ${response.status}`);
            }

            setShelterFormData({
                name: '',
                address: '',
                lat: '',
                lng: '',
                totalCapacity: '',
                occupied: '',
                manager: '',
                contact: ''
            });

            await fetchShelters();

            setShelterMessageType('success');
            setShelterMessage('Shelter created successfully!');

        } catch (err) {
            console.error('Create shelter error:', err);
            setShelterMessageType('error');
            setShelterMessage(err.message || 'Failed to create shelter.');
        } finally {
            setShelterSaving(false);
        }
    };


    const handleEditShelter = (shelter) => {
        const shelterId = shelter.id ?? shelter.Id;

        setEditingShelterId(shelterId);

        setShelterFormData({
            name: shelter.name ?? shelter.Name ?? '',
            address: shelter.address ?? shelter.Address ?? '',
            lat: String(shelter.lat ?? shelter.Lat ?? ''),
            lng: String(shelter.lng ?? shelter.Lng ?? ''),
            totalCapacity: String(
                shelter.totalCapacity ?? shelter.TotalCapacity ?? ''
            ),
            occupied: String(
                shelter.occupied ?? shelter.Occupied ?? ''
            ),
            manager: shelter.manager ?? shelter.Manager ?? '',
            contact: shelter.contact ?? shelter.Contact ?? ''
        });

        setShelterMessage('');
        setShelterMessageType('');
    };


    const handleUpdateShelter = async (e) => {
        e.preventDefault();

        setShelterMessage('');
        setShelterSaving(true);

        try {
            const totalCapacity = Number(shelterFormData.totalCapacity);
            const occupied = Number(shelterFormData.occupied);
            const lat = Number(shelterFormData.lat);
            const lng = Number(shelterFormData.lng);

            if (!shelterFormData.name.trim()) {
                throw new Error('Shelter name is required.');
            }

            if (
                !Number.isInteger(totalCapacity) ||
                !Number.isInteger(occupied) ||
                totalCapacity <= 0 ||
                occupied < 0 ||
                occupied > totalCapacity
            ) {
                throw new Error('Invalid shelter capacity or occupancy.');
            }

            if (
                shelterFormData.lat.trim() === '' ||
                shelterFormData.lng.trim() === '' ||
                !Number.isFinite(lat) ||
                !Number.isFinite(lng) ||
                lat < -90 || lat > 90 ||
                lng < -180 || lng > 180
            ) {
                throw new Error('Please enter valid coordinates.');
            }

            const savedUser = localStorage.getItem('aidbridge_user');
            const userData = savedUser ? JSON.parse(savedUser) : null;
            const token = userData?.token;

            if (!token) {
                throw new Error('Please sign in again.');
            }

            const response = await fetch(
                `${API_BASE_URL}/shelters/${encodeURIComponent(editingShelterId)}`,
                {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${token}`
                    },
                    body: JSON.stringify({
                        name: shelterFormData.name.trim(),
                        address: shelterFormData.address.trim(),
                        lat,
                        lng,
                        totalCapacity,
                        occupied,
                        manager: shelterFormData.manager.trim(),
                        contact: shelterFormData.contact.trim()
                    })
                }
            );

            if (!response.ok) {
                const message = await response.text();
                throw new Error(message || `HTTP ${response.status}`);
            }

            setEditingShelterId(null);

            setShelterFormData({
                name: '',
                address: '',
                lat: '',
                lng: '',
                totalCapacity: '',
                occupied: '',
                manager: '',
                contact: ''
            });

            await fetchShelters();

            setShelterMessageType('success');
            setShelterMessage('Shelter updated successfully!');

        } catch (err) {
            console.error('Update shelter error:', err);
            setShelterMessageType('error');
            setShelterMessage(err.message || 'Failed to update shelter.');
        } finally {
            setShelterSaving(false);
        }
    };

    const handleDeleteShelter = async (shelter) => {
        const shelterId = shelter.id ?? shelter.Id;
        const shelterName = shelter.name ?? shelter.Name;

        const confirmed = window.confirm(
            `Are you sure you want to delete ${shelterName}?`
        );

        if (!confirmed) return;

        try {
            setDeletingShelterId(shelterId);
            setShelterMessage('');

            const storedUser = JSON.parse(
                localStorage.getItem('aidbridge_user') || '{}'
            );

            const response = await fetch(
                `${API_BASE_URL}/shelters/${encodeURIComponent(shelterId)}`,
                {
                    method: 'DELETE',
                    headers: {
                        Authorization: `Bearer ${storedUser.token}`
                    }
                }
            );

            const data = await response.json().catch(() => ({}));

            if (!response.ok) {
                throw new Error(
                    data.message || data.title || 'Failed to delete shelter.'
                );
            }

            setShelterMessage(
                data.message || 'Shelter deleted successfully.'
            );
            setShelterMessageType('success');

            await fetchShelters();

        } catch (error) {
            setShelterMessage(error.message);
            setShelterMessageType('error');
        } finally {
            setDeletingShelterId(null);
        }
    };

    const handleUpdateOccupancy = async (shelter) => {
        const shelterId = shelter.id ?? shelter.Id;
        const count = Number(occupancyCounts[shelterId]);

        if (!Number.isInteger(count) || count <= 0) {
            setShelterMessage('Please enter a valid number greater than zero.');
            setShelterMessageType('error');
            return;
        }

        try {
            setUpdatingOccupancyId(shelterId);
            setShelterMessage('');

            const storedUser = JSON.parse(
                localStorage.getItem('aidbridge_user') || '{}'
            );

            const response = await fetch(
                `${API_BASE_URL}/shelters/${encodeURIComponent(shelterId)}/occupancy?count=${count}`,
                {
                    method: 'PATCH',
                    headers: {
                        Authorization: `Bearer ${storedUser.token}`
                    }
                }
            );

            const responseText = await response.text();

            let data = {};
            try {
                data = responseText ? JSON.parse(responseText) : {};
            } catch {
                data = { message: responseText };
            }

            if (!response.ok) {
                throw new Error(
                    data.message || data.title || 'Failed to update occupancy.'
                );
            }

            setShelterMessage('Shelter occupancy updated successfully.');
            setShelterMessageType('success');

            setOccupancyCounts(prev => ({
                ...prev,
                [shelterId]: ''
            }));

            await fetchShelters();

        } catch (error) {
            setShelterMessage(error.message);
            setShelterMessageType('error');
        } finally {
            setUpdatingOccupancyId(null);
        }
    };

    const handleCreateResource = async (e) => {
        e.preventDefault();

        setFormMessage('');
        setSaving(true);

        try {
            if (!formData.name.trim()) {
                throw new Error('Resource name is required.');
            }

            const total = Number(formData.totalQuantity);
            const available = Number(formData.availableQuantity);

            if (
                !Number.isInteger(total) ||
                !Number.isInteger(available) ||
                total < 0 ||
                available < 0 ||
                available > total
            ) {
                throw new Error('Please enter valid resource quantities.');
            }

            const savedUser = localStorage.getItem('aidbridge_user');
            const userData = savedUser ? JSON.parse(savedUser) : null;
            const token = userData?.token;

            if (!token) {
                throw new Error('Please sign in again.');
            }

            const response = await fetch(
                `${API_BASE_URL}/resources`,
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${token}`
                    },
                    body: JSON.stringify({
                        name: formData.name.trim(),
                        category: formData.category.trim(),
                        totalQuantity: total,
                        availableQuantity: available,
                        unit: formData.unit.trim()
                    })
                }
            );

            if (!response.ok) {
                const message = await response.text();
                throw new Error(message || `HTTP ${response.status}`);
            }

            setFormMessageType('success');
            setFormMessage('Resource created successfully!');

            setFormData({
                name: '',
                category: '',
                totalQuantity: '',
                availableQuantity: '',
                unit: ''
            });

            await fetchResources();

        } catch (err) {
            console.error('Create resource error:', err);
            setFormMessageType('error');
            setFormMessage(err.message || 'Failed to create resource.');
        } finally {
            setSaving(false);
        }
    };


    const handleEditResource = (resource) => {
        const resourceId = resource.id ?? resource.Id;

        setEditingResourceId(resourceId);

        setFormData({
            name: resource.name ?? resource.Name ?? '',
            category: resource.category ?? resource.Category ?? '',
            totalQuantity: String(
                resource.totalQuantity ?? resource.TotalQuantity ?? ''
            ),
            availableQuantity: String(
                resource.availableQuantity ?? resource.AvailableQuantity ?? ''
            ),
            unit: resource.unit ?? resource.Unit ?? ''
        });

        setFormMessage('');
        setFormMessageType('');
    };


    const handleUpdateResource = async (e) => {
        e.preventDefault();

        setFormMessage('');
        setSaving(true);

        try {
            const total = Number(formData.totalQuantity);
            const available = Number(formData.availableQuantity);

            if (!formData.name.trim()) {
                throw new Error('Resource name is required.');
            }

            if (
                !Number.isInteger(total) ||
                !Number.isInteger(available) ||
                total < 0 ||
                available < 0 ||
                available > total
            ) {
                throw new Error('Please enter valid resource quantities.');
            }

            const savedUser = localStorage.getItem('aidbridge_user');
            const userData = savedUser ? JSON.parse(savedUser) : null;
            const token = userData?.token;

            if (!token) {
                throw new Error('Please sign in again.');
            }

            const response = await fetch(
                `${API_BASE_URL}/resources/${encodeURIComponent(editingResourceId)}`,
                {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${token}`
                    },
                    body: JSON.stringify({
                        name: formData.name.trim(),
                        category: formData.category.trim(),
                        totalQuantity: total,
                        availableQuantity: available,
                        unit: formData.unit.trim()
                    })
                }
            );

            if (!response.ok) {
                const message = await response.text();
                throw new Error(message || `HTTP ${response.status}`);
            }

            setFormMessageType('success');
            setFormMessage('Resource updated successfully!');

            setEditingResourceId(null);

            setFormData({
                name: '',
                category: '',
                totalQuantity: '',
                availableQuantity: '',
                unit: ''
            });

            await fetchResources();

        } catch (err) {
            console.error('Update resource error:', err);
            setFormMessageType('error');
            setFormMessage(err.message || 'Failed to update resource.');
        } finally {
            setSaving(false);
        }
    };


    const handleDeleteResource = async (resource) => {
        const resourceId = resource.id ?? resource.Id;
        const resourceName = resource.name ?? resource.Name;

        const confirmed = window.confirm(
            `Are you sure you want to delete "${resourceName}"?`
        );

        if (!confirmed) return;

        setDeletingResourceId(resourceId);
        setFormMessage('');

        try {
            const savedUser = localStorage.getItem('aidbridge_user');
            const userData = savedUser ? JSON.parse(savedUser) : null;
            const token = userData?.token;

            if (!token) {
                throw new Error('Please sign in again.');
            }

            const response = await fetch(
                `${API_BASE_URL}/resources/${encodeURIComponent(resourceId)}`,
                {
                    method: 'DELETE',
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            if (!response.ok) {
                const message = await response.text();
                throw new Error(message || `HTTP ${response.status}`);
            }

            if (editingResourceId === resourceId) {
                setEditingResourceId(null);
                setFormData({
                    name: '',
                    category: '',
                    totalQuantity: '',
                    availableQuantity: '',
                    unit: ''
                });
            }

            await fetchResources();

            setFormMessageType('success');
            setFormMessage('Resource deleted successfully!');

        } catch (err) {
            console.error('Delete resource error:', err);
            setFormMessageType('error');
            setFormMessage(err.message || 'Failed to delete resource.');
        } finally {
            setDeletingResourceId(null);
        }
    };


    const handleAllocateResource = async (resource) => {
        const resourceId = resource.id ?? resource.Id;
        const amount = Number(allocationAmounts[resourceId]);

        if (!Number.isInteger(amount) || amount <= 0) {
            setFormMessageType('error');
            setFormMessage('Enter a valid allocation quantity.');
            return;
        }

        setAllocatingResourceId(resourceId);
        setFormMessage('');

        try {
            const savedUser = localStorage.getItem('aidbridge_user');
            const userData = savedUser ? JSON.parse(savedUser) : null;
            const token = userData?.token;

            if (!token) {
                throw new Error('Please sign in again.');
            }

            const response = await fetch(
                `${API_BASE_URL}/resources/${encodeURIComponent(resourceId)}/allocate?amount=${amount}`,
                {
                    method: 'PATCH',
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            if (!response.ok) {
                const message = await response.text();
                throw new Error(message || `HTTP ${response.status}`);
            }

            await fetchResources();

            setAllocationAmounts(prev => ({
                ...prev,
                [resourceId]: ''
            }));

            setFormMessageType('success');
            setFormMessage(`${amount} units allocated successfully!`);

        } catch (err) {
            console.error('Resource allocation error:', err);
            setFormMessageType('error');
            setFormMessage(err.message || 'Failed to allocate resource.');
        } finally {
            setAllocatingResourceId(null);
        }
    };


    useEffect(() => {
        fetchResources();
        fetchShelters();
    }, []);

    return (
        <div className="space-y-6">

            <div className="bg-white dark:bg-[#111C2E] p-6 rounded-2xl border border-[#DCE4EC] dark:border-[#2B3A4D] shadow-sm flex justify-between items-center">
                <div>
                    <h1 className="text-2xl font-black text-[#17212F] dark:text-white">
                        Resources Management
                    </h1>
                    <p className="text-sm text-[#718096] mt-2">
                        Manage emergency supplies and inventory.
                    </p>
                </div>

                <button
                    onClick={fetchResources}
                    disabled={loading}
                    className="px-4 py-2 bg-[#0F766E] hover:bg-[#115E59] text-white text-xs font-bold rounded-xl disabled:opacity-50"
                >
                    {loading ? 'Loading...' : 'Refresh'}
                </button>
            </div>

            <div className="bg-white dark:bg-[#111C2E] p-5 rounded-2xl border border-[#DCE4EC] dark:border-[#2B3A4D] shadow-sm space-y-4">

                <div>
                    <h2 className="font-bold text-[#17212F] dark:text-white text-lg">
                        Add New Resource
                    </h2>
                    <p className="text-xs text-[#718096] mt-1">
                        Register new emergency supplies in the inventory.
                    </p>
                </div>

                <form
                    onSubmit={
                        editingResourceId !== null
                            ? handleUpdateResource
                            : handleCreateResource
                    }
                    className="space-y-4"
                >

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                        <div>
                            <label className="block text-xs font-bold text-[#526174] dark:text-[#CBD5E1] mb-2">
                                Resource Name
                            </label>
                            <input
                                type="text"
                                required
                                placeholder="e.g. Drinking Water"
                                value={formData.name}
                                onChange={(e) => setFormData({
                                    ...formData,
                                    name: e.target.value
                                })}
                                className="w-full p-3 rounded-lg border border-[#DCE4EC] dark:border-[#2B3A4D] bg-white dark:bg-[#1B293B] text-sm text-[#17212F] dark:text-white"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-[#526174] dark:text-[#CBD5E1] mb-2">
                                Category
                            </label>
                            <input
                                type="text"
                                required
                                placeholder="e.g. Water, Food, Medicine"
                                value={formData.category}
                                onChange={(e) => setFormData({
                                    ...formData,
                                    category: e.target.value
                                })}
                                className="w-full p-3 rounded-lg border border-[#DCE4EC] dark:border-[#2B3A4D] bg-white dark:bg-[#1B293B] text-sm text-[#17212F] dark:text-white"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-[#526174] dark:text-[#CBD5E1] mb-2">
                                Total Quantity
                            </label>
                            <input
                                type="number"
                                min="0"
                                step="1"
                                required
                                placeholder="e.g. 500"
                                value={formData.totalQuantity}
                                onChange={(e) => setFormData({
                                    ...formData,
                                    totalQuantity: e.target.value
                                })}
                                className="w-full p-3 rounded-lg border border-[#DCE4EC] dark:border-[#2B3A4D] bg-white dark:bg-[#1B293B] text-sm text-[#17212F] dark:text-white"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-[#526174] dark:text-[#CBD5E1] mb-2">
                                Available Quantity
                            </label>
                            <input
                                type="number"
                                min="0"
                                step="1"
                                required
                                placeholder="e.g. 300"
                                value={formData.availableQuantity}
                                onChange={(e) => setFormData({
                                    ...formData,
                                    availableQuantity: e.target.value
                                })}
                                className="w-full p-3 rounded-lg border border-[#DCE4EC] dark:border-[#2B3A4D] bg-white dark:bg-[#1B293B] text-sm text-[#17212F] dark:text-white"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-[#526174] dark:text-[#CBD5E1] mb-2">
                                Unit
                            </label>
                            <input
                                type="text"
                                required
                                placeholder="e.g. Bottles, Packs, Cans"
                                value={formData.unit}
                                onChange={(e) => setFormData({
                                    ...formData,
                                    unit: e.target.value
                                })}
                                className="w-full p-3 rounded-lg border border-[#DCE4EC] dark:border-[#2B3A4D] bg-white dark:bg-[#1B293B] text-sm text-[#17212F] dark:text-white"
                            />
                        </div>

                    </div>

                    {formMessage && (
                        <p className={`text-sm font-semibold ${formMessageType === 'error'
                                ? 'text-red-500'
                                : 'text-green-500'
                            }`}>
                            {formMessage}
                        </p>
                    )}

                    <button
                        type="submit"
                        disabled={saving}
                        className="px-5 py-3 bg-[#0F766E] hover:bg-[#115E59] text-white text-sm font-bold rounded-xl disabled:opacity-50"
                    >
                        {saving
                            ? (editingResourceId !== null ? 'Updating...' : 'Saving Resource...')
                            : (editingResourceId !== null ? 'Update Resource' : 'Add Resource')
                        }
                    </button>

                    {editingResourceId !== null && (
                        <button
                            type="button"
                            onClick={() => {
                                setEditingResourceId(null);
                                setFormData({
                                    name: '',
                                    category: '',
                                    totalQuantity: '',
                                    availableQuantity: '',
                                    unit: ''
                                });
                                setFormMessage('');
                                setFormMessageType('');
                            }}
                            className="px-5 py-3 bg-gray-500 hover:bg-gray-600 text-white text-sm font-bold rounded-xl"
                        >
                            Cancel Edit
                        </button>
                    )}

                </form>
            </div>

            <div className="bg-white dark:bg-[#111C2E] p-5 rounded-2xl border border-[#DCE4EC] dark:border-[#2B3A4D] shadow-sm">

                <h2 className="font-bold text-[#17212F] dark:text-white mb-4">
                    Available Resources
                </h2>

                {loading ? (
                    <p className="text-sm text-[#718096]">
                        Loading resources...
                    </p>
                ) : error ? (
                    <p className="text-sm text-red-500 font-semibold">
                        {error}
                    </p>
                ) : resources.length === 0 ? (
                    <p className="text-sm text-[#718096]">
                        No resources available.
                    </p>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="min-w-[700px] w-full text-left text-xs">

                            <thead className="bg-[#F1F5F9] dark:bg-[#1B293B] text-[#526174] dark:text-[#CBD5E1] uppercase">
                                <tr>
                                    <th className="p-3">Resource ID</th>
                                    <th className="p-3">Name</th>
                                    <th className="p-3">Category</th>
                                    <th className="p-3">Total Quantity</th>
                                    <th className="p-3">Available</th>
                                    <th className="p-3">Unit</th>
                                    <th className="p-3">Allocate Stock</th>
                                    <th className="p-3">Actions</th>

                                </tr>
                            </thead>


                                        <tbody className="divide-y divide-[#E8EDF2] dark:divide-[#2B3A4D]">
                                            {resources.map((resource) => (
                                                <tr
                                                    key={resource.id ?? resource.Id}
                                                    className="hover:bg-[#F7F9FC] dark:hover:bg-[#243449]/50"
                                                >
                                                    {/* Resource ID */}
                                                    <td className="p-3 font-mono font-bold text-[#0F766E]">
                                                        {resource.id ?? resource.Id}
                                                    </td>

                                                    {/* Name */}
                                                    <td className="p-3 font-semibold text-[#17212F] dark:text-white">
                                                        {resource.name ?? resource.Name}
                                                    </td>

                                                    {/* Category */}
                                                    <td className="p-3 text-[#526174] dark:text-[#CBD5E1]">
                                                        {resource.category ?? resource.Category}
                                                    </td>

                                                    {/* Total Quantity */}
                                                    <td className="p-3 text-[#526174] dark:text-[#CBD5E1]">
                                                        {resource.totalQuantity ?? resource.TotalQuantity}
                                                    </td>

                                                    {/* Available Quantity */}
                                                    <td className="p-3 font-bold text-green-600">
                                                        {resource.availableQuantity ?? resource.AvailableQuantity}
                                                    </td>

                                                    {/* Unit */}
                                                    <td className="p-3 text-[#526174] dark:text-[#CBD5E1]">
                                                        {resource.unit ?? resource.Unit}
                                                    </td>

                                                    {/* Allocate Stock Column */}
                                                    <td className="p-3">
                                                        <div className="flex items-center gap-2">
                                                            <input
                                                                type="number"
                                                                min="1"
                                                                max={resource.availableQuantity ?? resource.AvailableQuantity}
                                                                placeholder="Amount"
                                                                value={allocationAmounts[resource.id ?? resource.Id] ?? ''}
                                                                onChange={(e) =>
                                                                    setAllocationAmounts(prev => ({
                                                                        ...prev,
                                                                        [resource.id ?? resource.Id]: e.target.value
                                                                    }))
                                                                }
                                                                className="w-20 px-2 py-2 rounded-lg border border-[#DCE4EC] dark:border-[#2B3A4D] bg-white dark:bg-[#1B293B] text-[#17212F] dark:text-white text-xs"
                                                            />

                                                            <button
                                                                type="button"
                                                                onClick={() => handleAllocateResource(resource)}
                                                                disabled={
                                                                    allocatingResourceId === (resource.id ?? resource.Id) ||
                                                                    Number(allocationAmounts[resource.id ?? resource.Id]) <= 0 ||
                                                                    Number(allocationAmounts[resource.id ?? resource.Id]) >
                                                                    (resource.availableQuantity ?? resource.AvailableQuantity)
                                                                }
                                                                className="px-3 py-2 bg-[#0F766E] hover:bg-[#115E59] text-white text-xs font-bold rounded-lg disabled:opacity-50"
                                                            >
                                                                {allocatingResourceId === (resource.id ?? resource.Id)
                                                                    ? 'Allocating...'
                                                                    : 'Allocate'}
                                                            </button>
                                                        </div>
                                                    </td>

                                                    {/* Actions Column */}
                                                    <td className="p-3">
                                                        <div className="flex flex-wrap items-center gap-2">
                                                            <button
                                                                type="button"
                                                                onClick={() => handleEditResource(resource)}
                                                                className="px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg"
                                                            >
                                                                Edit
                                                            </button>

                                                            <button
                                                                type="button"
                                                                onClick={() => handleDeleteResource(resource)}
                                                                disabled={deletingResourceId === (resource.id ?? resource.Id)}
                                                                className="px-3 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-lg disabled:opacity-50"
                                                            >
                                                                {deletingResourceId === (resource.id ?? resource.Id)
                                                                    ? 'Deleting...'
                                                                    : 'Delete'}
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>


                        </table>
                    </div>
                )}

                <p className="text-xs text-[#718096] mt-4">
                    Total Resources: {resources.length}
                </p>

            </div>

            {/* SHELTER MANAGEMENT SECTION */}
            <div className="bg-white dark:bg-[#111C2E] p-5 rounded-2xl border border-[#DCE4EC] dark:border-[#2B3A4D] shadow-sm">

                <div className="mb-4">
                    <h2 className="text-xl font-bold text-[#17212F] dark:text-white">
                        Shelter Management
                    </h2>
                    <p className="text-sm text-[#718096] mt-1">
                        View shelter locations, capacity and occupancy.
                    </p>
                </div>

                {/* ADD NEW SHELTER FORM */}
                <div className="bg-white dark:bg-[#111C2E] p-5 rounded-2xl border border-[#DCE4EC] dark:border-[#2B3A4D] shadow-sm space-y-4 mb-6">

                    <div>
                        <h3 className="text-lg font-bold text-[#17212F] dark:text-white">
                            Add New Shelter
                        </h3>
                        <p className="text-sm text-[#718096] mt-1">
                            Register a new emergency shelter.
                        </p>
                    </div>

                    <form
                        onSubmit={
                            editingShelterId !== null
                                ? handleUpdateShelter
                                : handleCreateShelter
                        }
                        className="space-y-4"
                    >

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                            <div>
                                <label className="block text-xs font-bold text-[#526174] dark:text-[#CBD5E1] mb-2">
                                    Shelter Name
                                </label>
                                <input
                                    type="text"
                                    required
                                    value={shelterFormData.name}
                                    placeholder="e.g. Central Community Hall"
                                    onChange={(e) => setShelterFormData({
                                        ...shelterFormData,
                                        name: e.target.value
                                    })}
                                    className="w-full p-3 rounded-lg border border-[#DCE4EC] dark:border-[#2B3A4D] bg-white dark:bg-[#1B293B] text-sm text-[#17212F] dark:text-white"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-[#526174] dark:text-[#CBD5E1] mb-2">
                                    Address
                                </label>
                                <input
                                    type="text"
                                    required
                                    value={shelterFormData.address}
                                    placeholder="Enter shelter address"
                                    onChange={(e) => setShelterFormData({
                                        ...shelterFormData,
                                        address: e.target.value
                                    })}
                                    className="w-full p-3 rounded-lg border border-[#DCE4EC] dark:border-[#2B3A4D] bg-white dark:bg-[#1B293B] text-sm text-[#17212F] dark:text-white"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-[#526174] dark:text-[#CBD5E1] mb-2">
                                    Latitude
                                </label>
                                <input
                                    type="number"
                                    step="any"
                                    min="-90"
                                    max="90"
                                    required
                                    value={shelterFormData.lat}
                                    placeholder="e.g. 7.2083"
                                    onChange={(e) => setShelterFormData({
                                        ...shelterFormData,
                                        lat: e.target.value
                                    })}
                                    className="w-full p-3 rounded-lg border border-[#DCE4EC] dark:border-[#2B3A4D] bg-white dark:bg-[#1B293B] text-sm text-[#17212F] dark:text-white"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-[#526174] dark:text-[#CBD5E1] mb-2">
                                    Longitude
                                </label>
                                <input
                                    type="number"
                                    step="any"
                                    min="-180"
                                    max="180"
                                    required
                                    value={shelterFormData.lng}
                                    placeholder="e.g. 79.8358"
                                    onChange={(e) => setShelterFormData({
                                        ...shelterFormData,
                                        lng: e.target.value
                                    })}
                                    className="w-full p-3 rounded-lg border border-[#DCE4EC] dark:border-[#2B3A4D] bg-white dark:bg-[#1B293B] text-sm text-[#17212F] dark:text-white"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-[#526174] dark:text-[#CBD5E1] mb-2">
                                    Total Capacity
                                </label>
                                <input
                                    type="number"
                                    min="1"
                                    step="1"
                                    required
                                    value={shelterFormData.totalCapacity}
                                    placeholder="e.g. 200"
                                    onChange={(e) => setShelterFormData({
                                        ...shelterFormData,
                                        totalCapacity: e.target.value
                                    })}
                                    className="w-full p-3 rounded-lg border border-[#DCE4EC] dark:border-[#2B3A4D] bg-white dark:bg-[#1B293B] text-sm text-[#17212F] dark:text-white"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-[#526174] dark:text-[#CBD5E1] mb-2">
                                    Current Occupied
                                </label>
                                <input
                                    type="number"
                                    min="0"
                                    step="1"
                                    required
                                    value={shelterFormData.occupied}
                                    placeholder="e.g. 50"
                                    onChange={(e) => setShelterFormData({
                                        ...shelterFormData,
                                        occupied: e.target.value
                                    })}
                                    className="w-full p-3 rounded-lg border border-[#DCE4EC] dark:border-[#2B3A4D] bg-white dark:bg-[#1B293B] text-sm text-[#17212F] dark:text-white"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-[#526174] dark:text-[#CBD5E1] mb-2">
                                    Manager Name
                                </label>
                                <input
                                    type="text"
                                    required
                                    value={shelterFormData.manager}
                                    placeholder="Enter manager name"
                                    onChange={(e) => setShelterFormData({
                                        ...shelterFormData,
                                        manager: e.target.value
                                    })}
                                    className="w-full p-3 rounded-lg border border-[#DCE4EC] dark:border-[#2B3A4D] bg-white dark:bg-[#1B293B] text-sm text-[#17212F] dark:text-white"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-[#526174] dark:text-[#CBD5E1] mb-2">
                                    Contact Number
                                </label>
                                <input
                                    type="tel"
                                    required
                                    value={shelterFormData.contact}
                                    placeholder="Enter contact number"
                                    onChange={(e) => setShelterFormData({
                                        ...shelterFormData,
                                        contact: e.target.value
                                    })}
                                    className="w-full p-3 rounded-lg border border-[#DCE4EC] dark:border-[#2B3A4D] bg-white dark:bg-[#1B293B] text-sm text-[#17212F] dark:text-white"
                                />
                            </div>

                        </div>

                        {shelterMessage && (
                            <p className={`text-sm font-semibold ${shelterMessageType === 'error'
                                    ? 'text-red-500'
                                    : 'text-green-500'
                                }`}>
                                {shelterMessage}
                            </p>
                        )}

                        <button
                            type="submit"
                            disabled={shelterSaving}
                            className="px-5 py-3 bg-[#0F766E] hover:bg-[#115E59] text-white text-sm font-bold rounded-xl disabled:opacity-50"
                        >
                            {shelterSaving
                                ? (editingShelterId !== null ? 'Updating Shelter...' : 'Saving Shelter...')
                                : (editingShelterId !== null ? 'Update Shelter' : 'Add Shelter')
                            }
                        </button>

                        {editingShelterId !== null && (
                            <button
                                type="button"
                                onClick={() => {
                                    setEditingShelterId(null);
                                    setShelterFormData({
                                        name: '',
                                        address: '',
                                        lat: '',
                                        lng: '',
                                        totalCapacity: '',
                                        occupied: '',
                                        manager: '',
                                        contact: ''
                                    });
                                    setShelterMessage('');
                                    setShelterMessageType('');
                                }}
                                className="px-5 py-3 bg-gray-500 hover:bg-gray-600 text-white text-sm font-bold rounded-xl"
                            >
                                Cancel Edit
                            </button>
                        )}


                    </form>
                </div>

                {shelterLoading ? (
                    <p className="text-sm text-[#718096]">
                        Loading shelters...
                    </p>
                ) : shelterError ? (
                    <p className="text-sm text-red-500 font-semibold">
                        {shelterError}
                    </p>
                ) : shelters.length === 0 ? (
                    <p className="text-sm text-[#718096]">
                        No shelters available.
                    </p>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="min-w-[900px] w-full text-left text-xs">

                            <thead className="bg-[#F1F5F9] dark:bg-[#1B293B] text-[#526174] dark:text-[#CBD5E1] uppercase">
                                <tr>
                                    <th className="p-3">Shelter ID</th>
                                    <th className="p-3">Name</th>
                                    <th className="p-3">Address</th>
                                    <th className="p-3">Capacity</th>
                                    <th className="p-3">Occupied</th>
                                    <th className="p-3">Available</th>
                                    <th className="p-3">Manager</th>
                                    <th className="p-3">Contact</th>
                                    <th className="p-3">Status</th>
                                    <th className="p-3">Add People</th>
                                    <th className="p-3">Actions</th>
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-[#E8EDF2] dark:divide-[#2B3A4D]">
                                {shelters.map((shelter) => {
                                    const capacity = Number(
                                        shelter.totalCapacity ?? shelter.TotalCapacity ?? 0
                                    );

                                    const occupied = Number(
                                        shelter.occupied ?? shelter.Occupied ?? 0
                                    );

                                    const available = Math.max(
                                        0,
                                        capacity - occupied
                                    );

                                    return (
                                        <tr
                                            key={shelter.id ?? shelter.Id}
                                            className="hover:bg-[#F7F9FC] dark:hover:bg-[#243449]/50"
                                        >
                                            <td className="p-3 font-mono font-bold text-[#0F766E]">
                                                {shelter.id ?? shelter.Id}
                                            </td>

                                            <td className="p-3 font-semibold text-[#17212F] dark:text-white">
                                                {shelter.name ?? shelter.Name}
                                            </td>

                                            <td className="p-3 text-[#526174] dark:text-[#CBD5E1]">
                                                {shelter.address ?? shelter.Address}
                                            </td>

                                            <td className="p-3 text-[#526174] dark:text-[#CBD5E1]">
                                                {capacity}
                                            </td>

                                            <td className="p-3 font-bold text-orange-500">
                                                {occupied}
                                            </td>

                                            <td className="p-3 font-bold text-green-600">
                                                {available}
                                            </td>

                                            <td className="p-3 text-[#526174] dark:text-[#CBD5E1]">
                                                {shelter.manager ?? shelter.Manager}
                                            </td>

                                            <td className="p-3 text-[#526174] dark:text-[#CBD5E1]">
                                                {shelter.contact ?? shelter.Contact}
                                            </td>

                                            <td className="p-3 text-[#526174] dark:text-[#CBD5E1]">
                                                {shelter.status ?? shelter.Status}
                                            </td>

                                            <td className="p-3">
                                                <div className="flex flex-col gap-2">
                                                    <input
                                                        type="number"
                                                        min="1"
                                                        placeholder="People count"
                                                        value={occupancyCounts[shelter.id ?? shelter.Id] ?? ''}
                                                        onChange={(e) =>
                                                            setOccupancyCounts(prev => ({
                                                                ...prev,
                                                                [shelter.id ?? shelter.Id]: e.target.value
                                                            }))
                                                        }
                                                        className="w-28 px-2 py-2 rounded-lg bg-slate-800 text-white border border-slate-600"
                                                    />

                                                    <button
                                                        type="button"
                                                        onClick={() => handleUpdateOccupancy(shelter)}
                                                        disabled={
                                                            updatingOccupancyId === (shelter.id ?? shelter.Id)
                                                        }
                                                        className="px-3 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
                                                    >
                                                        {updatingOccupancyId === (shelter.id ?? shelter.Id)
                                                            ? 'Updating...'
                                                            : 'Add People'}
                                                    </button>
                                                </div>
                                            </td>
                                            <td className="p-3">
                                                <button
                                                    type="button"
                                                    onClick={() => handleEditShelter(shelter)}
                                                    className="px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg"
                                                >
                                                    Edit
                                                </button>

                                                <button
                                                    type="button"
                                                    onClick={() => handleDeleteShelter(shelter)}
                                                    disabled={
                                                        deletingShelterId === (shelter.id ?? shelter.Id)
                                                    }
                                                    className="px-3 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50"
                                                >
                                                    {deletingShelterId === (shelter.id ?? shelter.Id)
                                                        ? 'Deleting...'
                                                        : 'Delete'}
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>

                        </table>
                    </div>
                )}

                <p className="text-xs text-[#718096] mt-4">
                    Total Shelters: {shelters.length}
                </p>

            </div>


        </div>
    );
};

// --- OTHER PAGES ---

const AIDecisionSupportPage = () => {
    const [recommendations, setRecommendations] = useState(null);
    const [auditLogs, setAuditLogs] = useState(null);
    const [forecast, setForecast] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const [overrideMessage, setOverrideMessage] = useState('');
    const [overrideForm, setOverrideForm] = useState({
        requestId: '',
        decision: 'Approved',
        notes: ''
    });

    const [overrideSaving, setOverrideSaving] = useState(false);
    const [overrideMessageType, setOverrideMessageType] = useState('');

    const fetchAIData = async () => {
        setLoading(true);
        setError('');

        try {
            const savedUser = localStorage.getItem('aidbridge_user');
            const userData = savedUser ? JSON.parse(savedUser) : null;
            const token = userData?.token;

            if (!token) {
                throw new Error('Please sign in again.');
            }

            const headers = {
                Authorization: `Bearer ${token}`
            };

            const urls = [
                `${API_BASE_URL}/AIDecision/recommendations`,
                `${API_BASE_URL}/AIDecision/audit-log`,
                `${API_BASE_URL}/AIDecision/forecast`
            ];

            const responses = await Promise.all(
                urls.map(url => fetch(url, { headers }))
            );

            const names = [
                'AI Recommendations',
                'Audit Logs',
                'Crisis Forecast'
            ];

            for (let i = 0; i < responses.length; i++) {
                if (!responses[i].ok) {
                    throw new Error(
                        `${names[i]} failed: HTTP ${responses[i].status}`
                    );
                }
            }

            const [recommendationData, auditData, forecastData] =
                await Promise.all(
                    responses.map(response => response.json())
                );

            setRecommendations(recommendationData);
            setAuditLogs(auditData);
            setForecast(forecastData);

        } catch (err) {
            console.error('AI Dashboard error:', err);
            setError(err.message || 'Failed to load AI data.');
        } finally {
            setLoading(false);
        }
    };

    const handleHumanOverride = async (e) => {
        e.preventDefault();
        setOverrideMessage('');

        if (!overrideForm.requestId.trim()) {
            setOverrideMessage('Please enter a Request ID.');
            return;
        }

        try {
            setOverrideSaving(true);

            const savedUser = localStorage.getItem('aidbridge_user');
            const userData = savedUser ? JSON.parse(savedUser) : null;
            const token = userData?.token;

            if (!token) {
                throw new Error('Please sign in again.');
            }

            const response = await fetch(
                `${API_BASE_URL}/AIDecision/human-override`,
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${token}`
                    },
                    body: JSON.stringify({
                        requestId: overrideForm.requestId.trim(),
                        decision: overrideForm.decision,
                        officerEmail: userData.email,
                        notes: overrideForm.notes
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || 'Failed to save human decision.'
                );
            }

            setOverrideMessage('Human decision saved successfully!');

            setOverrideForm({
                requestId: '',
                decision: 'Approved',
                notes: ''
            });

            // Refresh audit logs
            await fetchAIData();

        } catch (err) {
            console.error('Human Override Error:', err);
            setOverrideMessage(err.message);
        } finally {
            setOverrideSaving(false);
        }
    };


    useEffect(() => {
        fetchAIData();
    }, []);

    const displayData = (data) => (
        <pre className="text-xs text-[#526174] dark:text-[#CBD5E1] whitespace-pre-wrap break-words overflow-auto max-h-80">
            {data === null
                ? 'No data available.'
                : JSON.stringify(data, null, 2)}
        </pre>
    );

    return (
        <div className="space-y-6">

            <div className="bg-white dark:bg-[#111C2E] p-6 rounded-2xl border border-[#DCE4EC] dark:border-[#2B3A4D] shadow-sm flex justify-between items-center">
                <div>
                    <h1 className="text-2xl font-black text-[#17212F] dark:text-white">
                        AI Decision Support
                    </h1>
                    <p className="text-xs text-[#718096] mt-1">
                        AI recommendations, emergency forecasting and decision audit.
                    </p>
                </div>

                <button
                    onClick={fetchAIData}
                    disabled={loading}
                    className="px-4 py-2 bg-[#0F766E] hover:bg-[#115E59] disabled:opacity-50 text-white text-xs font-bold rounded-xl"
                >
                    {loading ? 'Loading...' : 'Refresh AI Data'}
                </button>
            </div>


            {loading && (
                <div className="bg-white dark:bg-[#111C2E] p-5 rounded-xl border border-[#DCE4EC] dark:border-[#2B3A4D]">
                    Loading AI information...
                </div>
            )}

            {error && (
                <div className="bg-red-100 text-red-700 p-4 rounded-xl text-sm">
                    {error}
                </div>
            )}

            <form
                onSubmit={handleHumanOverride}
                className="bg-white dark:bg-[#111C2E] p-6 rounded-2xl border border-[#DCE4EC] dark:border-[#2B3A4D] shadow-sm space-y-4"
            >
                <div>
                    <h2 className="text-lg font-bold text-[#17212F] dark:text-white">
                        Human Decision Override
                    </h2>
                    <p className="text-xs text-[#718096] mt-1">
                        Review AI recommendations and record the final human decision.
                    </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-xs font-bold text-[#526174] dark:text-[#CBD5E1] mb-2">
                            Request ID
                        </label>
                        <input
                            type="text"
                            required
                            placeholder="REQ-2026-001"
                            value={overrideForm.requestId}
                            onChange={(e) =>
                                setOverrideForm({
                                    ...overrideForm,
                                    requestId: e.target.value
                                })
                            }
                            className="w-full px-3 py-2 border border-[#C5D0DC] dark:border-[#2B3A4D] rounded-lg text-sm bg-white dark:bg-[#111C2E] text-[#17212F] dark:text-white"
                        />
                    </div>

                    <div>
                        <label className="block text-xs font-bold text-[#526174] dark:text-[#CBD5E1] mb-2">
                            Human Decision
                        </label>
                        <select
                            value={overrideForm.decision}
                            onChange={(e) =>
                                setOverrideForm({
                                    ...overrideForm,
                                    decision: e.target.value
                                })
                            }
                            className="w-full px-3 py-2 border border-[#C5D0DC] dark:border-[#2B3A4D] rounded-lg text-sm bg-white dark:bg-[#111C2E] text-[#17212F] dark:text-white"
                        >
                            <option value="Approved">Approved</option>
                            <option value="Rejected">Rejected</option>
                        </select>
                    </div>
                </div>

                <div>
                    <label className="block text-xs font-bold text-[#526174] dark:text-[#CBD5E1] mb-2">
                        Decision Notes
                    </label>
                    <textarea
                        rows={3}
                        value={overrideForm.notes}
                        onChange={(e) =>
                            setOverrideForm({
                                ...overrideForm,
                                notes: e.target.value
                            })
                        }
                        placeholder="Enter the reason for your decision..."
                        className="w-full px-3 py-2 border border-[#C5D0DC] dark:border-[#2B3A4D] rounded-lg text-sm bg-white dark:bg-[#111C2E] text-[#17212F] dark:text-white"
                    />
                </div>

                {overrideMessage && (
                    <p className={`text-sm font-semibold ${overrideMessageType === 'error'
                            ? 'text-red-500'
                            : 'text-green-500'
                        }`}>
                        {overrideMessage}
                    </p>
                )}

                <button
                    type="submit"
                    disabled={overrideSaving}
                    className="px-5 py-3 bg-[#0F766E] hover:bg-[#115E59] disabled:opacity-50 text-white text-sm font-bold rounded-xl"
                >
                    {overrideSaving ? 'Saving Decision...' : 'Submit Human Decision'}
                </button>
            </form>


            {!loading && !error && (
                <>
                   
<div className="bg-white dark:bg-[#111C2E] p-5 rounded-2xl border border-[#DCE4EC] dark:border-[#2B3A4D] shadow-sm space-y-4">
    <div className="flex justify-between items-center">
        <div>
            <h2 className="font-bold text-[#17212F] dark:text-white">
                AI Recommendations
            </h2>
            <p className="text-xs text-[#718096] mt-1">
                Emergency request analysis and resource matching
            </p>
        </div>

        <span className="text-xs bg-teal-100 text-teal-800 px-3 py-1 rounded-full font-bold">
            {Array.isArray(recommendations)
                ? recommendations.length
                : 0} Recommendations
        </span>
    </div>

    {Array.isArray(recommendations) && recommendations.length > 0 ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {recommendations.map((r) => (
                <div
                    key={r.id}
                    className="border border-[#DCE4EC] dark:border-[#2B3A4D] rounded-xl p-4 space-y-3"
                >
                    <div className="flex justify-between items-center gap-2">
                        <span className="font-mono text-xs font-bold text-[#0F766E]">
                            {r.requestId}
                        </span>

                        <span className={`text-xs font-bold px-2 py-1 rounded-full ${
                            r.isDuplicate
                                ? 'bg-red-100 text-red-700'
                                : 'bg-green-100 text-green-700'
                        }`}>
                            {r.isDuplicate
                                ? 'Potential Duplicate'
                                : 'No Duplicate'}
                        </span>
                    </div>

                    <div>
                        <p className="text-xs text-[#718096]">
                            Recommended Category
                        </p>
                        <p className="font-bold text-[#17212F] dark:text-white">
                            {r.recommendedCategory || 'Not available'}
                        </p>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <div className="bg-[#F1F5F9] dark:bg-[#1B293B] p-3 rounded-lg">
                            <p className="text-xs text-[#718096]">
                                Priority Score
                            </p>
                            <p className="text-2xl font-black text-[#0F766E]">
                                {r.recommendedPriorityScore ?? 0}
                            </p>
                            <p className="text-xs text-[#718096]">
                                Out of 100
                            </p>
                        </div>

                        <div className="bg-[#F1F5F9] dark:bg-[#1B293B] p-3 rounded-lg">
                            <p className="text-xs text-[#718096]">
                                Input Completeness
                            </p>
                            <p className="text-2xl font-black text-[#17212F] dark:text-white">
                                {Math.round((Number(r.confidence) || 0) * 100)}%
                            </p>
                            <p className="text-xs text-[#718096]">
                                Information provided
                            </p>
                        </div>
                    </div>

                    <div>
                        <p className="text-xs font-bold text-[#718096] mb-1">
                            Matched Shelter
                        </p>
                        <p className="text-sm text-[#17212F] dark:text-white">
                            {r.matchedShelterId || 'No suitable shelter'}
                        </p>
                    </div>

                    <div>
                        <p className="text-xs font-bold text-[#718096] mb-1">
                            Matched Resource
                        </p>
                        <p className="text-sm text-[#17212F] dark:text-white">
                            {r.matchedResourceId || 'No suitable resource'}
                        </p>
                    </div>

                    <div className="border-t border-[#DCE4EC] dark:border-[#2B3A4D] pt-3">
                        <p className="text-xs font-bold text-[#718096] mb-1">
                            AI Explanation
                        </p>
                        <p className="text-xs text-[#526174] dark:text-[#CBD5E1] leading-relaxed">
                            {r.rationale || 'No explanation available.'}
                        </p>
                    </div>
                </div>
            ))}
        </div>
    ) : (
        <p className="text-sm text-[#718096]">
            No AI recommendations available.
        </p>
    )}
</div>



                    <div className="bg-white dark:bg-[#111C2E] p-5 rounded-2xl border border-[#DCE4EC] dark:border-[#2B3A4D] shadow-sm space-y-4">

                        <div className="flex justify-between items-center">
                            <div>
                                <h2 className="font-bold text-[#17212F] dark:text-white">
                                    Crisis Forecast
                                </h2>
                                <p className="text-xs text-[#718096] mt-1">
                                    Current emergency pressure and shelter capacity analysis
                                </p>
                            </div>

                            <span className={`text-xs font-bold px-3 py-1 rounded-full ${forecast?.deficitRisk === 'Elevated'
                                    ? 'bg-red-100 text-red-700'
                                    : 'bg-green-100 text-green-700'
                                }`}>
                                {forecast?.deficitRisk || 'Unknown'} Risk
                            </span>
                        </div>

                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">

                            <div className="bg-[#F1F5F9] dark:bg-[#1B293B] p-4 rounded-xl">
                                <p className="text-xs text-[#718096]">
                                    Unresolved Cases
                                </p>
                                <h3 className="text-3xl font-black text-[#D97706] mt-2">
                                    {forecast?.unresolvedCases ?? 0}
                                </h3>
                            </div>

                            <div className="bg-[#F1F5F9] dark:bg-[#1B293B] p-4 rounded-xl">
                                <p className="text-xs text-[#718096]">
                                    Critical Cases
                                </p>
                                <h3 className="text-3xl font-black text-red-600 mt-2">
                                    {forecast?.criticalCases ?? 0}
                                </h3>
                            </div>

                            <div className="bg-[#F1F5F9] dark:bg-[#1B293B] p-4 rounded-xl">
                                <p className="text-xs text-[#718096]">
                                    Affected People
                                </p>
                                <h3 className="text-3xl font-black text-[#0F766E] mt-2">
                                    {forecast?.affectedPeople ?? 0}
                                </h3>
                            </div>

                            <div className="bg-[#F1F5F9] dark:bg-[#1B293B] p-4 rounded-xl">
                                <p className="text-xs text-[#718096]">
                                    Available Shelter Spaces
                                </p>
                                <h3 className="text-3xl font-black text-[#15803D] mt-2">
                                    {forecast?.availableShelterSpaces ?? 0}
                                </h3>
                            </div>

                        </div>

                        <div className="border-t border-[#DCE4EC] dark:border-[#2B3A4D] pt-3">
                            <p className="text-xs text-[#718096]">
                                Last Forecast Generated
                            </p>
                            <p className="text-sm font-semibold text-[#17212F] dark:text-white mt-1">
                                {forecast?.forecastTimestamp
                                    ? new Date(forecast.forecastTimestamp).toLocaleString()
                                    : 'Not available'}
                            </p>
                        </div>

                    </div>



                    <div className="bg-white dark:bg-[#111C2E] p-5 rounded-2xl border border-[#DCE4EC] dark:border-[#2B3A4D] shadow-sm space-y-4">

                        <div>
                            <h2 className="font-bold text-[#17212F] dark:text-white">
                                AI Decision Audit Logs
                            </h2>
                            <p className="text-xs text-[#718096] mt-1">
                                History of human decisions and AI recommendations
                            </p>
                        </div>

                        <div className="overflow-x-auto">
                            {Array.isArray(auditLogs) && auditLogs.length > 0 ? (
                                <table className="min-w-[1000px] w-full text-left text-xs">
                                    <thead>
                                        <tr className="bg-[#F1F5F9] dark:bg-[#1B293B] text-[#526174] dark:text-[#CBD5E1] uppercase">
                                            <th className="p-3">Request ID</th>
                                            <th className="p-3">AI Recommendation</th>
                                            <th className="p-3">Human Decision</th>
                                            <th className="p-3">Officer</th>
                                            <th className="p-3">Input Completeness</th>
                                            <th className="p-3">Date</th>
                                            <th className="p-3">Notes</th>
                                        </tr>
                                    </thead>

                                    <tbody className="divide-y divide-[#E8EDF2] dark:divide-[#2B3A4D]">
                                        {auditLogs.map((log) => (
                                            <tr
                                                key={log.id}
                                                className="hover:bg-[#F7F9FC] dark:hover:bg-[#243449]/50"
                                            >
                                                <td className="p-3 font-mono font-bold text-[#0F766E] whitespace-nowrap">
                                                    {log.requestId}
                                                </td>

                                                <td className="p-3 text-[#526174] dark:text-[#CBD5E1] min-w-48">
                                                    {log.aiRecommendation}
                                                </td>

                                                <td className="p-3">
                                                    <span className={`px-2 py-1 rounded-full font-bold ${log.humanDecision?.toLowerCase() === 'approved'
                                                            ? 'bg-green-100 text-green-700'
                                                            : 'bg-red-100 text-red-700'
                                                        }`}>
                                                        {log.humanDecision}
                                                    </span>
                                                </td>

                                                <td className="p-3 text-[#526174] dark:text-[#CBD5E1] whitespace-nowrap">
                                                    {log.decidedBy}
                                                </td>

                                                <td className="p-3 font-bold text-[#0F766E]">
                                                    {Math.round((Number(log.aiConfidence) || 0) * 100)}%
                                                </td>

                                                <td className="p-3 text-[#526174] dark:text-[#CBD5E1] whitespace-nowrap">
                                                    {log.decisionTimestamp
                                                        ? new Date(log.decisionTimestamp).toLocaleString()
                                                        : 'N/A'}
                                                </td>

                                                <td className="p-3 text-[#526174] dark:text-[#CBD5E1] min-w-40">
                                                    {log.notes || 'No notes'}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            ) : (
                                <p className="text-sm text-[#718096] p-4">
                                    No audit records available.
                                </p>
                            )}
                        </div>

                        <div className="text-xs text-[#718096]">
                            Total Audit Records: {Array.isArray(auditLogs) ? auditLogs.length : 0}
                        </div>
                    </div>

                </>
            )}
        </div>
    );
};

const UserManagementPage = ({ currentRoute, setCurrentRoute }) => {
    const { user } = useAuth();

    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [selectedUser, setSelectedUser] = useState(null);

    const [editingUser, setEditingUser] = useState(null);
    const [editLoading, setEditLoading] = useState(false);
    const [deletingUser, setDeletingUser] = useState(null);
    const [deleteLoading, setDeleteLoading] = useState(false);

    const handleDeleteUser = async (userId) => {
        if (!window.confirm('Are you sure you want to delete this user?')) {
            return;
        }

        try {
            setDeleteLoading(true);
            setError('');

            const response = await fetch(
                `${API_BASE_URL}/profile/users/${userId}`,
                {
                    method: 'DELETE',
                    headers: {
                        Authorization: `Bearer ${user.token}`
                    }
                }
            );

            const data = await response.json().catch(() => ({}));

            if (!response.ok) {
                throw new Error(
                    data.message ||
                    data.title ||
                    'Failed to delete user.'
                );
            }

            setUsers(prev =>
                prev.filter(item => item.id !== userId)
            );

            setSelectedUser(null);

        } catch (err) {
            setError(err.message || 'Unable to delete user.');
        } finally {
            setDeleteLoading(false);
        }
    };

    const handleEditUser = (item) => {
        setEditingUser({
            id: item.id,
            name: item.name,
            email: item.email,
            phone: item.phone || '',
            role: item.role
        });
    };

    const handleUpdateUser = async () => {
        if (!editingUser) return;

        try {
            setEditLoading(true);
            setError('');

            const response = await fetch(
                `${API_BASE_URL}/profile/users/${editingUser.id}`,
                {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${user.token}`
                    },
                    body: JSON.stringify({
                        fullName: editingUser.name,
                        phone: editingUser.phone,
                        email: editingUser.email
                    })
                }
            );

            const data = await response.json().catch(() => ({}));

            if (!response.ok) {
                throw new Error(
                    data.message ||
                    data.title ||
                    'Failed to update user.'
                );
            }

            setUsers(prev =>
                prev.map(item =>
                    item.id === editingUser.id
                        ? {
                            ...item,
                            name: editingUser.name,
                            phone: editingUser.phone,
                            email: editingUser.email
                        }
                        : item
                )
            );

            setEditingUser(null);

        } catch (err) {
            setError(err.message || 'Unable to update user.');
        } finally {
            setEditLoading(false);
        }
    };
    useEffect(() => {
        const loadUsers = async () => {
            try {
                if (!user?.token) {
                    throw new Error('Please login again.');
                }

                const response = await fetch(
                    `${API_BASE_URL}/profile/users`,
                    {
                        headers: {
                            Authorization: `Bearer ${user.token}`
                        }
                    }
                );

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(
                        data.message ||
                        data.title ||
                        'Failed to load users.'
                    );
                }

                setUsers(data);
            } catch (err) {
                setError(err.message || 'Unable to load users.');
            } finally {
                setLoading(false);
            }
        };

        loadUsers();
    }, [user?.token]);

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[400px]">
                <p className="text-white text-lg">
                    Loading users...
                </p>
            </div>
        );
    }

    if (error) {
        return (
            <div className="max-w-4xl mx-auto p-6">
                <div className="bg-red-500/10 border border-red-500/30 text-red-400 rounded-xl p-4">
                    {error}
                </div>
            </div>
        );
    }

    return (
        <div className="flex min-h-screen bg-[#0B1220]">

            {/* LEFT SIDEBAR */}
            <DashboardSidebar
                currentRoute={currentRoute}
                navigateTo={setCurrentRoute}
            />

            {/* MAIN CONTENT */}
            <main className="flex-1 p-6">
                <div className="space-y-6">

                    {/* Header */}
                    <div className="bg-[#111C2E] border border-[#2B3A4D] rounded-2xl p-6">
                        <h1 className="text-3xl font-bold text-white">
                            User Management
                        </h1>

                        <p className="text-[#9DB0CC] mt-2">
                            View registered users and manage citizen accounts.
                        </p>
                    </div>

                    {/* Users Table */}
                    <div className="bg-[#111C2E] border border-[#2B3A4D] rounded-2xl overflow-hidden">

                        <div className="p-5 border-b border-[#2B3A4D]">
                            <h2 className="text-xl font-semibold text-white">
                                Registered Users ({users.length})
                            </h2>
                        </div>

                        <div className="overflow-x-auto">
                            <table className="w-full">

                                <thead className="bg-[#0B1220]">
                                    <tr>
                                        <th className="px-5 py-4 text-left text-sm text-[#9DB0CC]">
                                            ID
                                        </th>

                                        <th className="px-5 py-4 text-left text-sm text-[#9DB0CC]">
                                            Name
                                        </th>

                                        <th className="px-5 py-4 text-left text-sm text-[#9DB0CC]">
                                            Email
                                        </th>

                                        <th className="px-5 py-4 text-left text-sm text-[#9DB0CC] min-w-[170px]">
                                            Phone
                                        </th>

                                        <th className="px-5 py-4 text-left text-sm text-[#9DB0CC]">
                                            Role
                                        </th>

                                        <th className="px-5 py-4 text-left text-sm text-[#9DB0CC]">
                                            Actions
                                        </th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {users.map((item) => (
                                        <tr
                                            key={item.id}
                                            className="border-t border-[#2B3A4D] hover:bg-[#162238]"
                                        >

                                            <td className="px-5 py-4 text-white">
                                                {item.id}
                                            </td>

                                            <td className="px-5 py-4 text-white font-medium">
                                                {item.name}
                                            </td>

                                            <td className="px-5 py-4 text-[#C5D2E5]">
                                                {item.email}
                                            </td>

                                            <td className="px-5 py-4 text-[#C5D2E5] whitespace-nowrap min-w-[170px]">
                                                {item.phone || '-'}
                                            </td>

                                            <td className="px-5 py-4">
                                                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-[#0F766E] text-white">
                                                    {item.role}
                                                </span>
                                            </td>

                                            <td className="px-5 py-4">
                                                <div className="flex gap-2">

                                                    {/* VIEW */}
                                                    <button
                                                        type="button"
                                                        onClick={() => setSelectedUser(item)}
                                                        className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700"
                                                    >
                                                        View
                                                    </button>

                                                    {/* EDIT */}
                                                    <button
                                                        type="button"
                                                        onClick={() => handleEditUser(item)}
                                                        className="px-4 py-2 rounded-lg bg-amber-500 text-white text-sm font-semibold hover:bg-amber-600"
                                                    >
                                                        Edit
                                                    </button>

                                                    {/* DELETE */}
                                                    <button
                                                        type="button"
                                                        onClick={() => handleDeleteUser(item.id)}
                                                        className="px-4 py-2 rounded-lg bg-red-600 text-white text-sm font-semibold hover:bg-red-700"
                                                    >
                                                        Delete
                                                    </button>

                                                </div>
                                            </td>

                                        </tr>
                                    ))}
                                </tbody>

                            </table>
                        </div>
                    </div>

                    {/* SELECTED USER MODAL */}
                    {selectedUser && (
                        <div
                            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
                            onClick={() => setSelectedUser(null)}
                        >

                            <div
                                className="w-full max-w-lg bg-[#111C2E] border border-[#2B3A4D] rounded-2xl p-6"
                                onClick={(e) => e.stopPropagation()}
                            >

                                {/* Modal Header */}
                                <div className="flex items-center justify-between mb-6">

                                    <h2 className="text-2xl font-bold text-white">
                                        User Details
                                    </h2>

                                    <button
                                        type="button"
                                        onClick={() => setSelectedUser(null)}
                                        className="text-[#9DB0CC] hover:text-white text-2xl"
                                    >
                                        ×
                                    </button>

                                </div>

                                {/* User Details */}
                                <div className="space-y-4">

                                    <div>
                                        <p className="text-sm text-[#9DB0CC]">
                                            ID
                                        </p>

                                        <p className="text-white font-medium mt-1">
                                            {selectedUser.id}
                                        </p>
                                    </div>

                                    <div>
                                        <p className="text-sm text-[#9DB0CC]">
                                            Name
                                        </p>

                                        <p className="text-white font-medium mt-1">
                                            {selectedUser.name}
                                        </p>
                                    </div>

                                    <div>
                                        <p className="text-sm text-[#9DB0CC]">
                                            Email
                                        </p>

                                        <p className="text-white font-medium mt-1">
                                            {selectedUser.email}
                                        </p>
                                    </div>

                                    <div>
                                        <p className="text-sm text-[#9DB0CC]">
                                            Phone
                                        </p>

                                        <p className="text-white font-medium mt-1">
                                            {selectedUser.phone || '-'}
                                        </p>
                                    </div>

                                    <div>
                                        <p className="text-sm text-[#9DB0CC]">
                                            Role
                                        </p>

                                        <span className="inline-block mt-1 px-3 py-1 rounded-full text-xs font-semibold bg-[#0F766E] text-white">
                                            {selectedUser.role}
                                        </span>
                                    </div>

                                </div>

                                {/* Close Button */}
                                <div className="mt-6 flex justify-end">

                                    <button
                                        type="button"
                                        onClick={() => setSelectedUser(null)}
                                        className="px-5 py-2 rounded-lg bg-[#2B3A4D] text-white font-semibold hover:bg-[#364A63]"
                                    >
                                        Close
                                    </button>

                                </div>

                            </div>
                        </div>
                    )}
 
                    {/* EDIT USER MODAL */}
                    {editingUser && (
                        <div
                            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
                            onClick={() => setEditingUser(null)}
                        >
                            <div
                                className="w-full max-w-lg bg-[#111C2E] border border-[#2B3A4D] rounded-2xl p-6"
                                onClick={(e) => e.stopPropagation()}
                            >

                                {/* Modal Header */}
                                <div className="flex items-center justify-between mb-6">

                                    <h2 className="text-2xl font-bold text-white">
                                        Edit User
                                    </h2>

                                    <button
                                        type="button"
                                        onClick={() => setEditingUser(null)}
                                        className="text-[#9DB0CC] hover:text-white text-2xl"
                                    >
                                        ×
                                    </button>

                                </div>

                                {/* Form */}
                                <div className="space-y-4">

                                    {/* User ID */}
                                    <div>
                                        <label className="block text-sm text-[#9DB0CC] mb-2">
                                            User ID
                                        </label>

                                        <input
                                            type="text"
                                            value={editingUser.id}
                                            disabled
                                            className="w-full px-4 py-3 rounded-lg bg-[#0B1220] border border-[#2B3A4D] text-[#718096] cursor-not-allowed"
                                        />
                                    </div>

                                    {/* Full Name */}
                                    <div>
                                        <label className="block text-sm text-[#9DB0CC] mb-2">
                                            Full Name
                                        </label>

                                        <input
                                            type="text"
                                            value={editingUser.name}
                                            onChange={(e) =>
                                                setEditingUser(prev => ({
                                                    ...prev,
                                                    name: e.target.value
                                                }))
                                            }
                                            className="w-full px-4 py-3 rounded-lg bg-[#0B1220] border border-[#2B3A4D] text-white outline-none focus:border-blue-500"
                                        />
                                    </div>

                                    {/* Email */}
                                    <div>
                                        <label className="block text-sm text-[#9DB0CC] mb-2">
                                            Email
                                        </label>

                                        <input
                                            type="email"
                                            value={editingUser.email}
                                            onChange={(e) =>
                                                setEditingUser(prev => ({
                                                    ...prev,
                                                    email: e.target.value
                                                }))
                                            }
                                            className="w-full px-4 py-3 rounded-lg bg-[#0B1220] border border-[#2B3A4D] text-white outline-none focus:border-blue-500"
                                        />
                                    </div>

                                    {/* Phone */}
                                    <div>
                                        <label className="block text-sm text-[#9DB0CC] mb-2">
                                            Phone
                                        </label>

                                        <input
                                            type="text"
                                            value={editingUser.phone || ''}
                                            onChange={(e) =>
                                                setEditingUser(prev => ({
                                                    ...prev,
                                                    phone: e.target.value
                                                }))
                                            }
                                            className="w-full px-4 py-3 rounded-lg bg-[#0B1220] border border-[#2B3A4D] text-white outline-none focus:border-blue-500"
                                        />
                                    </div>

                                    {/* Role */}
                                    <div>
                                        <label className="block text-sm text-[#9DB0CC] mb-2">
                                            Role
                                        </label>

                                        <input
                                            type="text"
                                            value={editingUser.role}
                                            disabled
                                            className="w-full px-4 py-3 rounded-lg bg-[#0B1220] border border-[#2B3A4D] text-[#718096] cursor-not-allowed"
                                        />
                                    </div>

                                </div>

                                {/* Buttons */}
                                <div className="mt-6 flex justify-end gap-3">

                                    <button
                                        type="button"
                                        onClick={() => setEditingUser(null)}
                                        disabled={editLoading}
                                        className="px-5 py-2 rounded-lg bg-[#2B3A4D] text-white font-semibold hover:bg-[#364A63] disabled:opacity-50"
                                    >
                                        Cancel
                                    </button>

                                    <button
                                        type="button"
                                        onClick={handleUpdateUser}
                                        disabled={editLoading}
                                        className="px-5 py-2 rounded-lg bg-amber-500 text-white font-semibold hover:bg-amber-600 disabled:opacity-50"
                                    >
                                        {editLoading ? 'Saving...' : 'Save Changes'}
                                    </button>

                                </div>

                            </div>
                        </div>
                    )}
                </div>
            </main>
        </div>
    );
};


    const ProfilePage = () => {
        const { user, updateUserProfile } = useAuth();

        const [selectedFile, setSelectedFile] = useState(null);
        const [previewUrl, setPreviewUrl] = useState('');
        const [loading, setLoading] = useState(false);
        const [message, setMessage] = useState('');
        const [error, setError] = useState('');

        const [fullName, setFullName] = useState('');
        const [phone, setPhone] = useState('');
        const [email, setEmail] = useState('');
        const [editName, setEditName] = useState('');
        const [editPhone, setEditPhone] = useState('');
        const [editEmail, setEditEmail] = useState('');

        const [editingProfile, setEditingProfile] = useState(false);
        const [profileSaving, setProfileSaving] = useState(false);
        const [profileMessage, setProfileMessage] = useState('');
        const [profileError, setProfileError] = useState('');
        
        useEffect(() => {
            return () => {
                if (previewUrl) {
                    URL.revokeObjectURL(previewUrl);
                }
            };
        }, [previewUrl]);
        useEffect(() => {
            const loadProfile = async () => {
                try {
                    if (!user?.token) return;

                    const response = await fetch(
                        `${API_BASE_URL}/profile`,
                        {
                            headers: {
                                Authorization: `Bearer ${user.token}`
                            }
                        }
                    );

                    const data = await response.json();

                    if (!response.ok) {
                        throw new Error(data.message || 'Failed to load profile.');
                    }

                    setFullName(data.name ?? data.Name ?? '');
                    setPhone(data.phone ?? data.Phone ?? '');
                    setEmail(data.email ?? data.Email ?? '');

                    setEditName(data.name ?? data.Name ?? '');
                    setEditPhone(data.phone ?? data.Phone ?? '');
                    setEditEmail(data.email ?? data.Email ?? '');

                    updateUserProfile({
                        profilePic: getProfilePictureUrl(
                            data.profilePic ?? data.ProfilePic ?? null
                        )
                    });

                } catch (error) {
                    console.error('Profile loading error:', error);
                }
            };

            loadProfile();
        }, [user?.token]);

        const currentPicture =
            previewUrl || getProfilePictureUrl(user?.profilePic);

        const handleFileSelect = (e) => {
            const file = e.target.files?.[0];
            e.target.value = '';

            if (!file) return;

            const allowedTypes = [
                'image/jpeg',
                'image/png',
                'image/webp'
            ];

            if (!allowedTypes.includes(file.type)) {
                setError('Please select a JPG, PNG or WEBP image.');
                return;
            }

            if (file.size > 3 * 1024 * 1024) {
                setError('Image size must be below 3 MB.');
                return;
            }

            setSelectedFile(file);
            setPreviewUrl(URL.createObjectURL(file));
            setMessage('');
            setError('');
        };

        const handleUpload = async () => {
            if (!selectedFile) {
                setError('Please select an image first.');
                return;
            }

            try {
                setLoading(true);
                setError('');
                setMessage('');

                if (!user?.token) {
                    throw new Error('Please login again.');
                }

                const formData = new FormData();
                formData.append('file', selectedFile);

                const response = await fetch(
                    `${API_BASE_URL}/profile/picture`,
                    {
                        method: 'POST',
                        headers: {
                            Authorization: `Bearer ${user.token}`
                        },
                        body: formData
                    }
                );

                const data = await response.json().catch(() => ({}));

                if (!response.ok) {
                    throw new Error(
                        data.message || data.title || 'Upload failed.'
                    );
                }

                const savedPicture =
                    data.profilePic ?? data.ProfilePic;

                if (!savedPicture) {
                    throw new Error('Server did not return the image path.');
                }

                updateUserProfile({
                    profilePic: getProfilePictureUrl(savedPicture)
                });

                setSelectedFile(null);
                setPreviewUrl('');
                setMessage('Profile picture updated successfully!');

            } catch (err) {
                setError(err.message || 'Unable to upload image.');
            } finally {
                setLoading(false);
            }
        };

        const handleRemove = async () => {
            try {
                setLoading(true);
                setError('');
                setMessage('');

                if (!user?.token) {
                    throw new Error('Please login again.');
                }

                const response = await fetch(
                    `${API_BASE_URL}/profile/picture`,
                    {
                        method: 'DELETE',
                        headers: {
                            Authorization: `Bearer ${user.token}`
                        }
                    }
                );

                const data = await response.json().catch(() => ({}));

                if (!response.ok) {
                    throw new Error(
                        data.message || data.title || 'Remove failed.'
                    );
                }

                updateUserProfile({ profilePic: null });

                setSelectedFile(null);
                setPreviewUrl('');
                setMessage('Profile picture removed successfully!');

            } catch (err) {
                setError(err.message || 'Unable to remove image.');
            } finally {
            setLoading(false);
            }
        };

        const handleUpdateProfile = async () => {
            try {
                setLoading(true);
                setError('');
                setMessage('');

                if (!user?.token) {
                    throw new Error('Please login again.');
                }

                if (!fullName.trim()) {
                    throw new Error('Full name is required.');
                }

                if (!phone.trim()) {
                    throw new Error('Phone number is required.');
                }

                const response = await fetch(
                    `${API_BASE_URL}/profile`,
                    {
                        method: 'PUT',
                        headers: {
                            'Content-Type': 'application/json',
                            Authorization: `Bearer ${user.token}`
                        },
                        body: JSON.stringify({
                            fullName: fullName.trim(),
                            phone: phone.trim(),
                            email: email.trim()
                        })
                    }
                );

                const data = await response.json().catch(() => ({}));

                if (!response.ok) {
                    throw new Error(
                        data.message || data.title || 'Profile update failed.'
                    );
                }

                updateUserProfile({
                    name: data.name,
                    phone: data.phone,
                    email: data.email
                });

                setMessage('Profile updated successfully!');

            } catch (err) {
                setError(err.message || 'Unable to update profile.');
            } finally {
                setLoading(false);
            }
        };

        const handleSaveProfile = async () => {
            try {
                setProfileSaving(true);
                setProfileMessage('');
                setProfileError('');

                if (!user?.token) {
                    throw new Error('Please login again.');
                }

                const response = await fetch(
                    `${API_BASE_URL}/profile`,
                    {
                        method: 'PUT',
                        headers: {
                            'Content-Type': 'application/json',
                            Authorization: `Bearer ${user.token}`
                        },
                        body: JSON.stringify({
                            fullName: fullName,
                            phone: phone,
                            email: email
                        })
                    }
                );

                const data = await response.json().catch(() => ({}));

                if (!response.ok) {
                    throw new Error(
                        data.message ||
                        data.title ||
                        'Failed to update profile.'
                    );
                }

                updateUserProfile({
                    name: data.name,
                    phone: data.phone,
                    email: data.email
                });

                setEditingProfile(false);
                setProfileMessage('Profile updated successfully!');

            } catch (err) {
                setProfileError(
                    err.message || 'Unable to update profile.'
                );
            } finally {
                setProfileSaving(false);
            }
        };

        return (
            <div className="max-w-3xl mx-auto space-y-6">

                <div className="bg-white dark:bg-[#111C2E] p-6 rounded-2xl border border-[#DCE4EC] dark:border-[#2B3A4D] shadow-sm">

                    <h1 className="text-2xl font-black text-[#17212F] dark:text-white">
                        My Profile
                    </h1>

                    <p className="text-sm text-[#718096] mt-2">
                        Manage your account and profile picture.
                    </p>

                    <div className="flex flex-col sm:flex-row items-center gap-6 mt-8">

                        <div className="w-32 h-32 rounded-full bg-[#0F766E] border-4 border-[#2DD4BF] overflow-hidden flex items-center justify-center text-white text-4xl font-bold shrink-0">

                            {currentPicture ? (
                                <img
                                    src={currentPicture}
                                    alt="Profile"
                                    className="w-full h-full object-cover"
                                />
                            ) : (
                                user?.name?.charAt(0)?.toUpperCase() || 'U'
                            )}

                        </div>

                        <div className="space-y-2 text-center sm:text-left">

                            <h2 className="text-xl font-bold text-[#17212F] dark:text-white">
                                {user?.name || 'User'}
                            </h2>

                            <p className="text-sm text-[#718096]">
                                {user?.email}
                            </p>

                            <span className="inline-block px-3 py-1 rounded-full bg-teal-50 dark:bg-teal-900/30 text-teal-700 dark:text-teal-300 text-xs font-bold">
                                {user?.role}
                            </span>

                        </div>
                    </div>
                </div>

                <div className="bg-white dark:bg-[#111C2E] p-6 rounded-2xl border border-[#DCE4EC] dark:border-[#2B3A4D] shadow-sm space-y-5">

                    <h2 className="text-lg font-bold text-[#17212F] dark:text-white">
                        Profile Picture Settings
                    </h2>

                    <p className="text-sm text-[#718096]">
                        Select a new picture. Supported formats: JPG, PNG and WEBP. Maximum size: 3 MB.
                    </p>

                    <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={handleFileSelect}
                        disabled={loading}
                        className="block w-full text-sm text-[#526174] dark:text-[#CBD5E1] file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-teal-50 file:text-teal-700 file:font-semibold hover:file:bg-teal-100"
                    />

                    {selectedFile && (
                        <p className="text-xs text-[#718096]">
                            Selected: {selectedFile.name}
                        </p>
                    )}

                    {error && (
                        <p className="text-sm text-red-600">
                            {error}
                        </p>
                    )}

                    {message && (
                        <p className="text-sm text-green-600">
                            {message}
                        </p>
                    )}

                    <div className="flex flex-wrap gap-3">

                        <button
                            type="button"
                            onClick={handleUpload}
                            disabled={!selectedFile || loading}
                            className="px-5 py-2.5 rounded-lg bg-[#0F766E] text-white font-semibold text-sm hover:bg-[#115E59] disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {loading ? 'Processing...' : 'Upload Picture'}
                        </button>

                        <button
                            type="button"
                            onClick={handleRemove}
                            disabled={!user?.profilePic || loading}
                            className="px-5 py-2.5 rounded-lg bg-red-600 text-white font-semibold text-sm hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            Remove Picture
                        </button>

                    </div>
                </div>
                <div className="bg-white dark:bg-[#111C2E] p-6 rounded-2xl border border-[#DCE4EC] dark:border-[#2B3A4D] shadow-sm space-y-5">
        <h2 className="text-lg font-bold text-[#17212F] dark:text-white">
            Personal Information
        </h2>

        <div>
            <label className="block text-sm font-semibold text-[#52617C] dark:text-[#CBD5E1] mb-2">
                Full Name
            </label>

            <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                disabled={loading}
                className="w-full px-4 py-3 rounded-lg border border-[#DCE4EC] dark:border-[#2B3A4D] bg-white dark:bg-[#0B1320] text-[#17212F] dark:text-white outline-none focus:ring-2 focus:ring-teal-500"
                placeholder="Enter your full name"
            />
        </div>

        <div>
            <label className="block text-sm font-semibold text-[#52617C] dark:text-[#CBD5E1] mb-2">
                Phone Number
            </label>

            <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                disabled={loading}
                className="w-full px-4 py-3 rounded-lg border border-[#DCE4EC] dark:border-[#2B3A4D] bg-white dark:bg-[#0B1320] text-[#17212F] dark:text-white outline-none focus:ring-2 focus:ring-teal-500"
                placeholder="Enter your phone number"
            />
        </div>

        <div>
            <label className="block text-sm font-semibold text-[#52617C] dark:text-[#CBD5E1] mb-2">
                Email
            </label>

            <input
                type="email"
                value={email}
                disabled={loading}
                readOnly
                className="w-full px-4 py-3 rounded-lg border border-[#DCE4EC] dark:border-[#2B3A4D] bg-white dark:bg-[#0B1320] text-[#17212F] dark:text-white outline-none focus:ring-2 focus:ring-teal-500"
                placeholder="Enter your email"
            />
            
        </div>

        <div>
            <label className="block text-sm font-semibold text-[#52617C] dark:text-[#CBD5E1] mb-2">
                Role
            </label>

            <input
                type="text"
                value={user?.role || ''}
                disabled
                className="w-full px-4 py-3 rounded-lg border border-[#DCE4EC] dark:border-[#2B3A4D] bg-gray-100 dark:bg-[#172235] text-[#718096] dark:text-[#94A3B8] cursor-not-allowed"
            />
        </div>

        <button
            type="button"
            onClick={handleUpdateProfile}
            disabled={loading}
            className="px-5 py-3 rounded-lg bg-[#0F766E] text-white font-semibold hover:bg-[#115E59] disabled:opacity-50 disabled:cursor-not-allowed"
        >
            {loading ? 'Saving...' : 'Save Changes'}
        </button>
    </div>
        </div>
    );
};



const AboutPage = () => (
    <div className="min-h-screen bg-[#07111F] text-white">

        {/* Hero Section */}
        <section className="py-20 px-6">
            <div className="max-w-6xl mx-auto text-center">

                <span className="inline-block px-4 py-2 rounded-full
          bg-[#0F766E]/20 border border-[#0F766E]/40
          text-[#2DD4BF] text-sm font-semibold mb-5">
                    ABOUT AIDBRIDGE
                </span>

                <h1 className="text-4xl md:text-5xl font-extrabold mb-6">
                    Connecting Help with{" "}
                    <span className="text-[#2DD4BF]">
                        Those Who Need It
                    </span>
                </h1>

                <p className="max-w-3xl mx-auto text-[#94A3B8]
          text-base md:text-lg leading-relaxed">
                    AidBridge is an integrated Emergency Humanitarian Assistance
                    Coordination Platform designed to help communities, volunteers,
                    shelters and relief organizations coordinate faster during
                    disasters and emergencies.
                </p>

            </div>
        </section>


        {/* Mission & Vision */}
        <section className="px-6 pb-16">
            <div className="max-w-6xl mx-auto grid md:grid-cols-2 gap-6">

                <div className="bg-[#0D1B2A] border border-[#243246]
          rounded-2xl p-7 hover:border-[#0F766E] transition">

                    <div className="w-12 h-12 rounded-xl bg-[#0F766E]/20
            flex items-center justify-center text-2xl mb-5">
                        🎯
                    </div>

                    <h2 className="text-2xl font-bold mb-3">
                        Our Mission
                    </h2>

                    <p className="text-[#94A3B8] leading-relaxed">
                        To make emergency assistance faster, smarter and more coordinated
                        by connecting people, resources and support services through one
                        centralized platform.
                    </p>

                </div>


                <div className="bg-[#0D1B2A] border border-[#243246]
          rounded-2xl p-7 hover:border-[#0F766E] transition">

                    <div className="w-12 h-12 rounded-xl bg-[#0F766E]/20
            flex items-center justify-center text-2xl mb-5">
                        🌍
                    </div>

                    <h2 className="text-2xl font-bold mb-3">
                        Our Vision
                    </h2>

                    <p className="text-[#94A3B8] leading-relaxed">
                        To build a connected emergency response ecosystem where every
                        person can access the right assistance, resources and support
                        when it matters most.
                    </p>

                </div>

            </div>
        </section>


        {/* What We Do */}
        <section className="px-6 pb-16">
            <div className="max-w-6xl mx-auto">

                <div className="text-center mb-10">

                    <span className="text-[#2DD4BF] text-sm font-semibold">
                        WHAT WE DO
                    </span>

                    <h2 className="text-3xl font-extrabold mt-2">
                        Built for Emergency Response
                    </h2>

                    <p className="text-[#94A3B8] mt-3 max-w-2xl mx-auto">
                        AidBridge brings essential emergency coordination activities
                        together in one platform.
                    </p>

                </div>


                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">

                    <div className="bg-[#0D1B2A] border border-[#243246]
            rounded-2xl p-6 hover:-translate-y-1
            hover:border-[#0F766E] transition">

                        <div className="text-3xl mb-4">🚨</div>

                        <h3 className="font-bold text-lg mb-2">
                            Emergency Requests
                        </h3>

                        <p className="text-[#94A3B8] text-sm leading-relaxed">
                            Manage and prioritize assistance requests based on
                            emergency needs and urgency.
                        </p>

                    </div>


                    <div className="bg-[#0D1B2A] border border-[#243246]
            rounded-2xl p-6 hover:-translate-y-1
            hover:border-[#0F766E] transition">

                        <div className="text-3xl mb-4">🗺️</div>

                        <h3 className="font-bold text-lg mb-2">
                            Relief Coordination
                        </h3>

                        <p className="text-[#94A3B8] text-sm leading-relaxed">
                            Coordinate shelters, resources and emergency operations
                            from a centralized system.
                        </p>

                    </div>


                    <div className="bg-[#0D1B2A] border border-[#243246]
            rounded-2xl p-6 hover:-translate-y-1
            hover:border-[#0F766E] transition">

                        <div className="text-3xl mb-4">🤝</div>

                        <h3 className="font-bold text-lg mb-2">
                            Volunteer Support
                        </h3>

                        <p className="text-[#94A3B8] text-sm leading-relaxed">
                            Connect volunteers with tasks and support activities
                            during emergency response operations.
                        </p>

                    </div>


                    <div className="bg-[#0D1B2A] border border-[#243246]
            rounded-2xl p-6 hover:-translate-y-1
            hover:border-[#0F766E] transition">

                        <div className="text-3xl mb-4">🤖</div>

                        <h3 className="font-bold text-lg mb-2">
                            AI Decision Support
                        </h3>

                        <p className="text-[#94A3B8] text-sm leading-relaxed">
                            Use intelligent recommendations to support faster
                            emergency response and decision-making.
                        </p>

                    </div>

                </div>

            </div>
        </section>


        {/* Impact */}
        <section className="px-6 pb-20">

            <div className="max-w-6xl mx-auto">

                <div className="rounded-2xl border border-[#243246]
          bg-[#0D1B2A] p-8">

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">

                        <div>
                            <div className="text-3xl font-extrabold text-[#2DD4BF]">
                                24/7
                            </div>
                            <p className="text-[#94A3B8] text-sm mt-2">
                                Emergency Support
                            </p>
                        </div>

                        <div>
                            <div className="text-3xl font-extrabold text-[#2DD4BF]">
                                4+
                            </div>
                            <p className="text-[#94A3B8] text-sm mt-2">
                                Response Areas
                            </p>
                        </div>

                        <div>
                            <div className="text-3xl font-extrabold text-[#2DD4BF]">
                                1
                            </div>
                            <p className="text-[#94A3B8] text-sm mt-2">
                                Unified Platform
                            </p>
                        </div>

                        <div>
                            <div className="text-3xl font-extrabold text-[#2DD4BF]">
                                ∞
                            </div>
                            <p className="text-[#94A3B8] text-sm mt-2">
                                Possibilities to Help
                            </p>
                        </div>

                    </div>

                </div>

            </div>

        </section>


        {/* Closing Message */}
        <section className="px-6 pb-20">

            <div className="max-w-4xl mx-auto text-center">

                <h2 className="text-3xl font-extrabold mb-4">
                    Together, We Respond Faster.
                </h2>

                <p className="text-[#94A3B8] leading-relaxed">
                    AidBridge brings people, resources and emergency support together
                    to create a more connected and effective humanitarian response.
                </p>

            </div>

        </section>

    </div>
);


    // ==========================================
    // GIS MAP HELPER - AUTOMATIC MAP ZOOM
    // ==========================================

    const GISMapAutoFit = ({ points }) => {
        const map = useMap();

        const pointKey = points
            .map(point => `${point[0]},${point[1]}`)
            .join('|');

        useEffect(() => {
            if (points.length === 0) return;

            if (points.length === 1) {
                map.setView(points[0], 13);
            } else {
                map.fitBounds(L.latLngBounds(points), {
                    padding: [40, 40],
                    maxZoom: 13
                });
            }
        }, [map, pointKey]);

        return null;
    };


    // ==========================================
    // GIS RELIEF MAP PAGE
    // ==========================================

    const GISReliefMapPage = () => {

        const [requests, setRequests] = useState([]);
        const [shelters, setShelters] = useState([]);
        const [resources, setResources] = useState([]);

        const [loading, setLoading] = useState(true);
        const [refreshing, setRefreshing] = useState(false);
        const [error, setError] = useState('');

        const [activeLayer, setActiveLayer] = useState('All');
        const [searchTerm, setSearchTerm] = useState('');

    // --------------------------------------
    // LOAD REAL DATA FROM DATABASE
    // --------------------------------------

    const loadMapData = async (showRefresh = false) => {

        try {
            if (showRefresh) {
                setRefreshing(true);
            } else {
                setLoading(true);
            }

            setError('');

            const savedUser = localStorage.getItem('aidbridge_user');
            const userData = savedUser
                ? JSON.parse(savedUser)
                : null;

            const token = userData?.token;

            if (!token) {
                throw new Error('Please login again.');
            }

            const headers = {
                Authorization: `Bearer ${token}`
            };

            const [requestResponse, shelterResponse, resourceResponse] =
                await Promise.all([
                    fetch(`${API_BASE_URL}/requests`, { headers }),
                    fetch(`${API_BASE_URL}/shelters`, { headers }),
                    fetch(`${API_BASE_URL}/resources`, { headers })
                ]);

            if (!requestResponse.ok) {
                throw new Error(
                    `Failed to load requests. HTTP ${requestResponse.status}`
                );
            }

            if (!shelterResponse.ok) {
                throw new Error(
                    `Failed to load shelters. HTTP ${shelterResponse.status}`
                );
            }

            if (!resourceResponse.ok) {
                throw new Error(
                    `Failed to load resources. HTTP ${resourceResponse.status}`
                );
            }

            const [requestData, shelterData, resourceData] =
                await Promise.all([
                    requestResponse.json(),
                    shelterResponse.json(),
                    resourceResponse.json()
                ]);

            setRequests(Array.isArray(requestData) ? requestData : []);
            setShelters(Array.isArray(shelterData) ? shelterData : []);
            setResources(Array.isArray(resourceData) ? resourceData : []);

        } catch (err) {
            console.error('GIS Map loading error:', err);
            setError(err.message || 'Unable to load GIS data.');
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };


    useEffect(() => {
        loadMapData();
    }, []);


    // --------------------------------------
    // VALIDATE LOCATION COORDINATES
    // --------------------------------------

    const hasValidLocation = (item) => {

        const rawLat = item.lat ?? item.Lat;
        const rawLng = item.lng ?? item.Lng;

        if (
            rawLat === null ||
            rawLat === undefined ||
            rawLng === null ||
            rawLng === undefined ||
            rawLat === '' ||
            rawLng === ''
        ) {
            return false;
        }

        const lat = Number(rawLat);
        const lng = Number(rawLng);

        return (
            Number.isFinite(lat) &&
            Number.isFinite(lng) &&
            lat >= -90 &&
            lat <= 90 &&
            lng >= -180 &&
            lng <= 180 &&
            !(lat === 0 && lng === 0)
        );
    };


    const getLatLng = (item) => [
        Number(item.lat ?? item.Lat),
        Number(item.lng ?? item.Lng)
    ];


    // --------------------------------------
    // SEARCH AND FILTER DATA
    // --------------------------------------

    const locatedRequests = requests.filter(hasValidLocation);
    const locatedShelters = shelters.filter(hasValidLocation);

    const search = searchTerm.trim().toLowerCase();

    const filteredRequests = locatedRequests.filter(request => {
        const searchableText = [
            request.id ?? request.Id,
            request.fullName ?? request.FullName,
            request.category ?? request.Category,
            request.address ?? request.Address,
            request.status ?? request.Status,
            request.urgency ?? request.Urgency
        ].join(' ').toLowerCase();

        return searchableText.includes(search);
    });

    const filteredShelters = locatedShelters.filter(shelter => {
        const searchableText = [
            shelter.id ?? shelter.Id,
            shelter.name ?? shelter.Name,
            shelter.address ?? shelter.Address,
            shelter.status ?? shelter.Status
        ].join(' ').toLowerCase();

        return searchableText.includes(search);
    });

    const showRequests = activeLayer !== 'Shelters';
    const showShelters = activeLayer !== 'Requests';

    const mapCoordinates = [
        ...(showRequests
            ? filteredRequests.map(getLatLng)
            : []),
        ...(showShelters
            ? filteredShelters.map(getLatLng)
            : [])
    ];


    // --------------------------------------
    // REQUEST MARKER ICON
    // --------------------------------------

    const getRequestIcon = (urgency) => {

        let color = '#2563EB';

        if (urgency === 'Critical') color = '#DC2626';
        else if (urgency === 'High') color = '#EA580C';
        else if (urgency === 'Medium') color = '#D97706';
        else if (urgency === 'Low') color = '#16A34A';

        return L.divIcon({
            className: 'aidbridge-gis-marker',
            html: `
                <div style="
                    width:34px;
                    height:34px;
                    background:${color};
                    border:3px solid white;
                    border-radius:50%;
                    display:flex;
                    align-items:center;
                    justify-content:center;
                    color:white;
                    font-weight:800;
                    font-size:13px;
                    box-shadow:0 3px 8px rgba(0,0,0,0.35);
                ">R</div>
            `,
            iconSize: [34, 34],
            iconAnchor: [17, 17],
            popupAnchor: [0, -18]
        });
    };


    // --------------------------------------
    // SHELTER MARKER ICON
    // --------------------------------------

    const shelterIcon = L.divIcon({
        className: 'aidbridge-gis-marker',
        html: `
            <div style="
                width:36px;
                height:36px;
                background:#0F766E;
                border:3px solid white;
                border-radius:50%;
                display:flex;
                align-items:center;
                justify-content:center;
                color:white;
                font-weight:800;
                font-size:13px;
                box-shadow:0 3px 8px rgba(0,0,0,0.35);
            ">S</div>
        `,
        iconSize: [36, 36],
        iconAnchor: [18, 18],
        popupAnchor: [0, -19]
    });


    const totalAvailableStock = resources.reduce(
        (total, resource) =>
            total + Math.max(
                0,
                Number(resource.availableQuantity ??
                    resource.AvailableQuantity ?? 0)
            ),
        0
    );


    // --------------------------------------
    // LOADING SCREEN
    // --------------------------------------

    if (loading) {
        return (
            <div className="p-8 text-center bg-white dark:bg-[#111C2E] rounded-xl">
                <p className="font-semibold text-slate-600 dark:text-slate-300">
                    Loading GIS map data...
                </p>
            </div>
        );
    }


    // --------------------------------------
    // MAIN GIS DASHBOARD
    // --------------------------------------

    return (
        <div className="space-y-6 min-w-0">

            {/* PAGE HEADER */}

            <div className="bg-white dark:bg-[#111C2E] p-6 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm">

                <div className="flex flex-wrap justify-between items-center gap-4">

                    <div>
                        <h1 className="text-2xl font-black text-slate-900 dark:text-white">
                            GIS Interactive Relief Map
                        </h1>

                        <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">
                            Geographic monitoring of assistance requests,
                            emergency shelters and available resources.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={() => loadMapData(true)}
                        disabled={refreshing}
                        className="px-5 py-3 rounded-lg bg-teal-700 hover:bg-teal-800 text-white font-semibold disabled:opacity-50"
                    >
                        {refreshing ? 'Refreshing...' : 'Refresh Map Data'}
                    </button>

                </div>

            </div>


            {/* ERROR MESSAGE */}

            {error && (
                <div className="p-4 rounded-xl bg-red-100 text-red-700 border border-red-300">
                    {error}
                </div>
            )}


            {/* SUMMARY CARDS */}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">

                <div className="bg-white dark:bg-[#111C2E] rounded-xl border border-slate-200 dark:border-slate-700 p-5">
                    <p className="text-sm text-slate-500">
                        Total Requests
                    </p>
                    <h2 className="text-3xl font-black mt-2">
                        {requests.length}
                    </h2>
                    <p className="text-xs text-slate-400 mt-1">
                        {locatedRequests.length} with valid locations
                    </p>
                </div>

                <div className="bg-white dark:bg-[#111C2E] rounded-xl border border-slate-200 dark:border-slate-700 p-5">
                    <p className="text-sm text-slate-500">
                        Total Shelters
                    </p>
                    <h2 className="text-3xl font-black mt-2">
                        {shelters.length}
                    </h2>
                    <p className="text-xs text-slate-400 mt-1">
                        {locatedShelters.length} with valid locations
                    </p>
                </div>

                <div className="bg-white dark:bg-[#111C2E] rounded-xl border border-slate-200 dark:border-slate-700 p-5">
                    <p className="text-sm text-slate-500">
                        Available Resources
                    </p>
                    <h2 className="text-3xl font-black mt-2">
                        {resources.length}
                    </h2>
                    <p className="text-xs text-slate-400 mt-1">
                        Resource inventory records
                    </p>
                </div>

                <div className="bg-white dark:bg-[#111C2E] rounded-xl border border-slate-200 dark:border-slate-700 p-5">
                    <p className="text-sm text-slate-500">
                        Total Available Stock
                    </p>
                    <h2 className="text-3xl font-black mt-2">
                        {totalAvailableStock.toLocaleString()}
                    </h2>
                    <p className="text-xs text-slate-400 mt-1">
                        Across all resource units
                    </p>
                </div>

            </div>


            {/* MAP FILTERS */}

            <div className="bg-white dark:bg-[#111C2E] rounded-xl border border-slate-200 dark:border-slate-700 p-5">

                <div className="flex flex-col md:flex-row gap-4 justify-between">

                    <div className="flex flex-wrap gap-2">

                        {['All', 'Requests', 'Shelters'].map(layer => (
                            <button
                                key={layer}
                                type="button"
                                onClick={() => setActiveLayer(layer)}
                                className={`px-4 py-2 rounded-lg text-sm font-semibold ${activeLayer === layer
                                        ? 'bg-teal-700 text-white'
                                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                                    }`}
                            >
                                {layer === 'All'
                                    ? 'All Layers'
                                    : layer}
                            </button>
                        ))}

                    </div>

                    <input
                        type="text"
                        value={searchTerm}
                        onChange={e => setSearchTerm(e.target.value)}
                        placeholder="Search requests or shelters..."
                        className="w-full md:max-w-sm px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                    />

                </div>

            </div>


            {/* MAP AND INVENTORY */}

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">

                {/* INTERACTIVE MAP */}

                <div className="xl:col-span-2 bg-white dark:bg-[#111C2E] p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm min-w-0">

                    <h2 className="font-bold text-lg mb-4">
                        Live Operational Map
                    </h2>

                    <div className="w-full overflow-hidden rounded-xl border border-slate-300 dark:border-slate-700">

                        <MapContainer
                            center={[6.9271, 79.8612]}
                            zoom={12}
                            scrollWheelZoom={true}
                            style={{
                                height: '520px',
                                width: '100%'
                            }}
                        >

                            <TileLayer
                                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                            />

                            <GISMapAutoFit points={mapCoordinates} />

                            {/* REQUEST MARKERS */}

                            <MarkerClusterGroup>

                            {showRequests && filteredRequests.map(request => {

                                const urgency =
                                    request.urgency ?? request.Urgency ?? 'Medium';

                                return (
                                    <Marker
                                        key={`request-${request.id ?? request.Id}`}
                                        position={getLatLng(request)}
                                        icon={getRequestIcon(urgency)}
                                    >
                                        <Popup>

                                            <div className="space-y-2 min-w-48">

                                                <h3 className="font-bold text-base">
                                                    Assistance Request
                                                </h3>

                                                <p>
                                                    <strong>ID:</strong>{' '}
                                                    {request.id ?? request.Id}
                                                </p>

                                                <p>
                                                    <strong>Name:</strong>{' '}
                                                    {request.fullName ?? request.FullName}
                                                </p>

                                                <p>
                                                    <strong>Category:</strong>{' '}
                                                    {request.category ?? request.Category}
                                                </p>

                                                <p>
                                                    <strong>Urgency:</strong>{' '}
                                                    {urgency}
                                                </p>

                                                <p>
                                                    <strong>Status:</strong>{' '}
                                                    {request.status ?? request.Status}
                                                </p>

                                                <p>
                                                    <strong>Priority Score:</strong>{' '}
                                                    {request.priorityScore ?? request.PriorityScore ?? 'N/A'}
                                                </p>

                                                <p>
                                                    <strong>People:</strong>{' '}
                                                    {request.peopleCount ?? request.PeopleCount}
                                                </p>

                                                <p>
                                                    <strong>Address:</strong>{' '}
                                                    {request.address ?? request.Address}
                                                </p>

                                                <p>
                                                    <strong>Latitude:</strong>{' '}
                                                    {request.lat ?? request.Lat}
                                                </p>

                                                <p>
                                                    <strong>Longitude:</strong>{' '}
                                                    {request.lng ?? request.Lng}
                                                </p>

                                            </div>

                                        </Popup>

                                    </Marker>
                                );
                            })}


                            {/* SHELTER MARKERS */}

                            {showShelters && filteredShelters.map(shelter => {

                                const capacity = Number(
                                    shelter.totalCapacity ??
                                    shelter.TotalCapacity ?? 0
                                );

                                const occupied = Number(
                                    shelter.occupied ??
                                    shelter.Occupied ?? 0
                                );

                                const available = Math.max(
                                    0,
                                    capacity - occupied
                                );

                                return (
                                    <Marker
                                        key={`shelter-${shelter.id ?? shelter.Id}`}
                                        position={getLatLng(shelter)}
                                        icon={shelterIcon}
                                    >
                                        <Popup>

                                            <div className="space-y-2 min-w-48">

                                                <h3 className="font-bold text-base">
                                                    Emergency Shelter
                                                </h3>

                                                <p>
                                                    <strong>Name:</strong>{' '}
                                                    {shelter.name ?? shelter.Name}
                                                </p>

                                                <p>
                                                    <strong>Address:</strong>{' '}
                                                    {shelter.address ?? shelter.Address}
                                                </p>

                                                <p>
                                                    <strong>Latitude:</strong>{' '}
                                                    {shelter.lat ?? shelter.Lat}
                                                </p>

                                                <p>
                                                    <strong>Longitude:</strong>{' '}
                                                    {shelter.lng ?? shelter.Lng}
                                                </p>

                                                <p>
                                                    <strong>Total Capacity:</strong>{' '}
                                                    {capacity}
                                                </p>

                                                <p>
                                                    <strong>Occupied:</strong>{' '}
                                                    {occupied}
                                                </p>

                                                <p>
                                                    <strong>Available Spaces:</strong>{' '}
                                                    {available}
                                                </p>

                                                <p>
                                                    <strong>Status:</strong>{' '}
                                                    {shelter.status ?? shelter.Status}
                                                </p>

                                            </div>

                                        </Popup>

                                    </Marker>
                                );
                            })}

                            </MarkerClusterGroup>

                        </MapContainer>

                    </div>


                    {/* MAP LEGEND */}

                    <div className="flex flex-wrap gap-5 mt-4 text-sm">

                        <div className="flex items-center gap-2">
                            <span className="w-4 h-4 rounded-full bg-red-600"></span>
                            Critical Request
                        </div>

                        <div className="flex items-center gap-2">
                            <span className="w-4 h-4 rounded-full bg-orange-600"></span>
                            High Request
                        </div>

                        <div className="flex items-center gap-2">
                            <span className="w-4 h-4 rounded-full bg-amber-600"></span>
                            Medium Request
                        </div>

                        <div className="flex items-center gap-2">
                            <span className="w-4 h-4 rounded-full bg-green-600"></span>
                            Low Request
                        </div>

                        <div className="flex items-center gap-2">
                            <span className="w-4 h-4 rounded-full bg-teal-700"></span>
                            Shelter
                        </div>

                    </div>

                    {mapCoordinates.length === 0 && (
                        <p className="text-sm text-amber-600 mt-4">
                            No valid map coordinates found for the selected layer.
                        </p>
                    )}

                    {(locatedRequests.length < requests.length ||
                        locatedShelters.length < shelters.length) && (
                            <p className="text-xs text-amber-600 mt-3">
                                Some records do not contain valid latitude and longitude
                                values and are not displayed on the map.
                            </p>
                        )}

                </div>


                {/* RESOURCE INVENTORY PANEL */}

                <div className="bg-white dark:bg-[#111C2E] p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm">

                    <h2 className="text-lg font-bold mb-4">
                        Resource Availability
                    </h2>

                    {resources.length === 0 ? (

                        <p className="text-sm text-slate-500">
                            No resource records available.
                        </p>

                    ) : (

                        <div className="space-y-3">

                            {resources.map(resource => {

                                const available = Number(
                                    resource.availableQuantity ??
                                    resource.AvailableQuantity ?? 0
                                );

                                return (
                                    <div
                                        key={resource.id ?? resource.Id}
                                        className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                                    >

                                        <h3 className="font-semibold text-sm">
                                            {resource.name ?? resource.Name}
                                        </h3>

                                        <p className="text-xs text-slate-500 mt-1">
                                            {resource.category ?? resource.Category}
                                        </p>

                                        <div className="flex justify-between items-center mt-3">

                                            <span className="text-xs text-slate-500">
                                                Available Stock
                                            </span>

                                            <span className={`font-bold ${available > 0
                                                    ? 'text-green-600'
                                                    : 'text-red-500'
                                                }`}>
                                                {available.toLocaleString()}{' '}
                                                {resource.unit ?? resource.Unit ?? ''}
                                            </span>

                                        </div>

                                    </div>
                                );
                            })}

                        </div>

                    )}

                </div>

            </div>

        </div>
    );
};

 
// ==========================================
// 7. MAIN ROUTING ENGINE
// ==========================================

    export default function App() {
        const [currentRoute, setCurrentRoute] = useState(
            window.location.pathname
        );

        const navigateTo = (route) => {
            if (window.location.pathname !== route) {
                window.history.pushState({}, '', route);
        }

        setCurrentRoute(route);
    };

        useEffect(() => {
            const handlePopState = () => {
                setCurrentRoute(window.location.pathname);
            };

            window.addEventListener('popstate', handlePopState);

            return () => {
                window.removeEventListener('popstate', handlePopState);
            };
        }, []);


        const [requests, setRequests] = useState(INITIAL_REQUESTS);
        const [resources, setResources] = useState(INITIAL_RESOURCES);
        const [shelters, setShelters] = useState(INITIAL_SHELTERS);
        const [volunteers, setVolunteers] = useState(INITIAL_VOLUNTEERS);
        const [donations, setDonations] = useState(INITIAL_DONATIONS);
        const [notifications, setNotifications] = useState(INITIAL_NOTIFICATIONS);

        const isDashboardRoute = [
            '/admin-dashboard',
            '/citizen-dashboard',
            '/ai-decision-support',
            '/gis-map',
            '/resources',
            '/donations',
            '/volunteers',
            '/notifications',
            '/profile'           
        ].includes(currentRoute);

        const renderCurrentPage = () => {
            switch (currentRoute) {
                case '/':
                    return <LandingPage setCurrentRoute={navigateTo} />;
                case '/services':
                    return <ServicesPage setCurrentRoute={navigateTo} />;
                case '/how-it-works':
                    return <HowItWorksPage />;
                case '/about':
                    return <AboutPage />;
                case '/contact':
                    return <ContactPage />;
                case '/request-assistance':
                    return (
                        <RequestAssistancePage
                            setCurrentRoute={setCurrentRoute}
                        />
                    );
                case '/login':
                    return <AuthPage mode="login" setCurrentRoute={setCurrentRoute} />;
                case '/register':
                    return <AuthPage mode="register" setCurrentRoute={setCurrentRoute} />;
                case '/admin-dashboard':
                case '/citizen-dashboard':
                    return <DashboardPage requests={requests} setRequests={setRequests} setCurrentRoute={setCurrentRoute} />;
                case '/ai-decision-support':
                    return <AIDecisionSupportPage />;
                case '/gis-map':
                    return <GISReliefMapPage />;
                case '/resources':
                    return <ResourcesSheltersPage />;
                case '/volunteers':
                    return <VolunteersRosterPage />;
                case '/donations':
                    return <DonationManagementPage donations={donations} />;
                case '/notifications':
                    return <NotificationsPage />;
                case '/users':
                    return (
                       <UserManagementPage
                           currentRoute={currentRoute}
                           setCurrentRoute={navigateTo}
                       />
                    );
                    
                case '/profile':
                    return <ProfilePage />;
                default:
                    return <LandingPage setCurrentRoute={setCurrentRoute} />;
            }
        };

        return (
            <AuthProvider>
                <div className="min-h-screen bg-white dark:bg-[#0B1220] font-sans text-[#17212F] dark:text-[#F8FAFC] flex flex-col transition-colors duration-200">
                    <HeaderNavbar currentRoute={currentRoute} navigateTo={navigateTo}/>

                    <div className="flex-1 flex w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
                        {isDashboardRoute && (
                            <DashboardSidebar currentRoute={currentRoute}  navigateTo={navigateTo}/>
                        )}

                        <main className={`min-w-0 flex-1 ${isDashboardRoute ? 'md:pl-6' : 'w-full'}`}>
                            {renderCurrentPage()}
                        </main>
                    </div>

                    <Footer navigateTo={navigateTo} />
                </div>
            </AuthProvider>
        );
    }