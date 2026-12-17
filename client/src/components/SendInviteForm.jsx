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
        <form onSubmit={handleSendInvite} className="flex flex-col gap-[16px]">
            <h4 className="text-base font-semibold text-[#67e8f9]">Send Invite</h4>
            <div className="flex flex-col gap-[6px]">
                <label htmlFor="invite-email-input" className="text-sm font-medium text-[#67e8f9]">Email</label>
                <input
                    id="invite-email-input"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="user@example.com"
                    className="box-border w-full rounded-md border border-gray-700 bg-[#0b1220] px-3 py-2 text-[#f1f5f9] placeholder-gray-500 focus:border-[#67e8f9] focus:outline-none" />
            </div>
            <div className="flex flex-col gap-[6px]">
                <label htmlFor="invite-role-select" className="text-sm font-medium text-[#67e8f9]">Role</label>
                <select
                    id="invite-role-select"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className="box-border w-full rounded-md border border-gray-700 bg-[#0b1220] px-3 py-2 text-[#f1f5f9] focus:border-[#67e8f9] focus:outline-none" >
                    <option value="member">member</option>
                    <option value="admin">admin</option>
                </select>
            </div>
            {sendError && <p className="text-sm text-[#F78672]">Error: {sendError}</p>}
            {sendSuccess && <p className="text-sm text-green-400">Invite sent.</p>}
            <button
                type="submit"
                disabled={sending}
                className="w-fit rounded-md bg-[#67e8f9] px-4 py-2 font-semibold text-[#0b1220] hover:bg-[#22d3ee] disabled:cursor-not-allowed disabled:opacity-50" >
                {sending ? "Sending..." : "Send Invite"}
            </button>
        </form>
    );
};

export default SendInviteForm;