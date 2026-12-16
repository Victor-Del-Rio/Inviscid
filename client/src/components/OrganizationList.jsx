import GetWeekReport from "./GetWeekReport";

const OrganizationList = ({ orgList, onDelete, disabled }) => {
  return (
    <div className="flex flex-col gap-[20px]">
      <h2 className="mb-0">Your Organizations</h2>
      {orgList.length === 0 ? (
        <p className="text-[#cbd5e1]">No organizations yet!.</p>
      ) : (
        orgList.map((org) => (
          <section
            className="rounded-lg border border-[gray] bg-[#111f3d] p-[20px]"
            key={org._id}
          >
            {" "}
            <h3 className="mt-0 text-[22px]">
              <a
                className="text-[#67e8f9] no-underline hover:underline wrap-anywhere"
                href={`/org/${org._id}`}
              >
                {org.name}
              </a>
            </h3>
            {org.monitors.length === 0 ? (
              <p className="text-[#cbd5e1]">
                No monitors in this organization.
              </p>
            ) : (
              <ul className="flex flex-col list-none gap-[15px] p-0 m-0">
                {org.monitors.map((monitor) => (
                  <li
                    className="rounded-lg border border-[gray] bg-[#0b1220] p-[15px] text-left"
                    key={monitor._id}
                  >
                    {" "}
                    <h4 className="mt-0 mb-[12px] text-[18px] text-[#67e8f9] wrap-anywhere">
                      {monitor.name}
                    </h4>{" "}
                    {monitor.summaryError ? (
                      <p className="text-[#F78672]">
                        {String(monitor.summaryError)}
                      </p>
                    ) : (
                      <pre>{JSON.stringify(monitor.summary, null, 2)}</pre>
                    )}
                  </li>
                ))}
              </ul>
            )}
            {<GetWeekReport orgId={org._id} />}
            {org.personal === false && org.role === "owner" && (
              <button
                onClick={() => onDelete(org)}
                disabled={disabled}
                className="mt-[15px] rounded-lg border border-[gray] bg-[#5C0F06] p-[8px] font-bold text-[#F78672] hover:bg-[#76180d] disabled:opacity-50"
              >
                Delete Organization
              </button>
            )}
          </section>
        ))
      )}
    </div>
  );
};

export default OrganizationList;
