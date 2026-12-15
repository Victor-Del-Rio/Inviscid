import { requireAuth } from '../middleware/auth.js';
import { requireMember } from '../middleware/orgRole.js';
import { requireOrgMonitor } from '../middleware/monitorSecurity.js';
import { Router } from 'express';
import * as incidentQueries from '../services/monitoring/incidentQueries.js';
import validator from 'validator';

const router = Router({ mergeParams: true });

router
    .route('/')
    .get(requireAuth, requireMember, requireOrgMonitor, async(req, res) => {
        const status = req.query.status;
        if (status !== undefined && !["open", "resolved"].includes(status)) {
            return res.status(400).json({ error: "Incident status must be open or resolved." });
        }

        const limit = req.query.limit === undefined ? 20 : Number(req.query.limit);
        if (!Number.isSafeInteger(limit) || limit < 1 || limit > 100) {
            return res.status(400).json({ error: "Incident limit must be an integer between 1 and 100." });
        }

        const cursor = req.query.cursor;

        try {
            const monitorIncidents = await incidentQueries.listMonitorIncidents(req.params.monitorId, {
                status,
                limit,
                cursor
            });
            return res.status(200).json(monitorIncidents);
        } catch (e) {
            if (e.message === "Invalid incident cursor") {
                return res.status(400).json({ error: e.message });
            }

            console.error(e);
            return res.status(502).json({ error: "Monitoring data is unavailable right now." });
        }
    });

router
    .route('/:incidentId')
    .get(requireAuth, requireMember, requireOrgMonitor, async(req, res) => {
        let incidentId = req.params.incidentId;
        if (!incidentId || typeof incidentId !== "string" || !validator.isUUID(incidentId.trim())) {
            return res.status(400).json({ error: "Incident ID must be a valid UUID." });
        }
        incidentId = incidentId.trim();

        try {
            const incident = await incidentQueries.getMonitorIncident(req.params.monitorId, incidentId);
            if (!incident) {
                return res.status(404).json({ error: "Incident not found." });
            }
            return res.status(200).json(incident);
        } catch (e) {
            console.error(e);
            return res.status(502).json({ error: "Incident data is unavailable right now." });
        }
    });

export default router;