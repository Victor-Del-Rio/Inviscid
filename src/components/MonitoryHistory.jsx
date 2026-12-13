import { useEffect, useState } from "react";
import MonitorChartHistory from "./MonitorChartHistory";

const MonitoryHistory = ({ monitorId, placeholder=undefined }) => {
    const [history, setHistory] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const fetchHistory = async () => {
            try {
                setLoading(true);
                setError(null);

                if (placeholder) {
                    setHistory(placeholder);
                    return;
                }

                const response = await fetch(`/api/monitors/${monitorId}/history`);

                if (!response.ok) {
                    throw "Failed to fetch monitor history";
                }

                const data = await response.json();
                if (!data.points) {
                    throw `No charting points within response`;
                }
                setHistory(data);
            } catch (err) {
                setError(err);
            } finally {
                setLoading(false);
            }
        };

        fetchHistory();
    }, [monitorId]);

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
