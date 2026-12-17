import { useEffect, useState } from "react";

const MonitorRegion = ({ orgId, monitorId }) => {
    const [regions, setRegions] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);

    useEffect(() => {
        const fetchRegions = async () => {
            try {
                setLoading(true);
                setError(false);

                const response = await fetch(`/api/orgs/${orgId}/monitors/${monitorId}/regions`);
                if (!response.ok) { throw "Failed to fetch region results"; }

                const data = await response.json();
                if (!Array.isArray(data)) { throw "Invalid region results received"; }

                setRegions(data);
            } catch (err) {
                console.error("Monitor region error:", err);
                setError(true);
            } finally { setLoading(false); }
        };

        fetchRegions();
    }, [orgId, monitorId]);

    if (loading) return <p className="text-[#67e8f9]">Loading monitor region results...</p>;
    if (error) {
        return (
            <div className="flex flex-col gap-[8px] text-left">
                <h3 className="text-lg font-semibold text-[#F78672]">Region: Not Available</h3>
                <p className="text-sm text-gray-400">Region Unavailable For This Monitor</p>
            </div>
        );
    }
    if (!regions || regions.length === 0) return <p className="text-gray-400">No monitor region results available.</p>;

    return (
        <div className="flex flex-col gap-[16px] text-left">
            <h2 className="text-xl font-bold text-[#67e8f9]">Regions Info</h2>
            <div className="flex flex-col gap-[12px]">
                {regions.map((region) => (
                    <div key={region.region} className="flex flex-col gap-[12px] rounded-lg border border-gray-700 bg-[#0b1220] p-4">
                        <h3 className="text-base font-semibold text-[#67e8f9]">Region: {region.region}</h3>
                        <div className="flex flex-col gap-[10px]">
                            <div className="flex flex-col gap-[4px] border-b border-gray-700 pb-2 sm:flex-row sm:items-center sm:justify-between">
                                <span className="text-sm font-medium text-[#67e8f9]">Status</span>
                                <span className="font-medium text-[#f1f5f9]">{region.status}</span>
                            </div>
                            <div className="flex flex-col gap-[4px] border-b border-gray-700 pb-2 sm:flex-row sm:items-center sm:justify-between">
                                <span className="text-sm font-medium text-[#67e8f9]">Last Checked</span>
                                <span className="text-[#f1f5f9]">{region.lastCheckedAt ? new Date(region.lastCheckedAt).toLocaleString() : "N/A"}</span>
                            </div>
                            <div className="flex flex-col gap-[4px] sm:flex-row sm:items-center sm:justify-between">
                                <span className="text-sm font-medium text-[#67e8f9]">Response Time</span>
                                <span className="text-[#f1f5f9]">{region.responseTimeMs != null ? `${region.responseTimeMs} ms` : "N/A"}</span>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default MonitorRegion;