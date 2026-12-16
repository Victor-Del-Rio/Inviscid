import { useState } from "react";

const SendInviteForm = ({ orgId, onInviteCreated }) => {
    const [email, setEmail] = useState("");
    const [role, setRole] = useState("member");
    const [sending, setSending] = useState(false);
    const [sendError, setSendError] = useState(null);
    const [sendSuccess, setSendSuccess] = useState(false);

    const handleSendInvite = async (e) => {
        e.preventDefault();
        setSending(true);
        setSendError(null);
        setSendSuccess(false);

        try {
            const response = await fetch(`/api/orgs/${orgId}/invites`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email: email.trim().toLowerCase(), role })
            });

            const data = await response.json();
            if (!response.ok) {
                console.log("Send invite error:", data);
                throw data.error || "Failed to send invite";
            }

            const createdInvite = data.data || data;
            if (createdInvite && typeof createdInvite === "object" && onInviteCreated) {
                onInviteCreated(createdInvite);
            }

            setEmail("");
            setRole("member");
            setSendSuccess(true);
        } catch (err) {
            setSendError(err);
        } finally {
            setSending(false);
        }
    };

    return (
        <form onSubmit={handleSendInvite}>
            <h4>Send Invite</h4>
            <div>
                <label htmlFor="invite-email-input">Email</label>
                <input
                    id="invite-email-input"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="user@example.com"
                />
            </div>
            <div>
                <label htmlFor="invite-role-select">Role</label>
                <select
                    id="invite-role-select"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                >
                    <option value="member">member</option>
                    <option value="admin">admin</option>
                </select>
            </div>
            {sendError && <p>Error: {sendError}</p>}
            {sendSuccess && <p>Invite sent.</p>}
            <button type="submit" disabled={sending}>
                {sending ? "Sending..." : "Send Invite"}
            </button>
        </form>
    );
};

export default SendInviteForm;