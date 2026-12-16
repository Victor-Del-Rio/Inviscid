
import { useState } from "react";

function Notifications({ notifications }) {
    const [showNotifications, setShowNotifications] = useState(false);

    return (
        <div>
            <button onClick={() => setShowNotifications(!showNotifications)}>
                Notifications ({notifications.length})
            </button>

            {showNotifications && (
                <div>
                    <h3>Pending Invitations</h3>

                    {notifications.length === 0 ? (
                        <p>No pending invitations.</p>
                    ) : (
                        <ul>
                            {notifications.map((invite) => (
                                <li key={invite._id}>
                                    {invite.orgName} - {invite.role}
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            )}
        </div>
    );
}

export default Notifications;
