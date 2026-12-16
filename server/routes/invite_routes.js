import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { ObjectId } from 'mongodb';
import * as inviteData from '../data/invites.js';
import * as helper from '../utils/helpers.js';

const router = Router();

router
    .route('/')
    .get(requireAuth, async(req, res) => {
        const userInvites = await inviteData.getUserInvites(req.user.email);
        return helper.sendResult(res, userInvites, 200);
    });

router
    .route('/:inviteId/accept')
    .post(requireAuth, async(req, res) => {
        let inviteId = req.params.inviteId;
        if (!inviteId || typeof inviteId !== "string" || !inviteId.trim() || !ObjectId.isValid(inviteId.trim())) {
            return res.status(400).json({ error: "Valid inviteId must be supplied" });
        }
        inviteId = inviteId.trim();
        const invite = await inviteData.getInviteById(inviteId);
        if (!invite.data || invite.data.email !== req.user.email?.toLowerCase()) {
            return res.status(404).json({ error: "Could not find invitation." });
        }
        const acceptInvitation = await inviteData.acceptInvitation(inviteId, req.user);
        return helper.sendResult(res, acceptInvitation, 201);
    });

router
    .route('/:inviteId/decline')
    .post(requireAuth, async(req, res) => {
        let inviteId = req.params.inviteId;
        if (!inviteId || typeof inviteId !== "string" || !inviteId.trim() || !ObjectId.isValid(inviteId.trim())) {
            return res.status(400).json({ error: "Valid inviteId must be supplied" });
        }
        inviteId = inviteId.trim();
        const invite = await inviteData.getInviteById(inviteId);
        if (!invite.data || invite.data.email !== req.user.email?.toLowerCase()) {
            return res.status(404).json({ error: "Could not find invitation." });
        }
        const declineInvitation = await inviteData.declineInvitation(inviteId, req.user);
        return helper.sendResult(res, declineInvitation, 200);
    });

export default router;