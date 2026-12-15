
import { useState } from "react";
import PublicOrgList from "../components/PublicOrgList";
import PublicOrgMonitors from "../components/PublicOrgMonitors";

const Public = () => {
    const [selectedOrg, setSelectedOrg] = useState(null);

    if (selectedOrg) {
        return (
            <PublicOrgMonitors
                orgId={selectedOrg._id}
                orgName={selectedOrg.name}
                onBack={() => setSelectedOrg(null)} />
        );
    }

    return <PublicOrgList onSelectOrg={setSelectedOrg} />;
};

export default Public;
