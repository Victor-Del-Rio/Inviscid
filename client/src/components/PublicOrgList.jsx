
import { useEffect, useState } from "react";

const PublicOrgList = ({ onSelectOrg }) => {
    const [orgList, setOrgList] = useState([]);
    const [search, setSearch] = useState("");
    const [monitorSearch, setMonitorSearch] = useState("");
    const [showMonitorFilter, setShowMonitorFilter] = useState(false);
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

                const orgsWithMonitors = await Promise.all(
                    orgs.map(async (org) => {
                        const monitorResponse = await fetch(`/api/public/orgs/${org._id}/monitors`);

                        if (!monitorResponse.ok) {
                            throw "Failed to fetch organization monitors";
                        }

                        const monitorData = await monitorResponse.json();
                        const monitors = Array.isArray(monitorData) ? monitorData : monitorData.data;

                        if (!Array.isArray(monitors)) {
                            throw "Invalid monitor results received";
                        }

                        return { ...org, monitors };
                    })
                );

                setOrgList(orgsWithMonitors);
            } catch (err) {
                setError(err);
            } finally { setLoading(false); }
        };

        fetchOrgs();
    }, []);

    const filteredOrgs = orgList.filter((org) => {
        const matchesOrg = org.name.toLowerCase().includes(search.trim().toLowerCase());

        const matchingMonitors = org.monitors.filter((monitor) =>
            monitor.name.toLowerCase().includes(monitorSearch.trim().toLowerCase())
        );

        const matchesMonitor = monitorSearch.trim() === "" || matchingMonitors.length > 0;

        return matchesOrg && matchesMonitor;
    });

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
            <button onClick={() => setShowMonitorFilter(!showMonitorFilter)}>
                {showMonitorFilter ? "Remove Monitor Filter" : "Add Monitor Filter"}
            </button>
            {showMonitorFilter && (
                <input
                    type="text"
                    placeholder="Filter by monitor name..."
                    value={monitorSearch}
                    onChange={(e) => setMonitorSearch(e.target.value)}/>
            )}
            {filteredOrgs.length === 0 ? ( <p>No organizations match your search.</p> ) : (
                <ul>
                    {filteredOrgs.map((org) => {
                        const matchingMonitors = org.monitors.filter((monitor) =>
                            monitor.name.toLowerCase().includes(monitorSearch.trim().toLowerCase())
                        );

                        return (
                            <li key={org._id}>
                                <button onClick={() => onSelectOrg(org)}>
                                    {org.name}
                                </button>

                                {showMonitorFilter && monitorSearch.trim() !== "" && (
                                    <ul>
                                        {matchingMonitors.map((monitor) => (
                                            <li key={monitor._id}>
                                                Matching monitor: {monitor.name}
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </li>
                        );
                    })}
                </ul>
            )}
        </div>
    );
};

export default PublicOrgList;
