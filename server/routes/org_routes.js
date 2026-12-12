import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import validator from 'validator';
import * as helper from '../helpers.js';

// placeholder import
// import * as orgData from '../data/orgData.js';

const router = Router();

router
    .route('/')
        .post(requireAuth, async (req, res) => {
            let orgName = req.body?.name;
            if (!orgName || typeof orgName !== "string" || !orgName.trim() || orgName.trim().length > 50 || !validator.isAlphanumeric(orgName.trim(), 'en-US', { ignore: " -_'&." })) {
                return res.status(400).json({ error: "Organization name supplied must be 1-50 characters in length and can only contain letters, numbers, spaces, and the following special character symbols: -_'&." });
            }
            orgName = orgName.trim();

            const newOrg = await orgData.createOrg(req.user, orgName);
            return helper.sendResult(res, newOrg, 201);
        })
        .get(requireAuth, async (req, res) => {
            // not sure if this is the right kind of function we want
            // I'm guessing this is how to retrieve the user orgs from the
            // database, since we store the firebase uid and their email
            // in the session cookie which is already verified by the middleware 
            // before we hit this route
            const retrieveUserOrgs = await orgData.getUserOrgs(req.user.uid);
            return helper.sendResult(res, retrieveUserOrgs, 200);
        }); 

export default router;