import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import {
  requireMember,
  requireAdmin,
  requireOwner,
  rankings,
} from "../middleware/orgRole.js";
import { syncMonitorTargets } from "../services/monitoring/monitorTargetSync.js";
import { ObjectId } from "mongodb";
import { parseDiscordWebhookUrl } from "../services/monitoring/discordDelivery.js";
import validator from "validator";
import * as helper from "../utils/helpers.js";
import * as orgData from "../data/organizations.js";
import * as monitorData from "../data/monitorData.js";
import * as inviteData from "../data/invites.js";
import * as incidentQueries from "../services/monitoring/incidentQueries.js";
import { client } from "../config/redisConnection.js";
import { generateWeeklyReport } from '../services/reports/weeklyReport.js';

const router = Router();

router
  .route("/")
  .post(requireAuth, async (req, res) => {
    let orgName = req.body?.name;
    if (!helper.isValidName(orgName)) {
      return res.status(400).json({
        error:
          "Organization name supplied must be 1-50 characters in length and can only contain letters, numbers, spaces, and the following special character symbols: -_'&.",
      });
    }
    orgName = orgName.trim();

    const newOrg = await orgData.createOrg(req.user, orgName);
    return helper.sendResult(res, newOrg, 201);
  })
  .get(requireAuth, async (req, res) => {
    const retrieveUserOrgs = await orgData.getUserOrgs(req.user.uid);
    return helper.sendResult(res, retrieveUserOrgs, 200);
  });

router
  .route("/:orgId")
  .get(requireAuth, requireMember, async (req, res) => {
    return res.status(200).json({ org: req.org });
  })
  .patch(requireAuth, requireAdmin, async (req, res) => {
    let orgId = req.params.orgId; // ID already verified in middleware

    const updateObj = {};

    if (req.body?.name !== undefined) {
      if (!helper.isValidName(req.body.name)) {
        return res.status(400).json({
          error:
            "Organization name supplied must be 1-50 characters in length and can only contain letters, numbers, spaces, and the following special character symbols: -_'&.",
        });
      }
      updateObj["name"] = req.body.name.trim();
    }

    if (req.body?.isPublic !== undefined) {
      if (typeof req.body.isPublic !== "boolean") {
        return res
          .status(400)
          .json({ error: "Organization public status must be true or false." });
      }
      updateObj["isPublic"] = req.body.isPublic;
    }

    if (Object.keys(updateObj).length === 0) {
      return res.status(400).json({ error: "No valid fields to update." });
    }

    const patchOrg = await orgData.patchOrg(orgId, updateObj);
    if (!patchOrg.error) {
      try {
        await client.del(["public:orgs", `public:org:${orgId}:monitors`]);
      } catch (e) {
        console.error(e);
      }
    }
    return helper.sendResult(res, patchOrg, 200);
  })
  .delete(requireAuth, requireOwner, async (req, res) => {
    if (req.org.personal) {
      return res.status(403).json({ error: "Cannot delete a personal org." });
    }

    let orgId = req.params.orgId;

    const deleteOrg = await orgData.deleteOrg(orgId);
    // Deleting an org also deletes the monitors and invites that were part of that org
    // must be done in the data layer
    await helper.syncTargetsHelper(deleteOrg.error);
    if (!deleteOrg.error) {
      try {
        await client.del([
          "public:orgs",
          `org:${orgId}:monitors`,
          `public:org:${orgId}:monitors`,
        ]);
      } catch (e) {
        console.error(e);
      }
    }
    return helper.sendResult(res, deleteOrg, 200);
  });

router
  .route("/:orgId/members")
  .get(requireAuth, requireMember, async (req, res) => {
    return res.status(200).json({ members: req.org.members });
  });

