import IncidentList from './IncidentList.jsx';

const OrganizationList = ({ orgList, onDelete, disabled }) => {
    return (
        <div>
            <h2>Your Organizations</h2>

            {orgList.length === 0 ? (
                <p>No organizations yet!.</p>
            ) : (
                orgList.map((org) => (
                    <section key={org._id}>
                        <h3><a href={`/org/${org._id}`}>{org.name}</a></h3>

                        {org.monitors.length === 0 ? (
                            <p>No monitors in this organization.</p>
                        ) : (
                            <ul>
                                {org.monitors.map((monitor) => (
                                    <li key={monitor._id}>
                                        <h4>{monitor.name}</h4>

                                        {monitor.summaryError ? (
                                            <p>{String(monitor.summaryError)}</p>
                                        ) : (
                                            <pre>
                                                {JSON.stringify(monitor.summary, null, 2)}
                                            </pre>
                                        )}
                                    </li>
                                ))}
                            </ul>
                        )}

                        <IncidentList orgId={org._id} />

                        {org.personal === false && org.role === "owner" && (
                            <button
                                onClick={() => onDelete(org)}
                                disabled={disabled}>
                                Delete Organization
                            </button>
                        )}
                    </section>
                ))
            )}
        </div>
    );
}

export default OrganizationList;
