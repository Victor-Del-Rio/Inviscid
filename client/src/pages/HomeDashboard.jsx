
import { useContext, useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";
import CreateOrganization from "../components/CreateOrganization";
import OrganizationList from "../components/OrganizationList";
import InviteNotifications from "../components/InviteNotifications";

function HomeDashboard() {
    const { currentUser } = useContext(AuthContext);
    const [orgList, setOrgList] = useState([]);
    const [notifications, setNotifications] = useState([]);
    const [error, setError] = useState(null);
    const [actionError, setActionError] = useState(null);
    const [loading, setLoading] = useState(true);
    const [orgActionLoading, setOrgActionLoading] = useState(false);
    const [refresh, setRefresh] = useState(0);
    const [inviteLoading, setInviteLoading] = useState(false);

    useEffect(() => {
        if (!currentUser) {
            setOrgList([]);
            setNotifications([]);
            setLoading(false);
            return;
        }
        const fetchDashboard = async () => {
            try {
                setLoading(true);
                setError(null);
                setOrgList([]);
                setNotifications([]);

                const orgResponse = await fetch("/api/orgs", { credentials: "include" });
                if (!orgResponse.ok) { throw "Failed to fetch organizations"; }

                const orgData = await orgResponse.json();
                const orgs = Array.isArray(orgData) ? orgData : orgData.data;

                if (!Array.isArray(orgs)) { throw "Invalid organization results received"; }

                const orgsWithMonitors = await Promise.all(
                    orgs.map(async (org) => {
                        const monitorResponse = await fetch(`/api/orgs/${org._id}/monitors`, { credentials: "include" });
                        if (!monitorResponse.ok) { throw "Failed to fetch organization monitors"; }

                        const monitorData = await monitorResponse.json();
                        const monitors = Array.isArray(monitorData) ? monitorData : monitorData.data;

                        if (!Array.isArray(monitors)) { throw "Invalid monitor results received"; }

                        const monitorPreviews = await Promise.all(
                            monitors.slice(0, 2).map(async (monitor) => {
                                try {
                                    const summaryResponse = await fetch(`/api/orgs/${org._id}/monitors/${monitor._id}/summary`, { credentials: "include" });
                                    if (!summaryResponse.ok) { throw "Failed to fetch monitor summary"; }

                                    const summaryData = await summaryResponse.json();

                                    return {
                                        ...monitor,
                                        summary: summaryData.data ?? summaryData
                                    };
                                } catch (err) {
                                    return { ...monitor, summaryError: err };
                                }
                            })
                        );

                        return { ...org, monitors: monitorPreviews };
                    })
                );

                setOrgList(orgsWithMonitors);

                const notificationResponse = await fetch("/api/invites", { credentials: "include" });
                if (!notificationResponse.ok) { throw "Failed to fetch notifications"; }

                const notificationData = await notificationResponse.json();
                const invites = Array.isArray(notificationData) ? notificationData : notificationData.data;

                if (!Array.isArray(invites)) { throw "Invalid notification results received"; }

                setNotifications(invites);
            } catch (err) {
                setError(err);
            } finally { setLoading(false); }
        };

        if (currentUser) { fetchDashboard(); }
    }, [currentUser, refresh]);

    const createOrg = async (name) => {
        setActionError(null);
        setOrgActionLoading(true);

        try {
            const response = await fetch("/api/orgs", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                credentials: "include",
                body: JSON.stringify({ name })
            });

            const data = await response.json();
            if (!response.ok) { throw data.error || "Failed to create organization"; }

            setRefresh((prev) => prev + 1);
            return true;
        } catch (err) {
            setActionError(err);
            return false;
        } finally { setOrgActionLoading(false); }
    };

    const deleteOrg = async (org) => {
        if (!window.confirm(`Are you sure you want to delete "${org.name}"? This will also delete its monitors and pending invitations.`)) {
            return;
        }

        setActionError(null);
        setOrgActionLoading(true);

        try {
            const response = await fetch(`/api/orgs/${org._id}`, {
                method: "DELETE",
                credentials: "include"
            });

            const data = await response.json().catch(() => ({}));
            if (!response.ok) { throw data.error || "Failed to delete organization"; }

            setRefresh((prev) => prev + 1);
        } catch (err) {
            setActionError(err);
        } finally { setOrgActionLoading(false); }
    };

    const respondToInvite = async (inviteId, action) => {
        setActionError(null);
        setInviteLoading(true);

        try {
            const response = await fetch(`/api/invites/${inviteId}/${action}`, {
                method: "POST",
                credentials: "include"
            });

            const data = await response.json().catch(() => ({}));
            if (!response.ok) { throw data.error || `Failed to ${action} invitation`; }

            setRefresh((prev) => prev + 1);
        } catch (err) {
            setActionError(err);
        } finally { setInviteLoading(false); }
    };

    if (!currentUser) { return <Navigate to="/signin" replace={true} />; }
    if (loading) return <p>Loading dashboard...</p>;
    if (error) return <p>Error: {error}</p>;

    return (
        <main>
            <h1>Welcome, {currentUser.displayName}</h1>
            <p>Email: {currentUser.email}</p>
            
            <CreateOrganization
                onCreate={createOrg}
                disabled={orgActionLoading} />
            {actionError && <p>Error: {actionError}</p>}
            <InviteNotifications
                notifications={notifications}
                onAccept={(invite) => respondToInvite(invite._id, "accept")}
                onDecline={(invite) => respondToInvite(invite._id, "decline")}
                disabled={inviteLoading} />
            <OrganizationList
                orgList={orgList}
                onDelete={deleteOrg}
                disabled={orgActionLoading} />
        </main>
    );
}

export default HomeDashboard;
