import { useState } from "react";

const PendingInvitesList = ({ orgId, invites, onInviteRevoked }) => {
    const [deletingId, setDeletingId] = useState(null);
    const [actionError, setActionError] = useState(null);

    const handleRevokeInvite = async (inviteId) => {
        setDeletingId(inviteId);
        setActionError(null);

        try {
            const response = await fetch(`/api/orgs/${orgId}/invites/${inviteId}`, { method: "DELETE" });

            const data = await response.json();
            if (!response.ok) {
                console.log("Revoke invite error:", data);
                throw data.error || "Failed to revoke invite";
            }

            if (onInviteRevoked) {
                onInviteRevoked(inviteId);
            }
        } catch (err) {
            setActionError(err);
        } finally {
            setDeletingId(null);
        }
    };

    return (
        <div>
            <h4>Pending Invites</h4>
            {actionError && <p>Error: {actionError}</p>}
            {invites.length === 0 ? (
                <p>No pending invites.</p>
            ) : (
                <ul>
                    {invites.map((invite) => (
                        <li key={invite._id}>
                            <span>{invite.email}</span>
                            {" "}
                            <span>({invite.role})</span>
                            {" "}
                            <button
                                type="button"
                                onClick={() => handleRevokeInvite(invite._id)}
                                disabled={deletingId === invite._id}
                            >
                                {deletingId === invite._id ? "Revoking..." : "Revoke"}
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
};

export default PendingInvitesList;