
import { useEffect, useState } from "react";
import OrgMembersUpd from "./OrgMembersUpd";

const ROLE_RANKINGS = {
    owner: 3,
    admin: 2,
    member: 1
};

const OrgMembers = ({
    orgId,
    initialMembers = [],
    currentUid,
    currentRole,
    onMembersSync
}) => {
    const [members, setMembers] = useState(initialMembers);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        setMembers(Array.isArray(initialMembers) ? initialMembers : []);
    }, [initialMembers]);

    useEffect(() => {
        if (!orgId) return;

        const fetchMembers = async () => {
            setLoading(true);
            setError(null);
            try {
                const response = await fetch(`/api/orgs/${orgId}/members`);
                const data = await response.json();
                if (!response.ok) {
                    console.log("Org members error:", data);
                    throw data.error || "Failed to fetch organization members";
                }

                const memberList = Array.isArray(data.members)
                    ? data.members
                    : Array.isArray(data)
                        ? data
                        : data.data;

                if (!Array.isArray(memberList)) {
                    throw "Invalid members list received";
                }

                setMembers(memberList);
                if (onMembersSync) {
                    onMembersSync(memberList);
                }
            } catch (err) {
                setError(err);
            } finally {
                setLoading(false);
            }
        };

        fetchMembers();
    }, [orgId]);

    const handleRoleChanged = (uid, nextRole) => {
        const updated = members.map((m) => (m.uid === uid ? { ...m, role: nextRole } : m));
        setMembers(updated);
        if (onMembersSync) {
            onMembersSync(updated);
        }
    };

    const handleMemberRemoved = (uid) => {
        const updated = members.filter((m) => m.uid !== uid);
        setMembers(updated);
        if (onMembersSync) {
            onMembersSync(updated);
        }
    };

    const sortedMembers = [...members].sort(
        (a, b) => (ROLE_RANKINGS[b.role] || 0) - (ROLE_RANKINGS[a.role] || 0)
    );

    if (loading) return <p className="text-left text-gray-400">Loading members...</p>;
    if (error) return <p className="text-left text-[#F78672]">Error: {error}</p>;

    return (
        <div className="text-left">
            <h3 className="mb-3 text-xl font-bold text-[#67e8f9]">
                Members ({members.length})
            </h3>

            {members.length === 0 ? (
                <p className="text-gray-400">No members found.</p>
            ) : (
                <ul className="flex flex-col gap-3">
                    {sortedMembers.map((member) => (
                        <OrgMembersUpd
                            key={member.uid}
                            orgId={orgId}
                            member={member}
                            currentUid={currentUid}
                            currentRole={currentRole}
                            onMemberRoleChanged={handleRoleChanged}
                            onMemberRemoved={handleMemberRemoved}
                        />
                    ))}
                </ul>
            )}
        </div>
    );
};

export default OrgMembers;
