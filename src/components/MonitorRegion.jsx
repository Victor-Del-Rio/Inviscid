import { useEffect, useState } from "react";

const MonitorRegion = ({ monitorId, placeholder=undefined }) => {
    const [regions, setRegions] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const fetchRegions = async () => {
            try {
                setLoading(true);
                setError(null);
                if (placeholder) {
                    setRegions(placeholder.regions);
                    return;
                }

                const response = await fetch(`/api/monitors/${monitorId}/regions`);

                if (!response.ok) {
                    throw "Failed to fetch region results";
                }

                const data = await response.json();
                if (!data.regions) {
                    throw `Regions was not found within fetch results.`
                }
                setRegions(data.regions);
            } catch (err) {
                setError(err);
            } finally {
                setLoading(false);
            }
        };

        fetchRegions();
    }, [monitorId]);

    if (loading) return <p>Loading monitor region results...</p>;
    if (error) return <p>Error: {error}</p>;
    if (!regions) return <p>No monitor region results available.</p>;

    return (
        <div>
            <h2>Regions Info</h2>
            {regions.map((region, i) => {
                return (
                    <div key={region.region}>
                        <h3>Region: {region.region}</h3>
                        <ul>
                            <li>Status: {region.status}</li>
                            <li>Last Checked: {region.lastCheckedAt ? 
                                new Date(region.lastCheckedAt).toLocaleString() : "N/A"}</li>
                            <li>Response Time: {region.responseTimeMs != null ? 
                                `${region.responseTimeMs} ms` : "N/A"}</li>
                        </ul>
                    </div>
                )
            })} 
        </div>
    );
};

export default MonitorRegion;
