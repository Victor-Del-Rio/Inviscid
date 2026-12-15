import * as monitorData from '../data/monitorData.js';
import { ObjectId } from 'mongodb';

export async function requireOrgMonitor(req, res, next) {
    let monitorId = req.params.monitorId;
    if (!monitorId || typeof monitorId !== "string" || !monitorId.trim() || !ObjectId.isValid(monitorId.trim())) {
        return res.status(400).json({ error: "MonitorID supplied must be a valid ObjectId." });
    }
    monitorId = monitorId.trim();

    const monitor = await monitorData.getMonitorById(monitorId);
    if (!monitor.data || monitor.data.orgId.toString() !== req.params.orgId) {
        return res.status(404).json({ error: "Monitor not found." });
    }

    req.monitor = monitor.data;
    return next();
}