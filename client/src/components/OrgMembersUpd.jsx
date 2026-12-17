import { useState } from "react";

const ROLE_RANKINGS = {
    member: 1,
    admin: 2,
    owner: 3
};

const OrgMembersUpd = ({
    orgId,
    member,
    currentUid,
    currentRole,
    onMemberRoleChanged,
    onMemberRemoved
}) => {
    const [selectedRole, setSelectedRole] = useState(member.role);
    const [updating, setUpdating] = useState(false);
    const [removing, setRemoving] = useState(false);
    const [rowError, setRowError] = useState(null);

    const currentRank = ROLE_RANKINGS[currentRole] || 0;
    const targetRank = ROLE_RANKINGS[member.role] || 0;
    const isSelf = currentUid && member.uid === currentUid;
    const isOwner = member.role === "owner";

    const canManageRole =
        !isSelf &&
        !isOwner &&
        currentRank >= ROLE_RANKINGS.admin &&
        targetRank < currentRank;

    const canRemoveMember =
        !isSelf &&
        !isOwner &&
        currentRank >= ROLE_RANKINGS.admin &&
        targetRank < currentRank;

    const roleColors = {
        owner: "text-yellow-400",
        admin: "text-red-400",
        member: "text-white"
    };

    const handleRoleChange = async (e) => {
        const nextRole = e.target.value;
        setSelectedRole(nextRole);
        setRowError(null);

        if (nextRole === member.role) return;

        setUpdating(true);
        try {
            const response = await fetch(`/api/orgs/${orgId}/members/${member.uid}`, {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ role: nextRole })
            });

            const data = await response.json();
            if (!response.ok) {
                console.log("Change role error:", data);
                setSelectedRole(member.role);
                throw data.error || "Failed to update member role";
            }

            if (onMemberRoleChanged) {
                onMemberRoleChanged(member.uid, nextRole);
            }
        } catch (err) {
            setRowError(err);
        } finally {
            setUpdating(false);
        }
    };

    const handleRemove = async () => {
        const confirmed = window.confirm(`Are you sure you want to remove ${member.email} from this organization?`);
        if (!confirmed) return;

        setRemoving(true);
        setRowError(null);

        try {
            const response = await fetch(`/api/orgs/${orgId}/members/${member.uid}`, {
                method: "DELETE"
            });

            const data = await response.json();
            if (!response.ok) {
                console.log("Remove member error:", data);
                throw data.error || "Failed to remove member";
            }

            if (onMemberRemoved) {
                onMemberRemoved(member.uid);
            }
        } catch (err) {
            setRowError(err);
        } finally {
            setRemoving(false);
        }
    };

    return (
        <li className="flex flex-col items-start gap-2 border-b border-gray-700 pb-3 last:border-b-0">
            <div className="flex flex-wrap items-center gap-2">
                <span className={roleColors[member.role] || "text-white"}> {member.email} </span>
                <span className={`text-sm ${roleColors[member.role] || "text-white"}`}> ({member.role}) </span>
                {isSelf && ( <span className="text-sm text-gray-400">(You)</span> )}
            </div>

            {(canManageRole || canRemoveMember) && (
                <div className="flex flex-wrap items-center gap-2">
                    {canManageRole && (
                        <select
                            value={selectedRole}
                            onChange={handleRoleChange}
                            disabled={updating || removing}
                            className="rounded-md border border-gray-600 bg-[#0b1220] px-2 py-1 text-sm text-white">
                            <option value="member">Member</option>
                            <option value="admin">Admin</option>
                        </select>
                    )}

                    {canRemoveMember && (
                        <button
                            type="button"
                            onClick={handleRemove}
                            disabled={removing || updating}
                            className="rounded-md border border-red-700 bg-[#5C0F06] px-3 py-1 text-sm font-semibold text-[#F78672] hover:bg-red-950 disabled:cursor-not-allowed disabled:opacity-50">
                            {removing ? "Removing..." : "Remove"}
                        </button>
                    )}
                </div>
            )}

            {rowError && ( <p className="text-sm text-[#F78672]">Error: {rowError}</p> )}
        </li>
    );
};

export default OrgMembersUpd;