router
  .route("/:orgId/members/:userId")
  .patch(requireAuth, requireAdmin, async (req, res) => {
    let userId = req.params.userId;
    let member = req.org.members.find((member) => member.uid === userId);
    if (!member) {
      return res
        .status(404)
        .json({ error: "Could not find user in the list of org members." });
    }
    if (member.uid === req.user.uid) {
      return res
        .status(403)
        .json({ error: "Cannot change your own role in the org." });
    }
    if (rankings[member.role] >= rankings[req.membership.role]) {
      return res.status(403).json({
        error:
          "Must be ranked higher than the member to change their role in the org.",
      });
    }

    let roleChange = req.body?.role;
    if (
      !roleChange ||
      typeof roleChange !== "string" ||
      !roleChange.trim() ||
      rankings[roleChange.trim()] === undefined ||
      rankings[roleChange.trim()] === rankings[member.role] ||
      roleChange.trim() === "owner"
    ) {
      return res.status(400).json({
        error:
          "Must supply a role change that is different from the member's current role.",
      });
    }
    roleChange = roleChange.trim();

    const updateRole = await orgData.changeRole(
      req.params.orgId,
      userId,
      roleChange,
    );
    return helper.sendResult(res, updateRole, 200);
  })
  .delete(requireAuth, requireMember, async (req, res) => {
    let userId = req.params.userId;
    let memberToDelete = req.org.members.find(
      (member) => member.uid === userId,
    );
    if (!memberToDelete) {
      return res
        .status(404)
        .json({ error: "Could not find user in the list of org members." });
    }
    if (memberToDelete.role === "owner") {
      return res
        .status(403)
        .json({ error: "Owner cannot be deleted from the list of members." });
    }

    if (req.user.uid !== userId) {
      if (rankings[req.membership.role] <= rankings[memberToDelete.role]) {
        return res.status(403).json({
          error:
            "Must be ranked higher than the member you are trying to delete.",
        });
      }
    }

    const deletedMember = await orgData.deleteMember(req.params.orgId, userId);
    return helper.sendResult(res, deletedMember, 200);
  });

router
  .route("/:orgId/invites")
  .post(requireAuth, requireAdmin, async (req, res) => {
    if (req.org.personal) {
      return res
        .status(403)
        .json({ error: "Inviting anyone to your personal org is forbidden." });
    }
    let emailToInvite = req.body?.email;
    if (
      !emailToInvite ||
      typeof emailToInvite !== "string" ||
      !emailToInvite.trim() ||
      !validator.isEmail(emailToInvite.trim())
    ) {
      return res.status(400).json({
        error: "A valid email must be provided in order to send an invite.",
      });
    }
    emailToInvite = emailToInvite.trim().toLowerCase();

    const possibleRoles = ["member", "admin"];
    let roleOfInvitee = req.body?.role;
    if (
      !roleOfInvitee ||
      typeof roleOfInvitee !== "string" ||
      !roleOfInvitee.trim() ||
      !possibleRoles.includes(roleOfInvitee.trim())
    ) {
      return res.status(400).json({
        error:
          "Invitee must only be invited to the org as a member or an admin.",
      });
    }
    roleOfInvitee = roleOfInvitee.trim();

    const existingMember = req.org.members.find(
      (member) => member.email.toLowerCase() === emailToInvite,
    );
    if (existingMember) {
      return res
        .status(409)
        .json({ error: "Invitee is already a member of the Org." });
    }

    // pending invite for user will be checked within the data layer, since it
    // requires looking into the collection to find an existing invite.
    const inviteEmail = await orgData.sendInvite(
      req.params.orgId,
      req.org.name,
      emailToInvite,
      roleOfInvitee,
      req.user.uid,
    );
    return helper.sendResult(res, inviteEmail, 201);
  })
  .get(requireAuth, requireAdmin, async (req, res) => {
    const getOrgInvites = await orgData.getOrgInvites(req.params.orgId);
    return helper.sendResult(res, getOrgInvites, 200);
  });

router
  .route("/:orgId/invites/:inviteId")
  .delete(requireAuth, requireAdmin, async (req, res) => {
    let inviteId = req.params.inviteId;
    if (
      !inviteId ||
      typeof inviteId !== "string" ||
      !inviteId.trim() ||
      !ObjectId.isValid(inviteId.trim())
    ) {
      return res
        .status(400)
        .json({ error: "Invite ID must be provided as a valid ObjectId." });
    }
    inviteId = inviteId.trim();

    const invite = await inviteData.getInviteById(inviteId);
    if (!invite.data || invite.data.orgId.toString() !== req.params.orgId) {
      return res.status(404).json({ error: "Invitation could not be found." });
    }

    const deleteInvite = await inviteData.deleteInviteById(inviteId);
    return helper.sendResult(res, deleteInvite, 200);
  });

