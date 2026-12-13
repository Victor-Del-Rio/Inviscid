import MonitoryHistory from "./MonitoryHistory";
import MonitorRegion from "./MonitorRegion";
import MonitorSummary from "./MonitorSummary";

const LoggedOutMonitoring = () => {
    const regionPlaceHolderData = {};
    const summaryPlaceHolderData = {};
    const historyPlaceHolderData = {};

    return (
        <>
            <MonitorRegion />
            <MonitorSummary />
            <MonitoryHistory />
        </>
    )
}

export default LoggedOutMonitoring;