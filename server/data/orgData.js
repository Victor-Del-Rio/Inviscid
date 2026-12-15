// THIS IS A DUMMY FILE TO TEST MY ROUTES UNTIL I GET PRANAV'S FUNCS
// Also works so that other people can test the app and it won't instantly crash
// from the imports not being able to import valid functions.

import { ObjectId } from 'mongodb';
import { organization } from '../config/mongoCollections.js';
import * as helper from '../helpers.js'

// these arrays model collections btw
export const orgs = [];
export let invites = [];
const monitors = [];

// For the POST route for /api/orgs
export const createOrg = async (
    user,
    name
) => {
    const org = {
        _id: new ObjectId().toString(),
        name: name,
        personal: false,
        members: [{ uid: user.uid, email: user.email, role: 'owner' }]
    };
    orgs.push(org);
    return { data: org };
};

// For the GET route for /api/orgs
export const getUserOrgs = async (
    uid
) => {
    const mine = orgs.filter((org) => org.members.some((m) => m.uid === uid));
    const result = mine.map((org) => ({
        _id: org._id,
        name: org.name,
        personal: org.personal,
        role: org.members.find((m) => m.uid === uid).role
    }));
    return { data: result };
};

// This is for checkOrgRole
export const getOrgById = async (orgId) => {
    const org = orgs.find((org) => org._id === orgId);
    if (!org) {
        return { error: 'Org not found', status: 404 };
    }
    return { data: org };
};

// For PATCH /api/orgs/:orgId
export const patchOrg = async (orgId, updateObj) => {
    const org = orgs.find((org) => org._id === orgId);
    if (!org) {
        return { error: 'Org not found', status: 404 };
    }
    for (const key of Object.keys(updateObj)) {
        org[key] = updateObj[key];
    }
    return { data: org };
};

// For DELETE /api/orgs/:orgId
// For the real version we also need to delete the org's monitors and invites!!!
export const deleteOrg = async (orgId) => {
    const index = orgs.findIndex((org) => org._id === orgId);
    if (index === -1) {
        return { error: 'Org not found', status: 404 };
    }
    orgs.splice(index, 1);
    // This part here deletes the invites of the org being deleted
    invites = invites.filter((invite) => invite.orgId !== orgId);
    return { data: { _id: orgId, deleted: true } };
};

// For PATCH /api/orgs/:orgId/members/:userId
export const changeRole = async (orgId, uid, role) => {
    const org = orgs.find((org) => org._id === orgId);
    if (!org) {
        return { error: 'Org not found', status: 404 };
    }
    const member = org.members.find((m) => m.uid === uid);
    if (!member) {
        return { error: 'Member not found', status: 404 };
    }
    member.role = role;
    return { data: member };
};

// For DELETE /api/orgs/:orgId/members/:userId
export const deleteMember = async (orgId, uid) => {
    const org = orgs.find((org) => org._id === orgId);
    if (!org) {
        return { error: 'Org not found', status: 404 };
    }
    const index = org.members.findIndex((m) => m.uid === uid);
    if (index === -1) {
        return { error: 'Member not found', status: 404 };
    }
    org.members.splice(index, 1);
    return { data: { uid: uid, removed: true } };
};

// For POST /api/auth/session. Runs on EVERY sign-in, so it must only
// create the personal org if this user doesn't already have one.
export const guaranteePersonalOrg = async (uid, email) => {
    const existing = orgs.find((org) =>
        org.personal === true &&
        org.members.some((m) => m.uid === uid && m.role === 'owner')
    );
    if (existing) {
        return { data: existing };
    }
    const org = {
        _id: new ObjectId().toString(),
        name: 'Personal',
        personal: true,
        members: [{ uid: uid, email: email, role: 'owner' }]
    };
    orgs.push(org);
    return { data: org };
};

// Adds someone to an org. This is going to be used to accept an invite sent
// to a user for acceptInvite.
export const addMember = async (orgId, uid, email, role) => {
    const org = orgs.find((org) => org._id === orgId);
    if (!org) {
        return { error: 'Org not found', status: 404 };
    }
    if (org.members.some((m) => m.uid === uid)) {
        return { error: 'User is already a member of this org', status: 409 };
    }
    const member = { uid: uid, email: email, role: role };
    org.members.push(member);
    return { data: member };
};

// For POST /api/orgs/:orgId/invites
export const sendInvite = async (orgId, orgName, email, role, invitedBy) => {
    const existingInvite = invites.find((invite) => invite.orgId == orgId && invite.email === email);
    if (existingInvite) {
        return { error: 'An invite is already pending for this email', status: 409 };
    }
    const invite = {
        _id: new ObjectId().toString(),
        orgId,
        orgName,
        email,
        role,
        invitedBy
    };
    invites.push(invite);
    return { data: invite };
};

// For GET /api/orgs/:orgId/invites
export const getOrgInvites = async (orgId) => {
    const orgInvites = invites.filter((invite) => invite.orgId == orgId);
    return { data: orgInvites };
};

// AN ACTUAL DATA FUNCTION
export const getAllPublicOrgs = async () => {
    const orgCollection = await organization();
    const allPublicOrgs = await orgCollection.find({ isPublic: true, personal: false }).project({ _id: 1, name: 1 }).toArray();
    return helper.dataResult(allPublicOrgs, "Could not fetch public orgs.", 500, ['_id']);
}