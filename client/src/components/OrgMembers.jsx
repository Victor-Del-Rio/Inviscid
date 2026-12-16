import { useEffect, useState } from "react";
import OrgMembersUpd from "./OrgMembersUpd";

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

    if (loading) return <p>Loading members...</p>;
    if (error) return <p>Error: {error}</p>;

    return (
        <div>
            <h3>Members ({members.length})</h3>
            {members.length === 0 ? (
                <p>No members found.</p>
            ) : (
                <ul>
                    {members.map((member) => (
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