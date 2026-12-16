import { Router } from "express";
import { requirePublicOrg } from "../middleware/publicSecurity.js";
import { requireOrgMonitor } from "../middleware/monitorSecurity.js";
import * as orgData from "../data/organizations.js";
import * as monitorData from "../data/monitorData.js";
import * as helper from "../utils/helpers.js";
import { client } from "../config/redisConnection.js";

const router = Router();

router.get("/health", (req, res) => {
  return res.json({ ok: true, time: new Date().toISOString() });
});

router.route("/orgs").get(async (req, res) => {
  const key = "public:orgs";
  try {
    const cachedData = await client.get(key);
    if (cachedData) {
      return res.status(200).json(JSON.parse(cachedData));
    }
  } catch (e) {
    console.error(e);
  }
  const allPublicOrgs = await orgData.getAllPublicOrgs();
  if (!allPublicOrgs.error) {
    try {
      await client.set(key, JSON.stringify(allPublicOrgs.data), { EX: 30 });
    } catch (e) {
      console.error(e);
    }
  }
  return helper.sendResult(res, allPublicOrgs, 200);
});

router
  .route("/orgs/:orgId/monitors")
  .get(requirePublicOrg, async (req, res) => {
    const orgId = req.params.orgId;
    const key = `public:org:${orgId}:monitors`;
    try {
      const cachedData = await client.get(key);
      if (cachedData) {
        return res.status(200).json(JSON.parse(cachedData));
      }
    } catch (e) {
      console.error(e);
    }
    let orgMonitors = await monitorData.getOrgMonitors(req.params.orgId);
    if (!orgMonitors.error) {
      orgMonitors = {
        data: orgMonitors.data.map((monitor) => ({
          _id: monitor._id,
          name: monitor.name,
        })),
      };
      try {
        await client.set(key, JSON.stringify(orgMonitors.data), { EX: 30 });
      } catch (e) {
        console.error(e);
      }
    }
    return helper.sendResult(res, orgMonitors, 200);
  });

router
  .route("/orgs/:orgId/monitors/:monitorId/summary")
  .get(requirePublicOrg, requireOrgMonitor, async (req, res) => {
    return await helper.monitorSummaryHelper(req, res);
  });

router
  .route("/orgs/:orgId/monitors/:monitorId/history")
  .get(requirePublicOrg, requireOrgMonitor, async (req, res) => {
    return await helper.monitorHistoryHelper(req, res);
  });

export default router;
