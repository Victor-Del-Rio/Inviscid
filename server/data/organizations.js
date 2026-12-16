import { ObjectId } from "mongodb";
import { organization, monitor, invite } from "../config/mongoCollections.js";
import * as validations from "../utils/validations.js";
import * as helpers from "../utils/helpers.js";

export const getOrgById = async (orgId) => {
  if (!validations.isValidId(orgId)) {
    return { error: "Organization ID must be a valid ObjectId", status: 400 };
  }

  const trimmedId = orgId.trim();
  const orgCollection = await organization();
  const org = await orgCollection.findOne({ _id: new ObjectId(trimmedId) });

  return helpers.dataResult(org, "Org not found", 404, ["_id"]);
};

export const createOrg = async (user, name) => {
  if (!user || typeof user !== "object" || Array.isArray(user)) {
    return { error: "user must be a valid object", status: 400 };
  }
  if (
    !validations.isValidString(user.uid, { minLength: 1 }) ||
    user.uid.trim().length === 0
  ) {
    return { error: "user.uid must be a non-empty string", status: 400 };
  }
  if (
    typeof user.email !== "string" ||
    !validations.isValidEmail(user.email.trim())
  ) {
    return {
      error: "user.email must be a valid email address string",
      status: 400,
    };
  }
  if (!validations.isValidName(name)) {
    return {
      error: "name must be a valid non-empty string (max 50 characters)",
      status: 400,
    };
  }

  const newOrg = {
    name: name.trim(),
    personal: false,
    isPublic: false,
    members: [
      {
        uid: user.uid.trim(),
        email: user.email.trim().toLowerCase(),
        role: "owner",
      },
    ],
    createdAt: new Date(),
  };

  const orgCollection = await organization();
  const insertInfo = await orgCollection.insertOne(newOrg);
  if (!insertInfo?.acknowledged || !insertInfo.insertedId) {
    return { error: "Could not create org.", status: 500 };
  }

  return helpers.dataResult(newOrg, "Could not create org.", 500, ["_id"]);
};

export const getUserOrgs = async (uid) => {
  if (
    !validations.isValidString(uid, { minLength: 1 }) ||
    uid.trim().length === 0
  ) {
    return { error: "User ID must be a non-empty string", status: 400 };
  }

  const trimmedUid = uid.trim();
  const orgCollection = await organization();
  const orgs = await orgCollection
    .find({ "members.uid": trimmedUid })
    .toArray();

  if (!orgs) {
    return { error: "Could not retrieve organizations", status: 500 };
  }

  const result = orgs.map((org) => ({
    _id: org._id,
    name: org.name,
    personal: org.personal,
    role: org.members.find((m) => m.uid === trimmedUid).role,
  }));

  return helpers.dataResult(result, "Could not retrieve organizations", 500, [
    "_id",
  ]);
};

export const guaranteePersonalOrg = async (uid, email) => {
  if (
    !validations.isValidString(uid, { minLength: 1 }) ||
    uid.trim().length === 0
  ) {
    return { error: "User ID must be a non-empty string", status: 400 };
  }
  if (typeof email !== "string" || !validations.isValidEmail(email.trim())) {
    return { error: "email must be a valid email address string", status: 400 };
  }

  const trimmedUid = uid.trim();
  const nEmail = email.trim().toLowerCase();

  const orgCollection = await organization();
  const existing = await orgCollection.findOne({
    personal: true,
    "members.uid": trimmedUid,
  });

  if (existing) {
    return helpers.dataResult(
      existing,
      "Could not retrieve personal org.",
      500,
      ["_id"],
    );
  }

  const newOrg = {
    name: "Personal",
    personal: true,
    isPublic: false,
    members: [
      {
        uid: trimmedUid,
        email: nEmail,
        role: "owner",
      },
    ],
    createdAt: new Date(),
  };

  const insertInfo = await orgCollection.insertOne(newOrg);
  if (!insertInfo?.acknowledged || !insertInfo.insertedId) {
    return { error: "Could not create personal org.", status: 500 };
  }

  return helpers.dataResult(newOrg, "Could not create personal org.", 500, [
    "_id",
  ]);
};

