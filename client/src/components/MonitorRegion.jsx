
import { useEffect, useState } from "react";

const MonitorRegion = ({ orgId, monitorId }) => {
    const [regions, setRegions] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const fetchRegions = async () => {
            try {
                setLoading(true);
                setError(null);

                const response = await fetch(`/api/orgs/${orgId}/monitors/${monitorId}/regions`);
                if (!response.ok) { throw "Failed to fetch region results"; }

                const data = await response.json();
                if (!Array.isArray(data)) { throw "Invalid region results received"; }

                setRegions(data);
            } catch (err) { 
                setError(err || "An unexpected error occurred");
            } finally { setLoading(false); }
        };

        fetchRegions();
    }, [orgId, monitorId]);

    if (loading) return <p>Loading monitor region results...</p>;
    if (error) return <p>Error: {error}</p>;
    if (!regions || regions.length === 0) { return <p>No monitor region results available.</p>; }

    return (
        <div>
            <h2>Regions Info</h2>
            {regions.map((region) => (
                <div key={region.region}>
                    <h3>Region: {region.region}</h3>
                    <ul>
                        <li>Status: {region.status}</li>
                        <li>Last Checked: {region.lastCheckedAt
                                ? new Date(region.lastCheckedAt).toLocaleString()
                                : "N/A"}
                        </li>
                        <li>Response Time: {region.responseTimeMs != null
                                ? `${region.responseTimeMs} ms`
                                : "N/A"}
                        </li>
                    </ul>
                </div>
            ))}
        </div>
    );
};

export default MonitorRegion;
