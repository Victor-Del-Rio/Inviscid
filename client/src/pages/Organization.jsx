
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

    if (loading) {
        return (
            <p className="mt-[40px] text-center font-bold text-[#67e8f9]">
                Loading organization...
            </p>
        );
    }

    if (error) {
        return (
            <p className="mx-auto mt-[40px] w-[300px] rounded-lg border border-[gray] bg-[#5C0F06] p-3 text-[#F78672]">
                Error: {error}
            </p>
        );
    }

    if (!org) {
        return <p className="mt-[40px] text-center">Organization not found.</p>;
    }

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
        <main className="mx-auto flex max-w-[1200px] flex-col gap-[24px] p-[20px]">
            <header className="flex flex-col gap-[16px] rounded-lg border border-[gray] bg-[#0f1a2f] p-[24px]">
                <div>
                    <h1 className="text-3xl font-bold text-[#67e8f9]">
                        {org.name}
                    </h1>
                    <p className="mt-2 text-sm text-gray-400">
                        Organization Overview
                    </p>
                </div>

                <div className="grid grid-cols-1 gap-[16px] sm:grid-cols-3">
                    <div className="rounded-lg border border-gray-700 bg-[#0b1220] p-4">
                        <p className="text-sm text-gray-400">Members</p>
                        <p className="mt-1 text-2xl font-bold">{memberCount}</p>
                    </div>

                    <div className="rounded-lg border border-gray-700 bg-[#0b1220] p-4">
                        <p className="text-sm text-gray-400">Visibility</p>
                        <p className="mt-1 text-xl font-semibold">
                            {org.isPublic ? "Public" : "Private"}
                        </p>
                    </div>

                    <div className="rounded-lg border border-gray-700 bg-[#0b1220] p-4">
                        <p className="text-sm text-gray-400">Personal Organization</p>
                        <p className="mt-1 text-xl font-semibold">
                            {org.personal ? "Yes" : "No"}
                        </p>
                    </div>
                </div>

                <div className="flex flex-wrap gap-3">
                    {isOwner ? (
                        !org.personal && (
                            <button
                                type="button"
                                onClick={handleDeleteOrg}
                                disabled={actionLoading}
                                className="rounded-md border border-red-700 bg-[#5C0F06] px-4 py-2 font-semibold text-[#F78672] hover:bg-red-950 disabled:cursor-not-allowed disabled:opacity-50"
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
                                className="rounded-md border border-red-700 bg-[#5C0F06] px-4 py-2 font-semibold text-[#F78672] hover:bg-red-950 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {actionLoading ? "Leaving..." : "Leave Organization"}
                            </button>
                        )
                    )}
                </div>

                {actionError && (
                    <p className="rounded-lg border border-gray-600 bg-[#5C0F06] p-3 text-[#F78672]">
                        Error: {actionError}
                    </p>
                )}
            </header>

            <div className="grid grid-cols-1 items-start gap-[24px] lg:grid-cols-2">
                <section className="min-w-0 rounded-lg border border-gray-700 bg-[#0f1a2f] p-5">
                    <OrgMembers
                        orgId={orgId}
                        initialMembers={members}
                        currentUid={currentUid}
                        currentRole={currentRole}
                        onMembersSync={handleMembersSync}
                    />
                </section>

                <section className="min-w-0 rounded-lg border border-gray-700 bg-[#0f1a2f] p-5">
                    <OrgMonitors orgId={orgId} isAdmin={isAdmin} />
                </section>

                <section className="min-w-0 rounded-lg border border-gray-700 bg-[#0f1a2f] p-5 lg:col-span-2">
                    <IncidentList orgId={org._id} />
                </section>
            </div>

            {isAdmin && (
                <section>
                    <h2 className="mb-4 text-2xl font-bold text-[#67e8f9]">
                        Organization Administration
                    </h2>

                    <div className="grid grid-cols-1 items-start gap-[24px] lg:grid-cols-2">
                        <div className="min-w-0 rounded-lg border border-gray-700 bg-[#0f1a2f] p-5">
                            <OrgInvites orgId={orgId} isPersonal={Boolean(org.personal)} />
                        </div>

                        <div className="min-w-0 rounded-lg border border-gray-700 bg-[#0f1a2f] p-5">
                            <NotificationConfig orgId={orgId} />
                        </div>

                        <div className="min-w-0 rounded-lg border border-gray-700 bg-[#0f1a2f] p-5 lg:col-span-2">
                            <OrgSettings org={org} onOrgUpdated={handleOrgUpdated} />
                        </div>
                    </div>
                </section>
            )}
        </main>
    );
};

export default Organization;
