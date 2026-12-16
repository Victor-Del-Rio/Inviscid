import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

const OrgMonitors = ({ orgId }) => {
    const [monitors, setMonitors] = useState([]);
    const [name, setName] = useState("");
    const [url, setUrl] = useState("");
    const [error, setError] = useState(null);
    const [loading, setLoading] = useState(true);
    const [creating, setCreating] = useState(false);
    const [createError, setCreateError] = useState(null);
    const [deletingId, setDeletingId] = useState(null);
    const [actionError, setActionError] = useState(null);

    const navigate = useNavigate();

    useEffect(() => {
        if (!orgId) return;

        const fetchMonitors = async () => {
            setLoading(true);
            setError(null);
            try {
                const response = await fetch(`/api/orgs/${orgId}/monitors`);
                const data = await response.json();
                if (!response.ok) {
                    console.log("Org monitors error:", data);
                    throw data.error || "Failed to fetch organization monitors";
                }

                const monitorList = Array.isArray(data) ? data : data.data;
                if (!Array.isArray(monitorList)) {
                    throw "Invalid monitor results received";
                }

                setMonitors(monitorList);
            } catch (err) {
                setError(err);
            } finally {
                setLoading(false);
            }
        };

        fetchMonitors();
    }, [orgId]);

    const handleCreateMonitor = async (e) => {
        e.preventDefault();
        setCreating(true);
        setCreateError(null);
        setActionError(null);

        try {
            const response = await fetch(`/api/orgs/${orgId}/monitors`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    name: name.trim(),
                    url: url.trim()
                })
            });

            const data = await response.json();
            if (!response.ok) {
                console.log("Create monitor error:", data);
                throw data.error || "Failed to create monitor";
            }

            const createdMonitor = data.data || data;
            if (createdMonitor && typeof createdMonitor === "object") {
                setMonitors((prev) => [...prev, createdMonitor]);
            }

            setName("");
            setUrl("");
        } catch (err) {
            setCreateError(err);
        } finally {
            setCreating(false);
        }
    };

    const handleDeleteMonitor = async (monitorId) => {
        setDeletingId(monitorId);
        setActionError(null);

        try {
            const response = await fetch(`/api/orgs/${orgId}/monitors/${monitorId}`, {
                method: "DELETE"
            });

            const data = await response.json();
            if (!response.ok) {
                console.log("Delete monitor error:", data);
                throw data.error || "Failed to delete monitor";
            }

            setMonitors((prev) => prev.filter((monitor) => monitor._id !== monitorId));
        } catch (err) {
            setActionError(err);
        } finally {
            setDeletingId(null);
        }
    };

    if (loading) return <p>Loading monitors...</p>;
    if (error) return <p>Error: {error}</p>;

    return (
        <div>
            <h3>Monitors</h3>

            <form onSubmit={handleCreateMonitor}>
                <h4>Create Monitor</h4>
                <div>
                    <label htmlFor="monitor-name-input">Name</label>
                    <input
                        id="monitor-name-input"
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Monitor name"
                    />
                </div>
                <div>
                    <label htmlFor="monitor-url-input">URL</label>
                    <input
                        id="monitor-url-input"
                        type="url"
                        value={url}
                        onChange={(e) => setUrl(e.target.value)}
                        placeholder="https://example.com"
                    />
                </div>
                {createError && <p>Error: {createError}</p>}
                <button type="submit" disabled={creating}>
                    {creating ? "Creating..." : "Create Monitor"}
                </button>
            </form>

            {actionError && <p>Error: {actionError}</p>}

            {monitors.length === 0 ? (
                <p>No monitors available.</p>
            ) : (
                <ul>
                    {monitors.map((monitor) => (
                        <li key={monitor._id}>
                            <button onClick={() => navigate(`/orgs/${orgId}/monitors/${monitor._id}`)}>
                                {monitor.name}
                            </button>
                            {" "}
                            <span>({monitor.enabled === false ? "Disabled" : "Enabled"})</span>
                            {monitor.url && <span> - {monitor.url}</span>}
                            {" "}
                            <button
                                type="button"
                                onClick={() => handleDeleteMonitor(monitor._id)}
                                disabled={deletingId === monitor._id}
                            >
                                {deletingId === monitor._id ? "Deleting..." : "Delete"}
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
};

export default OrgMonitors;