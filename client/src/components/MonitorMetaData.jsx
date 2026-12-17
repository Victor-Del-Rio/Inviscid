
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

    if (loading) return <p>Loading monitor metadata...</p>;
    if (error) return <p>Error: {error}</p>;
    if (!org || !monitor) return <p>Monitor metadata unavailable.</p>;

    return (
        <div>
            <h2>Monitor Information</h2>
            <p>Organization: {org.name}</p>
            <p>Monitor: {monitor.name}</p>
            <p>URL: {monitor.url ?? "Not available in public view"}</p>
        </div>
    );
};

export default MonitorMetaData;
