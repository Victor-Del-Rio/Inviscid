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
        <main className="mx-auto flex max-w-[1200px] flex-col gap-[24px] p-[20px]">
            <section className="min-w-0 rounded-lg border border-gray-700 bg-[#0f1a2f] p-5">
                <MonitorMetaData monitorId={monitorId} orgId={orgId} isAuthed={isAuthed} isPublicFacing={isPublicFacing} />
            </section>

            {(currentUser && !isPublicFacing) && (
                <section className="min-w-0 rounded-lg border border-gray-700 bg-[#0f1a2f] p-5">
                    <MonitorRegion monitorId={monitorId} orgId={orgId} />
                </section>
            )}

            <section className="min-w-0 rounded-lg border border-gray-700 bg-[#0f1a2f] p-5">
                <MonitorSummary monitorId={monitorId} orgId={orgId} isAuthed={isAuthed} isPublicFacing={isPublicFacing} />
            </section>

            <section className="min-w-0 rounded-lg border border-gray-700 bg-[#0f1a2f] p-5">
                <MonitoryHistory monitorId={monitorId} orgId={orgId} isAuthed={isAuthed} isPublicFacing={isPublicFacing} />
            </section>
        </main>
    );
};

export default Monitor;