router
  .route("/:orgId/notifications")
  .get(requireAuth, requireAdmin, async (req, res) => {
    return res.status(200).json(
      req.org.notificationConfig ?? {
        email: false,
        emailAddresses: [],
        slackWebhookUrl: null,
        discordWebhookUrl: null,
      },
    );
  })
  .put(requireAuth, requireAdmin, async (req, res) => {
    const email = req.body?.email;
    if (typeof email !== "boolean") {
      return res.status(400).json({
        error: "Email must be toggled on or off for notification settings.",
      });
    }
    let emailAddresses = req.body?.emailAddresses;
    if (
      !emailAddresses ||
      !Array.isArray(emailAddresses) ||
      (emailAddresses.length === 0 && email)
    ) {
      return res.status(400).json({
        error:
          "At least one email address must be supplied in an array if email notifications are toggled on.",
      });
    }
    const allValidEmails = emailAddresses.every(
      (add) => add && typeof add === "string" && validator.isEmail(add.trim()),
    );
    if (!allValidEmails) {
      return res.status(400).json({
        error:
          "Every email address provided must be a string in a valid email address format.",
      });
    }
    emailAddresses = emailAddresses.map((add) => add.trim().toLowerCase());
    let slackUrl = req.body?.slackWebhookUrl;
    if (slackUrl) {
      if (
        typeof slackUrl !== "string" ||
        !slackUrl.trim() ||
        !helper.isValidSlackWebhook(slackUrl.trim())
      ) {
        return res.status(400).json({
          error:
            "Slack webhook URL must be provided as a valid webhook URL string.",
        });
      }
      slackUrl = slackUrl.trim();
    } else {
      slackUrl = null;
    }
    let discordUrl = req.body?.discordWebhookUrl;
    if (discordUrl) {
      if (typeof discordUrl !== "string" || !discordUrl.trim()) {
        return res.status(400).json({
          error: "Discord webhook URL must be supplied as a valid URL string.",
        });
      }
      try {
        discordUrl = parseDiscordWebhookUrl(discordUrl).href;
      } catch (e) {
        return res.status(400).json({
          error: "Discord webhook URL must be a valid Discord webhook link.",
        });
      }
    } else {
      discordUrl = null;
    }

    const notifConfig = {
      email,
      emailAddresses,
      slackWebhookUrl: slackUrl,
      discordWebhookUrl: discordUrl,
    };

    const setOrgNotifConfig = await orgData.setNotifConfig(
      req.params.orgId,
      notifConfig,
    );
    return helper.sendResult(res, setOrgNotifConfig, 200);
  });

router
  .route("/:orgId/incidents")
  .get(requireAuth, requireMember, async (req, res) => {
    const status = req.query.status;
    if (status !== undefined && !["open", "resolved"].includes(status)) {
      return res
        .status(400)
        .json({ error: "Incident status must be open or resolved." });
    }

    const limit = req.query.limit === undefined ? 20 : Number(req.query.limit);
    if (!Number.isSafeInteger(limit) || limit < 1 || limit > 100) {
      return res.status(400).json({
        error: "Incident limit must be an integer between 1 and 100.",
      });
    }

    let monitorsUnderOrg = await monitorData.getOrgMonitors(req.params.orgId);
    if (monitorsUnderOrg.error) {
      return helper.sendResult(res, monitorsUnderOrg, 200);
    }
    monitorsUnderOrg = monitorsUnderOrg.data.map((monitor) =>
      monitor._id.toString(),
    );
    try {
      const getAllOrgIncidents = await incidentQueries.getAllOrgIncidents(
        req.params.orgId,
        monitorsUnderOrg,
        {
          status,
          limit,
        },
      );
      return res.status(200).json(getAllOrgIncidents);
    } catch (e) {
      console.error(e);
      return res.status(502).json({ error: "Incident data unavailable" });
    }
  });

router
    .route('/:orgId/reports/download')
    .get(requireAuth, requireMember, async(req, res) => {
        const days = req.query.days;
        if (!days || days !== "7") {
            return res.status(400).json({ error: "Can only generate weekly reports over 7 days." });
        }
        try {
            const report = await generateWeeklyReport(req.params.orgId);
            return res.type('application/pdf').send(report);
        } catch (e) {
            console.error(e);
            return res.status(502).json({ error: "Generation services are unavailable right now." });
        }
    });

export default router;
