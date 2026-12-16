
import { useState } from "react";

function InviteNotifications({ notifications, onAccept, onDecline, disabled }) {
    const [showNotifications, setShowNotifications] = useState(false);

    return (
        <div>
            <button onClick={() => setShowNotifications(!showNotifications)}>
                Invite Notifications ({notifications.length})
            </button>

            {showNotifications && (
                <div>
                    <h3>Pending Invitations</h3>

                    {notifications.length === 0 ? ( <p>No pending invitations.</p> ) : (
                        <ul>
                            {notifications.map((invite) => (
                                <li key={invite._id}>
                                    <p>{invite.orgName} - {invite.role}</p>
                                    <button onClick={() => onAccept(invite)} disabled={disabled}> Accept </button>
                                    <button onClick={() => onDecline(invite)} disabled={disabled}> Decline </button>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            )}
        </div>
    );
}

export default InviteNotifications;
