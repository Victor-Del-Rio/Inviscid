import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { requireMember, requireAdmin, requireOwner, rankings } from '../middleware/orgRole.js';
import { syncMonitorTargets } from '../services/monitoring/monitorTargetSync.js';
import validator from 'validator';
import * as helper from '../helpers.js';
import * as orgData from '../data/orgData.js';

const router = Router();

router
    .route('/')
    .post(requireAuth, async (req, res) => {
        let orgName = req.body?.name;
        if (!helper.isValidName(orgName)) {
            return res.status(400).json({ error: "Organization name supplied must be 1-50 characters in length and can only contain letters, numbers, spaces, and the following special character symbols: -_'&." });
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
    .route('/:orgId')
    .get(requireAuth, requireMember, async (req, res) => {
        return res.status(200).json({org: req.org});
    })
    .patch(requireAuth, requireAdmin, async (req, res) => {
        let orgId = req.params.orgId; // ID already verified in middleware

        const updateObj = {};

        if (req.body?.name !== undefined) {
            if (!helper.isValidName(req.body.name)) {
                return res.status(400).json({ error: "Organization name supplied must be 1-50 characters in length and can only contain letters, numbers, spaces, and the following special character symbols: -_'&." });
            }
            updateObj['name'] = req.body.name.trim();
        }

        if (Object.keys(updateObj).length === 0) {
            return res.status(400).json({ error: "No valid fields to update." });
        }

        const patchOrg = await orgData.patchOrg(orgId, updateObj);
        return helper.sendResult(res, patchOrg, 200);
    })
    .delete(requireAuth, requireOwner, async(req, res) => {
        if (req.org.personal) {
            return res.status(403).json({ error: "Cannot delete a personal org." });
        }

        let orgId = req.params.orgId;

        const deleteOrg = await orgData.deleteOrg(orgId);
        // Deleting an org also deletes the monitors and invites that were part of that org
        // must be done in the data layer
        await helper.syncTargetsHelper(deleteOrg.error);
        return helper.sendResult(res, deleteOrg, 200);
    });

router
    .route("/:orgId/members")
    .get(requireAuth, requireMember, async (req, res) => {
        return res.status(200).json({ members: req.org.members });
    })

router
    .route("/:orgId/members/:userId")
    .patch(requireAuth, requireAdmin, async(req, res) => {
        let userId = req.params.userId;
        let member = req.org.members.find((member) => member.uid === userId);
        if (!member) {
            return res.status(404).json({error: "Could not find user in the list of org members."});
        }
        if (member.uid === req.user.uid) {
            return res.status(403).json({error: "Cannot change your own role in the org."});
        }
        if (rankings[member.role] >= rankings[req.membership.role]) {
            return res.status(403).json({error: "Must be ranked higher than the member to change their role in the org."});
        }

        let roleChange = req.body?.role;
        if (!roleChange || typeof roleChange !== "string" || !roleChange.trim() || rankings[roleChange.trim()] === undefined || rankings[roleChange.trim()] === rankings[member.role] || roleChange.trim() === 'owner') {
            return res.status(400).json({error: "Must supply a role change that is different from the member's current role."});
        }
        roleChange = roleChange.trim();

        const updateRole = await orgData.changeRole(req.params.orgId, userId, roleChange);
        return helper.sendResult(res, updateRole, 200);
    })
    .delete(requireAuth, requireMember, async(req, res) => {
        let userId = req.params.userId;
        let memberToDelete = req.org.members.find((member) => member.uid === userId);
        if (!memberToDelete) {
            return res.status(404).json({error: "Could not find user in the list of org members."});
        }
        if (memberToDelete.role === 'owner') {
            return res.status(403).json({error: "Owner cannot be deleted from the list of members."});
        }

        if (req.user.uid !== userId) {
            if (rankings[req.membership.role] <= rankings[memberToDelete.role]) {
                return res.status(403).json({error: "Must be ranked higher than the member you are trying to delete." });
            }
        }

        const deletedMember = await orgData.deleteMember(req.params.orgId, userId);
        return helper.sendResult(res, deletedMember, 200);
    });
    
router
    .route('/:orgId/invites')
    .post(requireAuth, requireAdmin, async(req, res) => {
        if (req.org.personal) {
            return res.status(403).json({error: "Inviting anyone to your personal org is forbidden."});
        }
        let emailToInvite = req.body?.email;
        if (!emailToInvite || typeof emailToInvite !== "string" || !emailToInvite.trim() || !validator.isEmail(emailToInvite.trim())) {
            return res.status(400).json({error: "A valid email must be provided in order to send an invite."});
        }
        emailToInvite = emailToInvite.trim().toLowerCase();

        const possibleRoles = ['member', 'admin']
        let roleOfInvitee = req.body?.role;
        if (!roleOfInvitee || typeof roleOfInvitee !== "string" || !roleOfInvitee.trim() || !possibleRoles.includes(roleOfInvitee.trim())) {
            return res.status(400).json({ error: "Invitee must only be invited to the org as a member or an admin." });
        }
        roleOfInvitee = roleOfInvitee.trim();

        const existingMember = req.org.members.find((member) => member.email.toLowerCase() === emailToInvite);
        if (existingMember) {
            return res.status(409).json({ error: "Invitee is already a member of the Org."});
        }

        // pending invite for user will be checked within the data layer, since it 
        // requires looking into the collection to find an existing invite.
        const inviteEmail = await orgData.sendInvite(req.params.orgId, req.org.name, emailToInvite, roleOfInvitee, req.user.uid);
        return helper.sendResult(res, inviteEmail, 201);
    })
    .get(requireAuth, requireAdmin, async(req, res) => {
        const getOrgInvites = await orgData.getOrgInvites(req.params.orgId);
        return helper.sendResult(res, getOrgInvites, 200);
    });

export default router;