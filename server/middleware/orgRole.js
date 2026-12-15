import * as orgData from '../data/organizations.js';
import { ObjectId } from 'mongodb';

export const rankings = {
    'member': 1,
    'admin': 2,
    'owner': 3
};

export const requireMember = (
    req,
    res,
    next
) => {
    return checkOrgRole(req, res, next, 'member');
}

export const requireAdmin = (
    req,
    res,
    next
) => {
    return checkOrgRole(req, res, next, 'admin');
}

export const requireOwner = (
    req,
    res,
    next
) => {
    return checkOrgRole(req, res, next, 'owner');
}

async function checkOrgRole(req, res, next, role) {
    let orgId = req.params.orgId;
    if (!orgId || typeof orgId !== "string" || !orgId.trim() || !ObjectId.isValid(orgId.trim())) {
        return res.status(400).json({error: "Bad org ID."});
    }
    orgId = orgId.trim();

    const getOrg = await orgData.getOrgById(orgId);
    if (getOrg.error) {
        return res.status(getOrg.status ?? 500).json({error: getOrg.error});
    }
    // undecided, but when looking into an org's data, I expect to see a 
    // members subdocument that contains each member's uid and role (at the very least)
    const orgMembers = getOrg.data.members;
    const memberInfo = orgMembers.find((member) => member.uid === req.user.uid);
    if (!memberInfo) {
        // for safety purposes, obscure the fact that the user is not in the org
        // by listing that the org cannot be found if they tried to access an org 
        // that they should not have access to.
        return res.status(404).json({ error: "Org not found" });
    }
    if (!rankings[memberInfo.role] || rankings[memberInfo.role] < rankings[role]) {
        return res.status(403).json({ error: "Insufficient role for action." });
    }
    req.org = getOrg.data;
    req.membership = memberInfo;
    return next();
}

