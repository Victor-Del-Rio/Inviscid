import { ObjectId } from 'mongodb';
import * as orgData from '../data/organizations.js';

export async function requirePublicOrg(req, res, next) {
    let orgId = req.params.orgId;
    if (!orgId || typeof orgId !== "string" || !orgId.trim() || !ObjectId.isValid(orgId.trim())) {
        return res.status(400).json({ error: "Org ID must be a valid Object ID." });
    }
    orgId = orgId.trim();
    
    const verifyPublicOrg = await orgData.getOrgById(orgId);
    if (verifyPublicOrg.error || verifyPublicOrg.data.isPublic !== true) {
        return res.status(404).json({ error: "Org not found." });
    }
    req.org = verifyPublicOrg.data;

    return next();
}