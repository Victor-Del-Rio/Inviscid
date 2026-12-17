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
        <div className="flex flex-col gap-[12px]">
            <h4 className="text-base font-semibold text-[#67e8f9]">Pending Invites</h4>
            {actionError && <p className="text-sm text-[#F78672]">Error: {actionError}</p>}
            {invites.length === 0 ? (
                <p className="text-sm text-gray-400">No pending invites.</p>
            ) : (
                <ul className="flex flex-col gap-[10px]">
                    {invites.map((invite) => (
                        <li key={invite._id} className="flex flex-wrap items-center justify-between gap-[12px] rounded-md border border-gray-700 bg-[#0b1220] p-3">
                            <div className="flex flex-wrap items-center gap-[8px]">
                                <span className="break-all text-[#f1f5f9]">{invite.email}</span>
                                <span className="rounded-md bg-[#243047] px-2 py-1 text-xs font-medium text-[#67e8f9]">{invite.role}</span>
                            </div>
                            <button
                                type="button"
                                onClick={() => handleRevokeInvite(invite._id)}
                                disabled={deletingId === invite._id}
                                className="rounded-md border border-red-500 px-3 py-1.5 text-sm font-semibold text-[#F78672] hover:bg-red-900/40 disabled:cursor-not-allowed disabled:opacity-50"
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