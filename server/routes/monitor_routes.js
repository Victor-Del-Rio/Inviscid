import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { requireMember, requireAdmin } from "../middleware/orgRole.js";
import { requireOrgMonitor } from "../middleware/monitorSecurity.js";
import * as helper from "../utils/helpers.js";
import * as monitorData from "../data/monitorData.js";
import { resolveProbeDestination } from "../services/monitoring/probeDestination.js";
import { getMonitorRegions } from "../services/monitoring/monitoringService.js";
import { client } from "../config/redisConnection.js";

const router = Router({ mergeParams: true });

router
  .route("/")
  .get(requireAuth, requireMember, async (req, res) => {
    const orgId = req.params.orgId;
    const key = `org:${orgId}:monitors`;
    try {
      const cachedData = await client.get(key);
      if (cachedData) {
        return res.status(200).json(JSON.parse(cachedData));
      }
    } catch (e) {
      console.error(e);
    }
    const orgMonitors = await monitorData.getOrgMonitors(req.params.orgId);
    if (!orgMonitors.error) {
      try {
        await client.set(key, JSON.stringify(orgMonitors.data), { EX: 30 });
      } catch (e) {
        console.error(e);
      }
    }
    return helper.sendResult(res, orgMonitors, 200);
  })
  .post(requireAuth, requireAdmin, async (req, res) => {
    const orgId = req.params.orgId;
    let name = req.body?.name;
    if (!helper.isValidName(name)) {
      return res.status(400).json({
        error:
          "Monitor name must be provided, and must be 1-50 characters in length and can only contain letters, numbers, spaces, and the following special character symbols: -_'&.",
      });
    }
    name = name.trim();
    let monitorUrl = req.body?.url;
    if (!monitorUrl) {
      return res.status(400).json({ error: "Monitor URL must be supplied" });
    }
    try {
      ({ url: monitorUrl } = await resolveProbeDestination(monitorUrl));
    } catch (e) {
      return res.status(400).json({ error: e.code ? "Website must have a resolvable public IPv4 address." : e.message });
    }

    const intervalSeconds = 30;
    const regions = ["local"];
    const enabled = true;

    const createMonitor = await monitorData.createMonitor(
      orgId,
      name,
      monitorUrl,
      intervalSeconds,
      regions,
      enabled,
      req.user.uid,
    );
    // sync Prometheus
    await helper.syncTargetsHelper(createMonitor.error);

    if (!createMonitor.error) {
      try {
        await client.del([
          `org:${orgId}:monitors`,
          `public:org:${orgId}:monitors`,
        ]);
      } catch (e) {
        console.error(e);
      }
    }

    return helper.sendResult(res, createMonitor, 201);
  });

router
  .route("/:monitorId")
  .get(requireAuth, requireMember, requireOrgMonitor, async (req, res) => {
    return res.status(200).json(req.monitor);
  })
  .patch(requireAuth, requireAdmin, requireOrgMonitor, async (req, res) => {
    const updateObj = {};
    if (req.body?.name !== undefined) {
      let name = req.body.name;
      if (!helper.isValidName(name)) {
        return res.status(400).json({
          error:
            "New monitor name must be 1-50 characters in length and can only contain letters, numbers, spaces, and the following special character symbols: -_'&.",
        });
      }
      if (req.monitor.name !== name.trim()) {
        updateObj["name"] = name.trim();
      }
    }
    if (req.body?.url !== undefined) {
      let monitorUrl = req.body.url;
      try {
        ({ url: monitorUrl } = await resolveProbeDestination(monitorUrl));
      } catch (e) {
        return res.status(400).json({ error: e.code ? "Website must have a resolvable public IPv4 address." : e.message });
      }
      if (monitorUrl !== req.monitor.url) {
        updateObj["url"] = monitorUrl;
      }
    }
    if (req.body?.enabled !== undefined) {
      let enabled = req.body.enabled;
      if (typeof enabled !== "boolean") {
        return res
          .status(400)
          .json({ error: "New enabled status must be true or false." });
      }
      if (enabled !== req.monitor.enabled) {
        updateObj["enabled"] = enabled;
      }
    }

    if (Object.keys(updateObj).length === 0) {
      return res.status(400).json({ error: "No changes were provided." });
    }

    const updateMonitor = await monitorData.patchMonitor(
      req.params.monitorId,
      updateObj,
    );
    await helper.syncTargetsHelper(updateMonitor.error);

    if (!updateMonitor.error) {
      try {
        await client.del([
          `org:${req.params.orgId}:monitors`,
          `public:org:${req.params.orgId}:monitors`,
        ]);
      } catch (e) {
        console.error(e);
      }
    }

    return helper.sendResult(res, updateMonitor, 200);
  })
  .delete(requireAuth, requireAdmin, requireOrgMonitor, async (req, res) => {
    const deleteMonitor = await monitorData.deleteMonitor(req.params.monitorId);
    await helper.syncTargetsHelper(deleteMonitor.error);
    if (!deleteMonitor.error) {
      try {
        await client.del([
          `org:${req.params.orgId}:monitors`,
          `public:org:${req.params.orgId}:monitors`,
        ]);
      } catch (e) {
        console.error(e);
      }
    }
    return helper.sendResult(res, deleteMonitor, 200);
  });

router
  .route("/:monitorId/summary")
  .get(requireAuth, requireMember, requireOrgMonitor, async (req, res) => {
    return helper.monitorSummaryHelper(req, res);
  });

router
  .route("/:monitorId/history")
  .get(requireAuth, requireMember, requireOrgMonitor, async (req, res) => {
    return helper.monitorHistoryHelper(req, res);
  });

router
  .route("/:monitorId/regions")
  .get(requireAuth, requireMember, requireOrgMonitor, async (req, res) => {
    try {
      const regions = await getMonitorRegions(req.params.monitorId);
      return res.status(200).json(regions);
    } catch (e) {
      console.error(e);
      return res
        .status(502)
        .json({ error: "Monitoring data is unavailable right now." });
    }
  });

export default router;
