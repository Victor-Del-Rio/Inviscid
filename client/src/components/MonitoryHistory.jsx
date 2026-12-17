
import { useEffect, useState, useContext } from "react";
import MonitorChartHistory from "./MonitorChartHistory";

const MonitoryHistory = ({ orgId, monitorId, isAuthed, isPublicFacing }) => {
    const [history, setHistory] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const fetchHistory = async () => {
            try {
                setLoading(true);
                setError(null);

                console.log(`Is user authed?: ${isAuthed}`)
                const endpoint = (isAuthed && !isPublicFacing)
                    ? `/api/orgs/${orgId}/monitors/${monitorId}/history`
                    : `/api/public/orgs/${orgId}/monitors/${monitorId}/history`;

                const response = await fetch(endpoint);
                if (!response.ok) { throw "Failed to fetch monitor history"; }

                const data = await response.json();
                if (!data.points) { throw "No charting points within response"; }

                setHistory(data);
            } catch (err) {
                setError(err);
            } finally { setLoading(false); }
        };

        fetchHistory();
    }, [orgId, monitorId, isAuthed, isPublicFacing]);

    if (loading) return <p className="text-[#67e8f9]">Loading monitor history...</p>;
    if (error) return <p className="text-[#F78672]">Error: {error}</p>;
    if (!history) return <p className="text-gray-400">No monitor history available.</p>;

    return (
        <div className="flex flex-col gap-[16px] text-left">
            <h2 className="text-xl font-bold text-[#67e8f9]">History</h2>

            <div className="flex flex-col gap-[12px] rounded-lg border border-gray-700 bg-[#0b1220] p-4">
                <div className="flex flex-col gap-[4px] sm:flex-row sm:items-center sm:justify-between">
                    <span className="text-sm font-semibold text-[#67e8f9]">Region</span>
                    <span className="text-[#f1f5f9]">{history.region}</span>
                </div>
            </div>

            <div className="min-w-0 rounded-lg border border-gray-700 bg-[#0b1220] p-4">
                <MonitorChartHistory points={history.points} />
            </div>
        </div>
    );
};

export default MonitoryHistory;
