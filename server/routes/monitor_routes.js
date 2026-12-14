import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { requireMember, requireAdmin } from '../middleware/orgRole.js';
import { requireOrgMonitor } from '../middleware/monitorSecurity.js';
import * as helper from '../helpers.js';
import * as monitorData from '../data/monitorData.js';
import { validateMonitorUrl } from '../services/monitoring/validateMonitorUrl.js';
import { getMonitorHistory } from '../services/monitoring/monitorHistory.js';
import { getMonitorSummary } from '../services/monitoring/monitorSummary.js';
import { getMonitorRegions } from '../services/monitoring/monitoringService.js';

const timeOptions = ['1h', '24h', '7d'];
const router = Router({ mergeParams: true });

router
    .route('/')
    .get(requireAuth, requireMember, async(req, res) => {
        const orgMonitors = await monitorData.getOrgMonitors(req.params.orgId);
        return helper.sendResult(res, orgMonitors, 200);
    })
    .post(requireAuth, requireAdmin, async(req, res) => {
        const orgId = req.params.orgId;
        let name = req.body?.name;
        if (!helper.isValidName(name)) {
            return res.status(400).json({ error: "Monitor name must be provided, and must be 1-50 characters in length and can only contain letters, numbers, spaces, and the following special character symbols: -_'&." });
        }
        name = name.trim();
        let monitorUrl = req.body?.url;
        if (!monitorUrl) {
            return res.status(400).json({ error: "Monitor URL must be supplied" });
        }
        try {
            monitorUrl = await validateMonitorUrl(monitorUrl);
        } catch (e) {
            return res.status(400).json({ error: e.message });
        }

        const intervalSeconds = 30;
        const regions = ['local'];
        const enabled = true;

        const createMonitor = await monitorData.createMonitor(
            orgId,
            name,
            monitorUrl,
            intervalSeconds,
            regions,
            enabled,
            req.user.uid
        );
        // sync Prometheus
        await helper.syncTargetsHelper(createMonitor.error);

        return helper.sendResult(res, createMonitor, 201);
    })

router
    .route('/:monitorId')
    .get(requireAuth, requireMember, requireOrgMonitor, async(req, res) => {
        return res.status(200).json(req.monitor);
    })
    .patch(requireAuth, requireAdmin, requireOrgMonitor, async(req, res) => {
        const updateObj = {};
        if (req.body?.name !== undefined) {
            let name = req.body.name;
            if (!helper.isValidName(name)) {
                return res.status(400).json({ error: "New monitor name must be 1-50 characters in length and can only contain letters, numbers, spaces, and the following special character symbols: -_'&." })
            }
            if (req.monitor.name !== name.trim()) {
                updateObj['name'] = name.trim();
            }
        }
        if (req.body?.url !== undefined) {
            let monitorUrl = req.body.url;
            try {
                monitorUrl = await validateMonitorUrl(monitorUrl);
            } catch (e) {
                return res.status(400).json({ error: e.message });
            }
            if (monitorUrl !== req.monitor.url) {
                updateObj['url'] = monitorUrl;
            }
        }
        if (req.body?.enabled !== undefined) {
            let enabled = req.body.enabled;
            if (typeof enabled !== "boolean") {
                return res.status(400).json({ error: "New enabled status must be true or false." });
            }
            if (enabled !== req.monitor.enabled) {
                updateObj['enabled'] = enabled;
            }
        }

        if (Object.keys(updateObj).length === 0) {
            return res.status(400).json({ error: "No changes were provided." });
        }

        const updateMonitor = await monitorData.patchMonitor(req.params.monitorId, updateObj);
        await helper.syncTargetsHelper(updateMonitor.error);
        
        return helper.sendResult(res, updateMonitor, 200);
    })
    .delete(requireAuth, requireAdmin, requireOrgMonitor, async (req, res) => {
        const deleteMonitor = await monitorData.deleteMonitor(req.params.monitorId);
        await helper.syncTargetsHelper(deleteMonitor.error);
        return helper.sendResult(res, deleteMonitor, 200);
    });

router
    .route('/:monitorId/summary')
    .get(requireAuth, requireMember, requireOrgMonitor, async(req, res) => {
        const window = req.query.window ?? '24h';
        if (!timeOptions.includes(window)) {
            return res.status(400).json({ error: "Window must be 1h, 24h, or 7d." });
        }
        try {
            const summary = await getMonitorSummary(req.params.monitorId, { window });
            return res.status(200).json(summary);
        } catch (e) {
            console.error(e);
            return res.status(502).json({ error: "Monitoring data is unavailable right now." });
        }
    });

router
    .route('/:monitorId/history')
    .get(requireAuth, requireMember, requireOrgMonitor, async(req, res) => {
        const range = req.query.range ?? '1h';
        if (!timeOptions.includes(range)) {
            return res.status(400).json({ error: "Range must be 1h, 24h, or 7d." });
        }

        const rangeSeconds = range === '1h' ? 3600 : (range === '24h' ? 86400 : 604800);
        const stepSeconds = range === '1h' ? 30 : (range === '24h' ? 60 : 600); 
        const endSeconds = Math.floor(Date.now() / 1000);
        try {
            const history = await getMonitorHistory(req.params.monitorId, {
                startSeconds: endSeconds - rangeSeconds,
                endSeconds,
                stepSeconds
            });
            return res.status(200).json(history);
        } catch (e) {
            console.error(e);
            return res.status(502).json({ error: "Monitoring data is unavailable right now." });
        }
    });

router
    .route('/:monitorId/regions')
    .get(requireAuth, requireMember, requireOrgMonitor, async(req, res) => {
        try {
            const regions = await getMonitorRegions(req.params.monitorId);
            return res.status(200).json(regions);
        } catch (e) {
            console.error(e);
            return res.status(502).json({ error: "Monitoring data is unavailable right now." });
        }
    });

export default router;