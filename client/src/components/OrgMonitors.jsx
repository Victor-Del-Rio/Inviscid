import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

const OrgMonitors = ({ orgId, isAdmin }) => {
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

    if (loading) return <p className="text-[#67e8f9]">Loading monitors...</p>;
    if (error) return <p className="text-[#F78672]">Error: {error}</p>;

    return (
        <div className="text-left">
            <h3 className="mb-4 text-xl font-bold text-[#67e8f9]">Monitors</h3>

            {isAdmin && (
                <form onSubmit={handleCreateMonitor} className="mb-6 flex flex-col gap-4 rounded-lg border border-gray-700 bg-[#0b1220] p-4">
                    <h4 className="font-bold text-[#f1f5f9]">Create Monitor</h4>

                    <div className="flex flex-col gap-1">
                        <label htmlFor="monitor-name-input" className="text-sm font-semibold text-[#f1f5f9]">
                            Name
                        </label>
                        <input
                            id="monitor-name-input"
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="Monitor name"
                            required
                            className="rounded-md border border-gray-600 bg-[#0f1a2f] p-2 text-[#f1f5f9] placeholder:text-gray-400 focus:border-[#67e8f9] focus:outline-none"
                        />
                    </div>

                    <div className="flex flex-col gap-1">
                        <label htmlFor="monitor-url-input" className="text-sm font-semibold text-[#f1f5f9]">
                            URL
                        </label>
                        <input
                            id="monitor-url-input"
                            type="url"
                            value={url}
                            onChange={(e) => setUrl(e.target.value)}
                            placeholder="https://example.com"
                            required
                            className="rounded-md border border-gray-600 bg-[#0f1a2f] p-2 text-[#f1f5f9] placeholder:text-gray-400 focus:border-[#67e8f9] focus:outline-none"
                        />
                    </div>

                    {createError && <p className="text-sm text-[#F78672]">Error: {createError}</p>}

                    <button
                        type="submit"
                        disabled={creating}
                        className="w-fit rounded-md border border-gray-600 bg-[#0f1a2f] px-4 py-2 font-bold text-[#67e8f9] hover:bg-[#243047] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {creating ? "Creating..." : "Create Monitor"}
                    </button>
                </form>
            )}

            {actionError && <p className="mb-3 text-sm text-[#F78672]">Error: {actionError}</p>}

            {monitors.length === 0 ? (
                <p className="text-gray-400">No monitors available.</p>
            ) : (
                <ul className="flex flex-col gap-3">
                    {monitors.map((monitor) => (
                        <li key={monitor._id} className="flex flex-col gap-2 border-b border-gray-700 pb-3 last:border-b-0 sm:flex-row sm:items-center sm:justify-between">
                            <div className="flex min-w-0 flex-col gap-1">
                                <button
                                    type="button"
                                    onClick={() => navigate(`/orgs/${orgId}/monitors/${monitor._id}`)}
                                    className="w-fit rounded-sm text-left font-semibold text-white bg-[#243047] hover:text-white">
                                    {monitor.name}
                                </button>
                                <span className="text-sm text-gray-400">
                                    {monitor.enabled === false ? "Disabled" : "Enabled"}
                                </span>
                                {monitor.url && (
                                    <span className="break-all text-sm text-gray-400">{monitor.url}</span>
                                )}
                            </div>

                            {isAdmin && (
                                <button
                                    type="button"
                                    onClick={() => handleDeleteMonitor(monitor._id)}
                                    disabled={deletingId === monitor._id}
                                    className="w-fit rounded-md border border-red-700 bg-[#5C0F06] px-3 py-1.5 font-semibold text-[#F78672] hover:bg-red-950 disabled:cursor-not-allowed disabled:opacity-50">
                                    {deletingId === monitor._id ? "Deleting..." : "Delete"}
                                </button>
                            )}
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
};

export default OrgMonitors;