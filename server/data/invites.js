import { ObjectId } from "mongodb";
import { invite } from "../config/mongoCollections.js";
import { addMember } from "./organizations.js";
import * as validations from "../utils/validations.js";
import * as helpers from "../utils/helpers.js";

export const getUserInvites = async (email) => {
  if (
    !validations.isValidString(email, { minLength: 1 }) ||
    email.trim().length === 0
  ) {
    return { error: "email must be a non-empty string", status: 400 };
  }

  const nEmail = email.trim().toLowerCase();
  const inviteCollection = await invite();
  const userInvites = await inviteCollection
    .find({ email: nEmail })
    .toArray();

  return helpers.dataResult(userInvites, "Could not retrieve invites", 500, [
    "_id",
    "orgId",
  ]);
};

export const getInviteById = async (inviteId) => {
  if (!validations.isValidId(inviteId)) {
    return { error: "Invite ID must be a valid ObjectId", status: 400 };
  }

  const trimmedId = inviteId.trim();
  const inviteCollection = await invite();
  const foundInvite = await inviteCollection.findOne({ _id: new ObjectId(trimmedId) });

  return helpers.dataResult(foundInvite, "Invite not found", 404, [
    "_id",
    "orgId",
  ]);
};

export const acceptInvitation = async (inviteId, user) => {
  if (!validations.isValidId(inviteId)) {
    return { error: "Invite ID must be a valid ObjectId", status: 400 };
  }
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

  const inviteResult = await getInviteById(inviteId.trim());
  if (inviteResult.error) {
    return inviteResult;
  }

  const foundInvite = inviteResult.data;

  const memberResult = await addMember(
    foundInvite.orgId,
    user.uid.trim(),
    user.email.trim().toLowerCase(),
    foundInvite.role,
  );
  if (memberResult.error) {
    return memberResult;
  }

  const inviteCollection = await invite();
  const deleteInfo = await inviteCollection.deleteOne({
    _id: new ObjectId(foundInvite._id),
  });
  if (!deleteInfo?.acknowledged || deleteInfo.deletedCount === 0) {
    return { error: "Could not delete invite after accepting", status: 500 };
  }

  return {
    data: {
      orgId: foundInvite.orgId,
      orgName: foundInvite.orgName,
      role: foundInvite.role,
    },
  };
};

export const declineInvitation = async (inviteId, user) => {
  if (!validations.isValidId(inviteId)) {
    return { error: "Invite ID must be a valid ObjectId", status: 400 };
  }

  const trimmedId = inviteId.trim();
  const inviteCollection = await invite();
  const deletedInvite = await inviteCollection.findOneAndDelete({
    _id: new ObjectId(trimmedId),
  });

  if (!deletedInvite) {
    return { error: "Invite not found", status: 404 };
  }

  return { data: { _id: trimmedId, declined: true } };
};

export const deleteInviteById = async (inviteId) => {
  if (!validations.isValidId(inviteId)) {
    return { error: "Invite ID must be a valid ObjectId", status: 400 };
  }

  const trimmedId = inviteId.trim();
  const inviteCollection = await invite();
  const deletedInvite = await inviteCollection.findOneAndDelete({
    _id: new ObjectId(trimmedId),
  });

  if (!deletedInvite) {
    return { error: "Invite not found", status: 404 };
  }

  return { data: { _id: trimmedId, deleted: true } };
};
