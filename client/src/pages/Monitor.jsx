import React, { useContext } from "react";
import { AuthContext } from "../context/AuthContext";
import { useParams } from "react-router-dom";
import MonitoryHistory from "../components/MonitoryHistory";
import MonitorRegion from "../components/MonitorRegion";
import MonitorSummary from "../components/MonitorSummary";
import MonitorMetaData from "../components/MonitorMetaData";

const Monitor = ({ isPublicFacing = false }) => {
    const { currentUser } = useContext(AuthContext);
    const { orgId, monitorId } = useParams();
    const isAuthed = Boolean(currentUser);

    return (
        <>
            <MonitorMetaData monitorId={monitorId} orgId={orgId} isAuthed={isAuthed} isPublicFacing={isPublicFacing} />
            {(currentUser && !isPublicFacing) && <MonitorRegion monitorId={monitorId} orgId={orgId} />}
            <MonitorSummary monitorId={monitorId} orgId={orgId} isAuthed={isAuthed} isPublicFacing={isPublicFacing} />
            <MonitoryHistory monitorId={monitorId} orgId={orgId} isAuthed={isAuthed} isPublicFacing={isPublicFacing} />
        </>
    );
};

export default Monitor;