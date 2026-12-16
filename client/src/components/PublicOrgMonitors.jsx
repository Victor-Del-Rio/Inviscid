import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

const PublicOrgMonitors = ({ orgId, orgName, onBack }) => {
    const [monitors, setMonitors] = useState([]);
    const [error, setError] = useState(null);
    const [loading, setLoading] = useState(true);
    
    const navigate = useNavigate();

    useEffect(() => {
        const fetchMonitors = async () => {
            try {
                setLoading(true);
                setError(null);

                const response = await fetch(`/api/public/orgs/${orgId}/monitors`);
                // if (!response.ok) { throw "Failed to fetch organization monitors"; }

                const data = await response.json();
                if (!response.ok) {
                    console.log("Public monitors error:", data);
                    throw data.error || "Failed to fetch organization monitors";
                }
                const monitorList = Array.isArray(data) ? data : data.data;
                if (!Array.isArray(monitorList)) { throw "Invalid monitor results received"; }

                setMonitors(monitorList);
            } catch (err) {
                setError(err);
            } finally { setLoading(false); }
        };

        fetchMonitors();
    }, [orgId]);

    if (loading) return <p>Loading monitors...</p>;
    if (error) return <p>Error: {error}</p>;

    return (
        <div>
            <button onClick={onBack}>Back to Organizations</button>

            <h2>{orgName} Monitors</h2>

            {monitors.length === 0 ? ( <p>No public monitors available.</p> ) : (
                <ul>
                    {monitors.map((monitor) => (
                        <li key={monitor._id}>
                            <button onClick={() => navigate(`/public/orgs/${orgId}/monitors/${monitor._id}`)}>
                                {monitor.name}
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
};

export default PublicOrgMonitors;
