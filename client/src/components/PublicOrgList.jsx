import { useEffect, useState } from "react";

const PublicOrgList = ({ onSelectOrg }) => {
  const [orgList, setOrgList] = useState([]);
  const [search, setSearch] = useState("");
  const [monitorSearch, setMonitorSearch] = useState("");
  const [showMonitorFilter, setShowMonitorFilter] = useState(false);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchOrgs = async () => {
      try {
        setLoading(true);
        setError(null);

        const response = await fetch("/api/public/orgs");

        if (!response.ok) {
          throw "Failed to fetch public organizations";
        }

        const data = await response.json();
        const orgs = Array.isArray(data) ? data : data.data;

        if (!Array.isArray(orgs)) {
          throw "Invalid organization results received";
        }

        const orgsWithMonitors = await Promise.all(
          orgs.map(async (org) => {
            const monitorResponse = await fetch(
              `/api/public/orgs/${org._id}/monitors`,
            );

            if (!monitorResponse.ok) {
              throw "Failed to fetch organization monitors";
            }

            const monitorData = await monitorResponse.json();
            const monitors = Array.isArray(monitorData)
              ? monitorData
              : monitorData.data;

            if (!Array.isArray(monitors)) {
              throw "Invalid monitor results received";
            }

            return { ...org, monitors };
          }),
        );

        setOrgList(orgsWithMonitors);
      } catch (err) {
        setError(err);
      } finally {
        setLoading(false);
      }
    };

    fetchOrgs();
  }, []);

  const filteredOrgs = orgList.filter((org) => {
    const matchesOrg = org.name
      .toLowerCase()
      .includes(search.trim().toLowerCase());

    const matchingMonitors = org.monitors.filter((monitor) =>
      monitor.name.toLowerCase().includes(monitorSearch.trim().toLowerCase()),
    );

    const matchesMonitor =
      monitorSearch.trim() === "" || matchingMonitors.length > 0;

    return matchesOrg && matchesMonitor;
  });

  if (loading)
    return (
      <p className="mt-[40px] font-bold text-[#67e8f9]">
        Loading public organizations...
      </p>
    );
  if (error)
    return (
      <p className="bg-[#5C0F06] text-[#F78672] rounded-lg border border-[gray] p-3 mx-auto max-w-[300px]">
        Error: {error}
      </p>
    );
  if (orgList.length === 0)
    return (
      <p className="mt-[40px] text-[#cbd5e1]">
        No public organizations available.
      </p>
    );

  return (
    <div className="flex flex-col mx-auto max-w-[600px] gap-[20px] p-[20px]">
      <h2 className="mb-0">Public Organizations</h2>
      <input
        type="text"
        placeholder="Search organizations..."
        className="h-[30px] rounded-lg border border-[gray] bg-[#111f3d] p-[10px] text-[gray]"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />
      <button
        className="self-center rounded-md border border-[gray] bg-[#0f1a2f] p-2 font-bold text-[#67e8f9] hover:bg-[#243047]"
        onClick={() => setShowMonitorFilter(!showMonitorFilter)}
      >
        {showMonitorFilter ? "Remove Monitor Filter" : "Add Monitor Filter"}
      </button>
      {showMonitorFilter && (
        <input
          type="text"
          placeholder="Filter by monitor name..."
          className="h-[30px] rounded-lg border border-[gray] bg-[#111f3d] p-[10px] text-[gray]"
          value={monitorSearch}
          onChange={(e) => setMonitorSearch(e.target.value)}
        />
      )}
      {filteredOrgs.length === 0 ? (
        <p className="text-[#cbd5e1]">No organizations match your search.</p>
      ) : (
        <ul className="flex flex-col list-none gap-[15px] p-0 m-0">
          {filteredOrgs.map((org) => {
            const matchingMonitors = org.monitors.filter((monitor) =>
              monitor.name
                .toLowerCase()
                .includes(monitorSearch.trim().toLowerCase()),
            );

            return (
              <li
                className="rounded-lg border border-[gray] bg-[#111f3d] p-[15px]"
                key={org._id}
              >
                <button
                  className="w-full border-none bg-[#111f3d] p-[5px] font-bold text-[#67e8f9] hover:underline cursor-pointer wrap-anywhere"
                  onClick={() => onSelectOrg(org)}
                >
                  {org.name}
                </button>

                {showMonitorFilter && monitorSearch.trim() !== "" && (
                  <ul className="flex flex-col list-none gap-[10px] p-0 mt-[12px] mb-0">
                    {matchingMonitors.map((monitor) => (
                      <li
                        className="rounded-lg bg-[#0b1220] p-[10px] text-[#cbd5e1] wrap-anywhere"
                        key={monitor._id}
                      >
                        {" "}
                        <p className="font-bold">
                          Matching monitor: {monitor.name}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

export default PublicOrgList;
