import { incident } from "../config/mongoCollections.js";
import * as monitorData from '../data/monitorData.js';
import * as helper from '../utils/helpers.js';

let lastCheck = null;

const emitToOrg = async (
    io, 
    event, 
    incidentObj
) => {
    const getMonitor = await monitorData.getMonitorById(incidentObj.monitorId.toString());
    if (getMonitor.error) {
        return;
    }
    io.to("org: " + getMonitor.data.orgId.toString()).emit(event, {
        incidentId: incidentObj._id.toString(),
        monitorId: incidentObj.monitorId.toString(),
        monitorName: getMonitor.data.name,
        startedAt: incidentObj.startedAt
    });
};

const checkIncidents = async (io) => {
    const incidentCollection = await incident();
    const currentlyOpen = await incidentCollection.find({ status: 'open' }).toArray();
    
    if (lastCheck !== null) {
        const newOpenIncidents = currentlyOpen.filter((incidentObj) => !helper.isInList(lastCheck, incidentObj));
        const newResolvedIncidents = lastCheck.filter((incidentObj) => !helper.isInList(currentlyOpen, incidentObj));

        for (const incidentObj of newOpenIncidents) {
            await emitToOrg(io, 'incident:opened', incidentObj);
        }
        for (const incidentObj of newResolvedIncidents) {
            await emitToOrg(io, 'incident:resolved', incidentObj);
        }
    }

    lastCheck = currentlyOpen;
}

export const runIncidentWatcher = (io) => {
    const run = async () => {
        try {
            await checkIncidents(io);
        } catch (e) {
            console.error('Incident watcher failed:', e);
        }
        setTimeout(run, 15000);
    }
    run();
}