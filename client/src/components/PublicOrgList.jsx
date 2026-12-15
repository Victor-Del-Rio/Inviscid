
import { useEffect, useState } from "react";

const PublicOrgList = ({ onSelectOrg }) => {
    const [orgList, setOrgList] = useState([]);
    const [search, setSearch] = useState("");
    const [error, setError] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchOrgs = async () => {
            try {
                setLoading(true);
                setError(null);

                const response = await fetch("/api/public/orgs");

                if (!response.ok) {
                    throw "Failed to fetch public organizations";
                }

                const data = await response.json();
                const orgs = Array.isArray(data) ? data : data.data;

                if (!Array.isArray(orgs)) {
                    throw "Invalid organization results received";
                }

                setOrgList(orgs);
            } catch (err) {
                setError(err);
            } finally { setLoading(false); }
        };

        fetchOrgs();
    }, []);

    const filteredOrgs = orgList.filter((org) =>
        org.name.toLowerCase().includes(search.trim().toLowerCase())
    );

    if (loading) return <p>Loading public organizations...</p>;
    if (error) return <p>Error: {error}</p>;
    if (orgList.length === 0) return <p>No public organizations available.</p>;

    return (
        <div>
            <h2>Public Organizations</h2>

            <input
                type="text"
                placeholder="Search organizations..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
            />

            {filteredOrgs.length === 0 ? (
                <p>No organizations match your search.</p>
            ) : (
                <ul>
                    {filteredOrgs.map((org) => (
                        <li key={org._id}>
                            <button onClick={() => onSelectOrg(org)}>
                                {org.name}
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
};

export default PublicOrgList;
