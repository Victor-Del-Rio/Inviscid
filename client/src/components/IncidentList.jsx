import { useEffect, useState } from 'react';
import {io} from 'socket.io-client';

function IncidentList({orgId}) {
    const [incidents, setIncidents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [message, setMessage] = useState(null);

    useEffect(() => {
        const fetchIncidents = async () => {
            try {
                setError(null);

                const monitorResponse = await fetch(`/api/orgs/${orgId}/monitors`);
                if (!monitorResponse.ok) throw "Failed to fetch org monitors";
                const monitors = await monitorResponse.json();
                const monitorMap = new Map(monitors.map(item => [item._id, item.name]));
                
                const endpoint = `/api/orgs/${orgId}/incidents`;
                const response = await fetch(endpoint);
                if (!response.ok) throw "Failed to fetch org incidents";
                
                let data = await response.json();
                data = data.incidents.map((incident) => ({
                    ...incident,
                    monitorName: monitorMap.get(incident.monitorId)
                }));

                setIncidents(data);
            } catch (err) {
                setError(err);
            } finally {
                setLoading(false);
            }
        };

        fetchIncidents();

        const socket = io();

        socket.on('connect', () => {
            socket.emit('org:join', orgId, (res) => {
                if (res.error) {
                    setError(res.error);
                }
            });
        });

        socket.on('incident:opened', (incident) => {
            setMessage(`${incident.monitorName} is down`);
            fetchIncidents();
        });

        socket.on('incident:resolved', (incident) => {
            setMessage(`${incident.monitorName} is back up`);
            fetchIncidents();
        });

        return () => {
            socket.disconnect();
        }
    }, [orgId]);

    if (loading) return <p>Loading incidents...</p>;
    if (error) return <p>Error: {error}</p>;
    if (incidents.length === 0) return <p>No incidents available.</p>;

    return (
        <div>
            {message && <p>{message}</p>}
            {incidents.map((incident) => (
                <div key={incident.incidentId}>
                    <h2>{incident.monitorName}: {incident.status}</h2>
                    <p>Started At: {new Date(incident.startedAt).toLocaleString()}</p>
                    {incident.resolvedAt && <p>Resolved At: {new Date(incident.resolvedAt).toLocaleString()}</p>}
                </div>            
            ))}
        </div>
    )
}

export default IncidentList;