export const patchOrg = async (orgId, updateObj) => {
  if (!validations.isValidId(orgId)) {
    return { error: "Organization ID must be a valid ObjectId", status: 400 };
  }

  if (
    !updateObj ||
    typeof updateObj !== "object" ||
    Array.isArray(updateObj) ||
    Object.keys(updateObj).length === 0
  ) {
    return { error: "updateObj must be a non-empty object", status: 400 };
  }

  const updates = {};

  if (updateObj.name !== undefined) {
    if (!validations.isValidName(updateObj.name)) {
      return {
        error: "name must be a valid non-empty string (max 50 characters)",
        status: 400,
      };
    }
    updates.name = updateObj.name.trim();
  }

  if (updateObj.isPublic !== undefined) {
    if (typeof updateObj.isPublic !== "boolean") {
      return { error: "isPublic must be a boolean", status: 400 };
    }
    updates.isPublic = updateObj.isPublic;
  }

  if (Object.keys(updates).length === 0) {
    return { error: "No valid updatable fields were provided", status: 400 };
  }

  const trimmedId = orgId.trim();
  const orgCollection = await organization();
  const updatedOrg = await orgCollection.findOneAndUpdate(
    { _id: new ObjectId(trimmedId) },
    { $set: updates },
    { returnDocument: "after" },
  );

  return helpers.dataResult(updatedOrg, "Org not found", 404, ["_id"]);
};

export const deleteOrg = async (orgId) => {
  if (!validations.isValidId(orgId)) {
    return { error: "Organization ID must be a valid ObjectId", status: 400 };
  }

  const trimmedId = orgId.trim();
  const objectId = new ObjectId(trimmedId);

  const monitorCol = await monitor();
  await monitorCol.deleteMany({ orgId: objectId });

  const inviteCol = await invite();
  await inviteCol.deleteMany({ orgId: objectId });

  const orgCollection = await organization();
  const deletedOrg = await orgCollection.findOneAndDelete({ _id: objectId });

  if (!deletedOrg) {
    return { error: "Org not found", status: 404 };
  }

  return { data: { _id: trimmedId, deleted: true } };
};

export const changeRole = async (orgId, uid, role) => {
  if (!validations.isValidId(orgId)) {
    return { error: "Organization ID must be a valid ObjectId", status: 400 };
  }

  if (
    !validations.isValidString(uid, { minLength: 1 }) ||
    uid.trim().length === 0
  ) {
    return { error: "User ID must be a non-empty string", status: 400 };
  }

  if (
    !validations.isValidString(role, { minLength: 1 }) ||
    role.trim().length === 0
  ) {
    return { error: "role must be a non-empty string", status: 400 };
  }

  const nRole = role.trim().toLowerCase();
  if (nRole !== "member" && nRole !== "admin") {
    return { error: 'role must be either "member" or "admin"', status: 400 };
  }

  const trimmedOrgId = orgId.trim();
  const trimmedUid = uid.trim();
  const orgCollection = await organization();
  const updatedOrg = await orgCollection.findOneAndUpdate(
    { _id: new ObjectId(trimmedOrgId), "members.uid": trimmedUid },
    { $set: { "members.$.role": nRole } },
    { returnDocument: "after" },
  );

  if (!updatedOrg) {
    return { error: "Org or member not found", status: 404 };
  }

  const updatedMember = updatedOrg.members.find((m) => m.uid === trimmedUid);
  return helpers.dataResult(updatedMember, "Member not found", 404);
};

