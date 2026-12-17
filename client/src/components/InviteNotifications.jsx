import { useState } from "react";

function InviteNotifications({ notifications, onAccept, onDecline, disabled }) {
  const [showNotifications, setShowNotifications] = useState(false);

  return (
    <div className="flex flex-col items-center gap-[15px]">
      <button
        onClick={() => setShowNotifications(!showNotifications)}
        className="rounded-md border border-[gray] bg-[#0f1a2f] p-2 font-bold text-[#67e8f9] hover:bg-[#243047]"
      >
        Invite Notifications ({notifications.length})
      </button>
      {showNotifications && (
        <div className="box-border w-full rounded-lg border border-[gray] bg-[#111f3d] p-[20px]">
          <h3 className="mt-0 text-[#67e8f9]">Pending Invitations</h3>{" "}
          {notifications.length === 0 ? (
            <p className="m-0 text-[#cbd5e1]">No pending invitations.</p>
          ) : (
            <ul className="flex flex-col list-none gap-[15px] p-0 m-0">
              {notifications.map((invite) => (
                <li
                  className="rounded-lg bg-[#0b1220] p-[15px]"
                  key={invite._id}
                >
                  <p className="mt-0 font-bold">
                    {invite.orgName} - {invite.role}
                  </p>
                  <button
                    onClick={() => onAccept(invite)}
                    className="mr-[10px] rounded-lg border border-[gray] bg-[#67e8f9] p-[8px] font-bold text-[#2c2b2b] hover:bg-[#5cd0df] disabled:opacity-50"
                    disabled={disabled}
                  >
                    {" "}
                    Accept{" "}
                  </button>
                  <button
                    onClick={() => onDecline(invite)}
                    disabled={disabled}
                    className="rounded-lg border border-[gray] bg-[#5C0F06] p-[8px] font-bold text-[#F78672] hover:bg-[#76180d] disabled:opacity-50"
                  >
                    {" "}
                    Decline{" "}
                  </button>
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
