import { invites, orgs, addMember } from './orgData.js';

export const acceptInvitation = async (inviteId) => {
    const invitation = invites.find((invite) => invite._id.toString() === inviteId);
    const index = invites.findIndex((invite) => invite._id.toString() === inviteId);
    if (!invitation) {
        return { error: "Could not find invitation.", status: 404 };
    }
    let org = orgs.find((org) => org._id === invitation._id);

};