export const deleteMember = async (orgId, uid) => {
  if (!validations.isValidId(orgId)) {
    return { error: "Organization ID must be a valid ObjectId", status: 400 };
  }

  if (
    !validations.isValidString(uid, { minLength: 1 }) ||
    uid.trim().length === 0
  ) {
    return { error: "User ID must be a non-empty string", status: 400 };
  }

  const trimmedOrgId = orgId.trim();
  const trimmedUid = uid.trim();
  const orgCollection = await organization();
  const updatedOrg = await orgCollection.findOneAndUpdate(
    { _id: new ObjectId(trimmedOrgId), "members.uid": trimmedUid },
    { $pull: { members: { uid: trimmedUid } } },
  );

  if (!updatedOrg) {
    return { error: "Org or member not found", status: 404 };
  }

  return { data: { uid: trimmedUid, removed: true } };
};

export const setNotifConfig = async (orgId, notifConfig) => {
  if (!validations.isValidId(orgId)) {
    return { error: "Organization ID must be a valid ObjectId", status: 400 };
  }

  if (
    !notifConfig ||
    typeof notifConfig !== "object" ||
    Array.isArray(notifConfig)
  ) {
    return { error: "notifConfig must be a valid object", status: 400 };
  }

  if (typeof notifConfig.email !== "boolean") {
    return { error: "notifConfig.email must be a boolean", status: 400 };
  }

  if (!Array.isArray(notifConfig.emailAddresses)) {
    return {
      error: "notifConfig.emailAddresses must be an array",
      status: 400,
    };
  }

  const formattedEmails = [];
  for (let i = 0; i < notifConfig.emailAddresses.length; i++) {
    const addr = notifConfig.emailAddresses[i];
    if (typeof addr !== "string" || !validations.isValidEmail(addr.trim())) {
      return {
        error: `notifConfig.emailAddresses[${i}] must be a valid email address`,
        status: 400,
      };
    }
    formattedEmails.push(addr.trim().toLowerCase());
  }

  let slackWebhookUrl = null;
  if (notifConfig.slackWebhookUrl !== null) {
    if (
      typeof notifConfig.slackWebhookUrl !== "string" ||
      !validations.isValidSlackWebhook(notifConfig.slackWebhookUrl.trim())
    ) {
      return {
        error:
          "notifConfig.slackWebhookUrl must be a valid Slack webhook URL or null",
        status: 400,
      };
    }
    slackWebhookUrl = notifConfig.slackWebhookUrl.trim();
  }

  let discordWebhookUrl = null;
  if (notifConfig.discordWebhookUrl !== null) {
    if (
      typeof notifConfig.discordWebhookUrl !== "string" ||
      !validations.isValidUrl(notifConfig.discordWebhookUrl.trim())
    ) {
      return {
        error: "notifConfig.discordWebhookUrl must be a valid URL or null",
        status: 400,
      };
    }
    discordWebhookUrl = notifConfig.discordWebhookUrl.trim();
  }

  const cleanConfig = {
    email: notifConfig.email,
    emailAddresses: formattedEmails,
    slackWebhookUrl,
    discordWebhookUrl,
  };

  const trimmedOrgId = orgId.trim();
  const orgCollection = await organization();
  const updatedOrg = await orgCollection.findOneAndUpdate(
    { _id: new ObjectId(trimmedOrgId) },
    { $set: { notificationConfig: cleanConfig } },
    { returnDocument: "after" },
  );

  if (!updatedOrg) {
    return { error: "Org not found", status: 404 };
  }

  return helpers.dataResult(
    updatedOrg.notificationConfig,
    "Could not update notification config",
    500,
  );
};

