
import GetWeekReport from "./GetWeekReport";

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
                                        <h4><a href={`/orgs/${org._id}/monitors/${monitor._id}`}>{monitor.name}</a></h4>

                                        {monitor.summaryError ? (
                                            <p>{String(monitor.summaryError)}</p>
                                        ) : monitor.summary ? (
                                            <div>
                                                <p>
                                                    Status: {monitor.summary.status}
                                                </p>
                                                <p>
                                                    Last Checked: {monitor.summary.lastCheckedAt
                                                        ? new Date(monitor.summary.lastCheckedAt).toLocaleString()
                                                        : "Unavailable"}
                                                </p>
                                                <p>
                                                    Response Time: {monitor.summary.responseTimeMs != null
                                                        ? `${monitor.summary.responseTimeMs} ms`
                                                        : "Unavailable"}
                                                </p>
                                                <p>
                                                    Uptime: {monitor.summary.uptime?.percent != null
                                                        ? `${monitor.summary.uptime.percent}%`
                                                        : "Unavailable"}
                                                </p>
                                                <p>
                                                    Uptime Window: {monitor.summary.uptime?.window ?? "Unavailable"}
                                                </p>
                                                <p>
                                                    Sample Count: {monitor.summary.uptime?.sampleCount ?? "Unavailable"}
                                                </p>
                                            </div>
                                        ) : (
                                            <p>Monitor summary unavailable.</p>
                                        )}
                                    </li>
                                ))}
                            </ul>
                        )}

                        <GetWeekReport orgId={org._id} />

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
