
import { useEffect, useState } from "react";

const MonitorMetaData = ({ orgId, monitorId, isAuthed, isPublicFacing }) => {
    const [org, setOrg] = useState(null);
    const [monitor, setMonitor] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const fetchMetaData = async () => {
            try {
                setLoading(true);
                setError(null);

                if (isAuthed && !isPublicFacing) {
                    const [orgResponse, monitorResponse] = await Promise.all([
                        fetch(`/api/orgs/${orgId}`),
                        fetch(`/api/orgs/${orgId}/monitors/${monitorId}`)
                    ]);

                    if (!orgResponse.ok || !monitorResponse.ok) {
                        throw "Failed to fetch monitor metadata";
                    }

                    const orgData = await orgResponse.json();
                    const monitorData = await monitorResponse.json();

                    setOrg(orgData.org);
                    setMonitor(monitorData);
                } else {
                    const [orgResponse, monitorResponse] = await Promise.all([
                        fetch("/api/public/orgs"),
                        fetch(`/api/public/orgs/${orgId}/monitors`)
                    ]);

                    if (!orgResponse.ok || !monitorResponse.ok) {
                        throw "Failed to fetch public monitor metadata";
                    }

                    const orgData = await orgResponse.json();
                    const monitorData = await monitorResponse.json();

                    const orgs = Array.isArray(orgData) ? orgData : orgData.data;
                    const monitors = Array.isArray(monitorData) ? monitorData : monitorData.data;

                    if (!Array.isArray(orgs) || !Array.isArray(monitors)) {
                        throw "Invalid monitor metadata received";
                    }

                    setOrg(orgs.find((org) => org._id === orgId));
                    setMonitor(monitors.find((monitor) => monitor._id === monitorId));
                }
            } catch (err) {
                setError(err);
            } finally { setLoading(false); }
        };

        fetchMetaData();
    }, [orgId, monitorId, isAuthed, isPublicFacing]);

    if (loading) return <p className="text-[#67e8f9]">Loading monitor metadata...</p>;
    if (error) return <p className="text-[#F78672]">Error: {error}</p>;
    if (!org || !monitor) return <p className="text-gray-400">Monitor metadata unavailable.</p>;

    return (
        <div className="flex flex-col gap-[16px] text-left">
            <h2 className="text-xl font-bold text-[#67e8f9]">Monitor Information</h2>
            <div className="flex flex-col gap-[12px] rounded-lg border border-gray-700 bg-[#0b1220] p-4">
                <div className="flex flex-col gap-[12px]">
                    <div className="flex flex-col gap-[4px] border-b border-gray-700 pb-3 sm:flex-row sm:items-center sm:justify-between">
                        <span className="text-sm font-semibold text-[#67e8f9]">Organization</span>
                        <span className="text-[#f1f5f9]">{org.name}</span>
                    </div>
                    <div className="flex flex-col gap-[4px] border-b border-gray-700 pb-3 sm:flex-row sm:items-center sm:justify-between">
                        <span className="text-sm font-semibold text-[#67e8f9]">Monitor</span>
                        <span className="text-[#f1f5f9]">{monitor.name}</span>
                    </div>
                    <div className="flex flex-col gap-[4px] sm:flex-row sm:items-start sm:justify-between">
                        <span className="text-sm font-semibold text-[#67e8f9]">URL</span>
                        <span className="break-all text-[#f1f5f9] sm:max-w-[75%] sm:text-right">{monitor.url ?? "Not available in public view"}</span>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default MonitorMetaData;
