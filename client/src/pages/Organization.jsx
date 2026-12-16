import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import NotificationConfig from "../components/NotificationConfig";

const Organization = () => {
    const { orgId } = useParams();
    const [org, setOrg] = useState(null);
    const [monitors, setMonitors] = useState([]);
    const [error, setError] = useState(null);
    const [loading, setLoading] = useState(true);

    const navigate = useNavigate();

    useEffect(() => {
        if (!orgId) return;

        const fetchOrgDetails = async () => {
            try {
                setLoading(true);
                setError(null);

                const [orgResponse, monitorsResponse, notificationsResponse] = await Promise.all([
                    fetch(`/api/orgs/${orgId}`),
                    fetch(`/api/orgs/${orgId}/monitors`)
				]);

                const orgData = await orgResponse.json();
                if (!orgResponse.ok) {
                    console.log("Organization error:", orgData);
                    throw orgData.error || "Failed to fetch organization";
                }

                const monitorsData = await monitorsResponse.json();
                if (!monitorsResponse.ok) {
                    console.log("Org monitors error:", monitorsData);
                    throw monitorsData.error || "Failed to fetch organization monitors";
                }

                const resolvedOrg = orgData.org || orgData.data || orgData;
                if (!resolvedOrg || typeof resolvedOrg !== "object") {
                    throw "Invalid organization data received";
                }

                const monitorList = Array.isArray(monitorsData) ? monitorsData : monitorsData.data;
                if (!Array.isArray(monitorList)) {
                    throw "Invalid monitor results received";
                }

                setOrg(resolvedOrg);
                setMonitors(monitorList);
            } catch (err) {
                setError(err);
            } finally {
                setLoading(false);
            }
        };

        fetchOrgDetails();
    }, [orgId]);

    if (loading) return <p>Loading organization...</p>;
    if (error) return <p>Error: {error}</p>;
    if (!org) return <p>Organization not found.</p>;

    const memberCount = Array.isArray(org.members) ? org.members.length : 0;

    return (
        <div>
            <h2>{org.name}</h2>
            <p>Member Count: {memberCount}</p>
            <p>Visibility: {org.isPublic ? "Public" : "Private"}</p>
            <p>Personal Organization: {org.personal ? "Yes" : "No"}</p>

            {<NotificationConfig orgId={orgId}/>}

            <h3>Monitors</h3>
            {monitors.length === 0 ? (
                <p>No monitors available.</p>
            ) : (
                <ul>
                    {monitors.map((monitor) => (
                        <li key={monitor._id}>
                            <button onClick={() => navigate(`/org/${orgId}/monitors/${monitor._id}`)}>
                                {monitor.name}
                            </button>
                            {" "}
                            <span>({monitor.enabled === false ? "Disabled" : "Enabled"})</span>
                            {monitor.url && <span> - {monitor.url}</span>}
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
};

export default Organization;