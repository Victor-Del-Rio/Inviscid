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
        <li>
            <span>{member.email}</span>
            {" "}
            <span>({member.role})</span>
            {isSelf && <span> (You)</span>}

            {canManageRole && (
                <>
                    {" "}
                    <select
                        value={selectedRole}
                        onChange={handleRoleChange}
                        disabled={updating || removing}
                    >
                        <option value="member">member</option>
                        <option value="admin">admin</option>
                    </select>
                </>
            )}

            {canRemoveMember && (
                <>
                    {" "}
                    <button
                        type="button"
                        onClick={handleRemove}
                        disabled={removing || updating}
                    >
                        {removing ? "Removing..." : "Remove"}
                    </button>
                </>
            )}

            {rowError && <p>Error: {rowError}</p>}
        </li>
    );
};

export default OrgMembersUpd;