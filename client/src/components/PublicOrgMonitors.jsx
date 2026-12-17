import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

const PublicOrgMonitors = ({ orgId, orgName, onBack }) => {
  const [monitors, setMonitors] = useState([]);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  const navigate = useNavigate();

  useEffect(() => {
    const fetchMonitors = async () => {
      try {
        setLoading(true);
        setError(null);

        const response = await fetch(`/api/public/orgs/${orgId}/monitors`);

        const data = await response.json();
        if (!response.ok) {
          console.log("Public monitors error:", data);
          throw data.error || "Failed to fetch organization monitors";
        }
        const monitorList = Array.isArray(data) ? data : data.data;
        if (!Array.isArray(monitorList)) {
          throw "Invalid monitor results received";
        }

        setMonitors(monitorList);
      } catch (err) {
        setError(err);
      } finally {
        setLoading(false);
      }
    };

    fetchMonitors();
  }, [orgId]);

  if (loading)
    return (
      <p className="mt-[40px] font-bold text-[#67e8f9]">Loading monitors...</p>
    );
  if (error)
    return (
      <p className="bg-[#5C0F06] text-[#F78672] rounded-lg border border-[gray] p-3 mx-auto max-w-[300px]">
        Error: {error}
      </p>
    );

  return (
    <div className="flex flex-col mx-auto max-w-[600px] gap-[20px] p-[20px]">
      <button
        className="self-start rounded-md border border-[gray] bg-[#0f1a2f] p-2 font-bold text-[#67e8f9] hover:bg-[#243047]"
        onClick={onBack}
      >
        Back to Organizations
      </button>
      <h1 className="m-0">{orgName} Monitors</h1>
      {monitors.length === 0 ? (
        <p className="text-[#cbd5e1]">No public monitors available.</p>
      ) : (
        <ul className="flex flex-col list-none gap-[15px] p-0 m-0">
          {monitors.map((monitor) => (
            <li
              className="rounded-lg border border-[gray] bg-[#111f3d] p-[15px]"
              key={monitor._id}
            >
              <button
                className="w-full border-none bg-[#111f3d] p-[5px] font-bold text-[#67e8f9] hover:underline cursor-pointer wrap-anywhere"
                onClick={() =>
                  navigate(`/public/orgs/${orgId}/monitors/${monitor._id}`)
                }
              >
                {monitor.name}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default PublicOrgMonitors;