export const sendInvite = async (orgId, orgName, email, role, invitedBy) => {
  if (!validations.isValidId(orgId)) {
    return { error: "Organization ID must be a valid ObjectId", status: 400 };
  }

  if (!validations.isValidName(orgName)) {
    return {
      error: "orgName must be a valid non-empty string (max 50 characters)",
      status: 400,
    };
  }

  if (typeof email !== "string" || !validations.isValidEmail(email.trim())) {
    return { error: "email must be a valid email address string", status: 400 };
  }

  if (
    !validations.isValidString(role, { minLength: 1 }) ||
    role.trim().length === 0
  ) {
    return { error: "role must be a non-empty string", status: 400 };
  }
  const nRole = role.trim().toLowerCase();
  if (nRole !== "member" && nRole !== "admin") {
    return { error: 'role must be either "member" or "admin"', status: 400 };
  }

  if (
    !validations.isValidString(invitedBy, { minLength: 1 }) ||
    invitedBy.trim().length === 0
  ) {
    return { error: "invitedBy must be a non-empty string", status: 400 };
  }

  const objectId = new ObjectId(orgId.trim());
  const nEmail = email.trim().toLowerCase();

  const inviteCol = await invite();
  const existingInvite = await inviteCol.findOne({
    orgId: objectId,
    email: nEmail,
  });

  if (existingInvite) {
    return {
      error: "An invite is already pending for this email",
      status: 409,
    };
  }

  const newInvite = {
    orgId: objectId,
    orgName: orgName.trim(),
    email: nEmail,
    role: nRole,
    invitedBy: invitedBy.trim(),
    createdAt: new Date(),
  };

  const insertInfo = await inviteCol.insertOne(newInvite);
  if (!insertInfo?.acknowledged || !insertInfo.insertedId) {
    return { error: "Could not create invite.", status: 500 };
  }

  return helpers.dataResult(newInvite, "Could not create invite.", 500, [
    "_id",
    "orgId",
  ]);
};

export const getOrgInvites = async (orgId) => {
  if (!validations.isValidId(orgId)) {
    return { error: "Organization ID must be a valid ObjectId", status: 400 };
  }

  const inviteCol = await invite();
  const orgInvites = await inviteCol
    .find({ orgId: new ObjectId(orgId.trim()) })
    .toArray();

  return helpers.dataResult(orgInvites, "Could not retrieve invites", 500, [
    "_id",
    "orgId",
  ]);
};

export const addMember = async (orgId, uid, email, role) => {
  if (!validations.isValidId(orgId)) {
    return { error: "Organization ID must be a valid ObjectId", status: 400 };
  }

  if (
    !validations.isValidString(uid, { minLength: 1 }) ||
    uid.trim().length === 0
  ) {
    return { error: "User ID must be a non-empty string", status: 400 };
  }

  if (typeof email !== "string" || !validations.isValidEmail(email.trim())) {
    return { error: "email must be a valid email address string", status: 400 };
  }

  if (
    !validations.isValidString(role, { minLength: 1 }) ||
    role.trim().length === 0
  ) {
    return { error: "role must be a non-empty string", status: 400 };
  }
  const nRole = role.trim().toLowerCase();
  if (nRole !== "member" && nRole !== "admin") {
    return { error: 'role must be either "member" or "admin"', status: 400 };
  }

  const trimmedOrgId = orgId.trim();
  const orgResult = await getOrgById(trimmedOrgId);
  if (orgResult.error) {
    return orgResult;
  }

  const trimmedUid = uid.trim();
  if (orgResult.data.members.some((m) => m.uid === trimmedUid)) {
    return { error: "User is already a member of this org", status: 409 };
  }

  const newMember = {
    uid: trimmedUid,
    email: email.trim().toLowerCase(),
    role: nRole,
  };

  const orgCollection = await organization();
  const updateInfo = await orgCollection.updateOne(
    { _id: new ObjectId(trimmedOrgId) },
    { $push: { members: newMember } },
  );

  if (!updateInfo?.acknowledged || updateInfo.matchedCount === 0) {
    return { error: "Could not add member to org", status: 500 };
  }

  return { data: newMember };
};

export const getAllPublicOrgs = async () => {
  const orgCollection = await organization();
  const allPublicOrgs = await orgCollection
    .find({ isPublic: true, personal: false })
    .project({ _id: 1, name: 1 })
    .toArray();
  return helpers.dataResult(
    allPublicOrgs,
    "Could not fetch public orgs.",
    500,
    ["_id"],
  );
};
