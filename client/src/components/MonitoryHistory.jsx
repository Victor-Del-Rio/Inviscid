
import { useEffect, useState, useContext } from "react";
import { AuthContext } from "../context/AuthContext";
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

    if (loading) return <p>Loading monitor history...</p>;
    if (error) return <p>Error: {error}</p>;
    if (!history) return <p>No monitor history available.</p>;

    return (
        <div>
            <h2>History</h2>
            <p>Region: {history.region}</p>
            <MonitorChartHistory points={history.points} />
        </div>
    );
};

export default MonitoryHistory;
