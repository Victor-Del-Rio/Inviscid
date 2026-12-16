import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import NotificationConfig from "../components/NotificationConfig";
import OrgMonitors from "../components/OrgMonitors";
import IncidentList from "../components/IncidentList";
import OrgInvites from "../components/OrgInvites";
import OrgMembers from "../components/OrgMembers";
import OrgSettings from "../components/OrgSettings";

const Organization = () => {
    const { orgId } = useParams();
    const [org, setOrg] = useState(null);
    const [currentUser, setCurrentUser] = useState(null);
    const [error, setError] = useState(null);
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState(false);
    const [actionError, setActionError] = useState(null);

    const navigate = useNavigate();

    useEffect(() => {
        if (!orgId) return;

        const fetchOrgAndUser = async () => {
            try {
                setLoading(true);
                setError(null);

                const [orgResponse, meResponse] = await Promise.all([
                    fetch(`/api/orgs/${orgId}`),
                    fetch(`/api/auth/me`)
                ]);

                const orgData = await orgResponse.json();
                if (!orgResponse.ok) {
                    console.log("Organization error:", orgData);
                    throw orgData.error || "Failed to fetch organization";
                }

                const resolvedOrg = orgData.org || orgData.data || orgData;
                if (!resolvedOrg || typeof resolvedOrg !== "object") {
                    throw "Invalid organization data received";
                }

                setOrg(resolvedOrg);

                if (meResponse.ok) {
                    const meData = await meResponse.json();
                    const resolvedUser = meData.user || meData.data || meData;
                    if (resolvedUser && typeof resolvedUser === "object") {
                        setCurrentUser(resolvedUser);
                    }
                }
            } catch (err) {
                setError(err);
            } finally {
                setLoading(false);
            }
        };

        fetchOrgAndUser();
    }, [orgId]);

    if (loading) return <p>Loading organization...</p>;
    if (error) return <p>Error: {error}</p>;
    if (!org) return <p>Organization not found.</p>;

    const members = Array.isArray(org.members) ? org.members : [];
    const memberCount = members.length;
    const currentUid = currentUser?.uid || currentUser?.id;
    const currentMember = currentUid
        ? members.find((member) => member.uid === currentUid)
        : null;
    const currentRole = currentMember?.role || null;
    const isOwner = currentRole === "owner";
    const isAdmin = currentRole === "admin" || isOwner;

    const handleOrgUpdated = (updatedOrg) => {
        setOrg((prev) => ({ ...prev, ...updatedOrg }));
    };

    const handleMembersSync = (updatedMembers) => {
        setOrg((prev) => (prev ? { ...prev, members: updatedMembers } : prev));
    };

    const handleLeaveOrg = async () => {
        if (!currentUid) {
            setActionError("Unable to identify current user.");
            return;
        }

        const confirmed = window.confirm("Are you sure you want to leave this organization?");
        if (!confirmed) return;

        setActionLoading(true);
        setActionError(null);

        try {
            const response = await fetch(`/api/orgs/${orgId}/members/${currentUid}`, {
                method: "DELETE"
            });

            const data = await response.json();
            if (!response.ok) {
                console.log("Leave org error:", data);
                throw data.error || "Failed to leave organization";
            }

            navigate("/dashboard", { replace: true });
        } catch (err) {
            setActionError(err);
        } finally {
            setActionLoading(false);
        }
    };

    const handleDeleteOrg = async () => {
        const confirmed = window.confirm("Are you sure you want to delete this organization? This will also delete its monitors and invites.");
        if (!confirmed) return;

        setActionLoading(true);
        setActionError(null);

        try {
            const response = await fetch(`/api/orgs/${orgId}`, {
                method: "DELETE"
            });

            const data = await response.json();
            if (!response.ok) {
                console.log("Delete org error:", data);
                throw data.error || "Failed to delete organization";
            }

            navigate("/dashboard", { replace: true });
        } catch (err) {
            setActionError(err);
        } finally {
            setActionLoading(false);
        }
    };

    return (
        <div>
            <h2>{org.name}</h2>
            <p>Member Count: {memberCount}</p>
            <p>Visibility: {org.isPublic ? "Public" : "Private"}</p>
            <p>Personal Organization: {org.personal ? "Yes" : "No"}</p>

            <div>
                {isOwner ? (
                    !org.personal && (
                        <button
                            type="button"
                            onClick={handleDeleteOrg}
                            disabled={actionLoading}
                        >
                            {actionLoading ? "Deleting..." : "Delete Organization"}
                        </button>
                    )
                ) : (
                    currentMember && (
                        <button
                            type="button"
                            onClick={handleLeaveOrg}
                            disabled={actionLoading}
                        >
                            {actionLoading ? "Leaving..." : "Leave Organization"}
                        </button>
                    )
                )}
            </div>

            {actionError && <p>Error: {actionError}</p>}

            <OrgMembers
                orgId={orgId}
                initialMembers={members}
                currentUid={currentUid}
                currentRole={currentRole}
                onMembersSync={handleMembersSync}
            />
            <OrgMonitors orgId={orgId} isAdmin={isAdmin} />
            <IncidentList orgId={org._id} />

            {isAdmin && (
                <>
                    <OrgInvites orgId={orgId} isPersonal={Boolean(org.personal)} />
                    <NotificationConfig orgId={orgId} />
                    <OrgSettings org={org} onOrgUpdated={handleOrgUpdated} />
                </>
            )}
        </div>
    );
};

export default Organization;