import { useEffect, useState } from "react";

const MonitorSummary = ({ monitorId, placeholder=undefined }) => {
    const [summary, setSummary] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const fetchSummary = async () => {
            try {
                setLoading(true);
                setError(null);
                
                if (placeholder) {
                    setSummary(placeholder);
                    return;
                }

                const response = await fetch(`/api/monitors/${monitorId}/summary`);

                if (!response.ok) {
                    throw "Failed to fetch monitor summary";
                }

                const data = await response.json();
                setSummary(data);
            } catch (err) {
                setError(err);
            } finally {
                setLoading(false);
            }
        };

        fetchSummary();
    }, [monitorId]);

    if (loading) return <p>Loading monitor summary...</p>;
    if (error) return <p>Error: {error}</p>;
    if (!summary) return <p>No monitor summary available.</p>;

    return (
        <div>
            <h2>Monitor Summary</h2>

            <p>Status: {summary.status}</p>
            <p>Response Time: {summary.responseTimeMs ?? "N/A"} ms</p>
            <p>Last Checked: {summary.lastCheckedAt ? new Date(summary.lastCheckedAt).toLocaleString() : "N/A"}</p>

            <h3>Uptime</h3>
            <p>{summary.uptime?.percent ?? "N/A"}%</p>
            <p>Window: {summary.uptime?.window ?? "N/A"}</p>
            <p>Samples: {summary.uptime?.sampleCount ?? 0}</p>
        </div>
    );
};

export default MonitorSummary;
