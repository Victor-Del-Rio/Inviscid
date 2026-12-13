import MonitoryHistory from "./MonitoryHistory";
import MonitorRegion from "./MonitorRegion";
import MonitorSummary from "./MonitorSummary";

const LoggedOutMonitoring = ({ monitorId }) => {
    if (monitorId === "placeholder") {
        const regionPlaceHolderData = {
            monitorId: "000000000000000000000001",
            regions: [
                {
                    region: "local",
                    status: "operational",
                    lastCheckedAt: "2026-12-12T23:31:18.639Z",
                    responseTimeMs: 36
                }
            ]
        };
        const summaryPlaceHolderData = {
            monitorId: "000000000000000000000001",
            status: "operational",
            lastCheckedAt: "2026-12-12T23:31:18.639Z",
            responseTimeMs: 36,
            uptime: {
                percent: 99.17,
                window: "1h",
                sampleCount: 120
            }
        };
        const historyPlaceHolderData = {
            monitorId: "000000000000000000000001",
            region: "local",
            start: "2026-12-12T23:25:00.000Z",
            end: "2026-12-12T23:31:00.000Z",
            stepSeconds: 30,
            points: [
                { evaluatedAt: "2026-12-12T23:25:00.000Z", checkedAt: "2026-12-12T23:24:47.123Z", success: true, httpStatus: 200, responseTimeMs: 32 },
                { evaluatedAt: "2026-12-12T23:25:30.000Z", checkedAt: "2026-12-12T23:25:17.123Z", success: true, httpStatus: 200, responseTimeMs: 35 },
                { evaluatedAt: "2026-12-12T23:26:00.000Z", checkedAt: "2026-12-12T23:25:47.123Z", success: true, httpStatus: 200, responseTimeMs: 29 },
                { evaluatedAt: "2026-12-12T23:26:30.000Z", checkedAt: "2026-12-12T23:26:17.123Z", success: true, httpStatus: 200, responseTimeMs: 41 },
                { evaluatedAt: "2026-12-12T23:27:00.000Z", checkedAt: "2026-12-12T23:26:47.123Z", success: true, httpStatus: 200, responseTimeMs: 38 },
                { evaluatedAt: "2026-12-12T23:27:30.000Z", checkedAt: "2026-12-12T23:27:17.123Z", success: true, httpStatus: 200, responseTimeMs: 45 },
                { evaluatedAt: "2026-12-12T23:28:00.000Z", checkedAt: "2026-12-12T23:27:47.123Z", success: true, httpStatus: 200, responseTimeMs: 52 },
                { evaluatedAt: "2026-12-12T23:28:30.000Z", checkedAt: "2026-12-12T23:28:17.123Z", success: true, httpStatus: 200, responseTimeMs: 110 },
                { evaluatedAt: "2026-12-12T23:29:00.000Z", checkedAt: "2026-12-12T23:28:47.123Z", success: true, httpStatus: 200, responseTimeMs: 64 },
                { evaluatedAt: "2026-12-12T23:29:30.000Z", checkedAt: "2026-12-12T23:29:17.123Z", success: true, httpStatus: 200, responseTimeMs: 48 },
                { evaluatedAt: "2026-12-12T23:30:00.000Z", checkedAt: "2026-12-12T23:29:47.123Z", success: true, httpStatus: 200, responseTimeMs: 39 },
                { evaluatedAt: "2026-12-12T23:30:30.000Z", checkedAt: "2026-12-12T23:30:17.123Z", success: true, httpStatus: 200, responseTimeMs: 34 },
                { evaluatedAt: "2026-12-12T23:31:00.000Z", checkedAt: "2026-12-12T23:30:47.123Z", success: true, httpStatus: 200, responseTimeMs: 36 }
            ]
        };

        return (
            <>
                <MonitorRegion placeholder={regionPlaceHolderData}/>
                <MonitorSummary placeholder={summaryPlaceHolderData} />
                <MonitoryHistory placeholder={historyPlaceHolderData} />
            </>
        )
    } else return (
        <>
            <MonitorRegion monitorId={monitorId} />
            <MonitorSummary monitorId={monitorId} />
            <MonitoryHistory monitorId={monitorId} />
        </>
    )
}

export default LoggedOutMonitoring;