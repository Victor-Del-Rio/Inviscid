import { useEffect, useState } from "react";
import SendInviteForm from "./SendInviteForm";
import PendingInvitesList from "./PendingInvitesList";

const OrgInvites = ({ orgId, isPersonal = false }) => {
    const [invites, setInvites] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        if (!orgId || isPersonal) {
            setLoading(false);
            return;
        }

        const fetchInvites = async () => {
            setLoading(true);
            setError(null);
            try {
                const response = await fetch(`/api/orgs/${orgId}/invites`);
                const data = await response.json();
                if (!response.ok) {
                    console.log("Org invites error:", data);
                    throw data.error || "Failed to fetch organization invites";
                }

                const inviteList = Array.isArray(data) ? data : data.data;
                if (!Array.isArray(inviteList)) {
                    throw "Invalid invite results received";
                }

                setInvites(inviteList);
            } catch (err) {
                setError(err);
            } finally {
                setLoading(false);
            }
        };

        fetchInvites();
    }, [orgId, isPersonal]);

    const handleInviteCreated = (createdInvite) => {
        setInvites((prev) => [...prev, createdInvite]);
    };

    const handleInviteRevoked = (inviteId) => {
        setInvites((prev) => prev.filter((invite) => invite._id !== inviteId));
    };

    if (isPersonal) {
        return (
            <div className="flex flex-col gap-[12px] text-left">
                <h3 className="text-lg font-semibold text-[#67e8f9]">Invites</h3>
                <p className="text-[#f1f5f9]">Invites are not available for personal organizations.</p>
            </div>
        );
    }

    if (loading) return <p className="text-[#67e8f9]">Loading invites...</p>;
    if (error) return <p className="text-[#F78672]">Error: {error}</p>;

    return (
        <div className="flex flex-col gap-[20px] text-left">
            <h3 className="text-lg font-semibold text-[#67e8f9]">Invites</h3>
            <SendInviteForm orgId={orgId} onInviteCreated={handleInviteCreated} />
            <PendingInvitesList
                orgId={orgId}
                invites={invites}
                onInviteRevoked={handleInviteRevoked} />
        </div>
    );
};

export default OrgInvites;