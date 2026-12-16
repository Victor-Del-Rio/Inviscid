import { Router } from 'express';
import { requirePublicOrg } from '../middleware/publicSecurity.js';
import { requireOrgMonitor } from '../middleware/monitorSecurity.js';
import * as orgData from '../data/organizations.js';
import * as monitorData from '../data/monitorData.js';
import * as helper from '../utils/helpers.js';

const router = Router();

router.get('/health', (req, res) => {
    return res.json({ ok: true, time: new Date().toISOString() });
});

router
    .route('/orgs')
    .get(async(req, res) => {
        const allPublicOrgs = await orgData.getAllPublicOrgs();
        return helper.sendResult(res, allPublicOrgs, 200);
    })

router
    .route('/orgs/:orgId/monitors')
    .get(requirePublicOrg, async(req, res) => {
        let orgMonitors = await monitorData.getOrgMonitors(req.params.orgId);
        if (!orgMonitors.error) {
            orgMonitors = { 
                data: orgMonitors.data.map((monitor) => ({
                    _id: monitor._id,
                    name: monitor.name
                }))  
        }}
        return helper.sendResult(res, orgMonitors, 200);
    });

router
    .route('/orgs/:orgId/monitors/:monitorId/summary')
    .get(requirePublicOrg, requireOrgMonitor, async(req, res) => {
        return await helper.monitorSummaryHelper(req, res);
    });

router
    .route('/orgs/:orgId/monitors/:monitorId/history')
    .get(requirePublicOrg, requireOrgMonitor, async(req, res) => {
        return await helper.monitorHistoryHelper(req, res);
    });

export default router;