
import { useEffect, useState } from "react";

const MonitorSummary = ({ orgId, monitorId, isAuthed, isPublicFacing }) => {
    const [summary, setSummary] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const fetchSummary = async () => {
            try {
                setLoading(true);
                setError(null);

                const endpoint = (isAuthed && !isPublicFacing)
                    ? `/api/orgs/${orgId}/monitors/${monitorId}/summary`
                    : `/api/public/orgs/${orgId}/monitors/${monitorId}/summary`;

                const response = await fetch(endpoint);
                if (!response.ok) { throw "Failed to fetch monitor summary"; }

                const data = await response.json();
                setSummary(data);
            } catch (err) {
                setError(err);
            } finally { setLoading(false); }
        };

        fetchSummary();
    }, [orgId, monitorId, isAuthed, isPublicFacing]);

    if (loading) return <p className="text-[#67e8f9]">Loading monitor summary...</p>;
    if (error) return <p className="text-[#F78672]">Error: {error}</p>;
    if (!summary) return <p className="text-gray-400">No monitor summary available.</p>;

    return (
        <div className="flex flex-col gap-[16px] text-left">
            <h2 className="text-xl font-bold text-[#67e8f9]">Monitor Summary</h2>

            <div className="flex flex-col gap-[12px] rounded-lg border border-gray-700 bg-[#0b1220] p-4">
                <div className="flex flex-col gap-[4px] sm:flex-row sm:items-center sm:justify-between">
                    <span className="text-sm font-semibold text-[#67e8f9]">Current Status</span>
                    <span className="font-semibold text-[#f1f5f9]">{summary.status ?? "N/A"}</span>
                </div>
                <div className="flex flex-col gap-[4px] border-t border-gray-700 pt-3 sm:flex-row sm:items-center sm:justify-between">
                    <span className="text-sm font-semibold text-[#67e8f9]">Response Time</span>
                    <span className="text-[#f1f5f9]">{summary.responseTimeMs ?? "N/A"} ms</span>
                </div>
                <div className="flex flex-col gap-[4px] border-t border-gray-700 pt-3 sm:flex-row sm:items-center sm:justify-between">
                    <span className="text-sm font-semibold text-[#67e8f9]">Last Checked</span>
                    <span className="text-[#f1f5f9]">{summary.lastCheckedAt ? new Date(summary.lastCheckedAt).toLocaleString() : "N/A"}</span>
                </div>
            </div>

            <div className="flex flex-col gap-[12px] rounded-lg border border-gray-700 bg-[#0b1220] p-4">
                <h3 className="text-base font-semibold text-[#67e8f9]">Uptime</h3>
                <div className="flex flex-col gap-[4px]">
                    <span className="text-sm text-gray-400">Uptime Percentage</span>
                    <span className="text-3xl font-bold text-[#f1f5f9]">{summary.uptime?.percent ?? "N/A"}%</span>
                </div>
                <div className="flex flex-col gap-[10px]">
                    <div className="flex items-center justify-between border-t border-gray-700 pt-3">
                        <span className="text-sm font-medium text-[#67e8f9]">Window</span>
                        <span className="text-[#f1f5f9]">{summary.uptime?.window ?? "N/A"}</span>
                    </div>
                    <div className="flex items-center justify-between border-t border-gray-700 pt-3">
                        <span className="text-sm font-medium text-[#67e8f9]">Samples</span>
                        <span className="text-[#f1f5f9]">{summary.uptime?.sampleCount ?? 0}</span>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default MonitorSummary;
