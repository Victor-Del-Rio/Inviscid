import { ObjectId } from "mongodb";
import { organization } from "../config/mongoCollections.js";
import { validations } from "../utils/validations.js";

export const getAllOrganizations = async () => {
  try {
    const orgCollection = await organization();
    const orgs = await orgCollection.find({}).toArray();

    if (!orgs) {
      return { error: "Could not retrieve organizations from database" };
    }

    for (let i = 0; i < orgs.length; i++) {
      orgs[i]._id = orgs[i]._id.toString();
      if (orgs[i].ownerId) {
        orgs[i].ownerId = orgs[i].ownerId.toString();
      }
      if (Array.isArray(orgs[i].members)) {
        for (let j = 0; j < orgs[i].members.length; j++) {
          if (orgs[i].members[j].userId) {
            orgs[i].members[j].userId = orgs[i].members[j].userId.toString();
          }
        }
      }
    }

    return orgs;
  } catch (e) {
    return { error: e.message || "Failed to get all organizations" };
  }
};

export const getOrganizationById = async (id) => {
  if (id === undefined || id === null) {
    return { error: "Organization ID must be provided" };
  }
  if (
    !validations.isValidString(id, { minLength: 1 }) ||
    id.trim().length === 0
  ) {
    return { error: "Organization ID must be a non-empty string" };
  }

  const trimmedId = id.trim();
  if (!ObjectId.isValid(trimmedId)) {
    return { error: "Organization ID is not a valid ObjectId" };
  }

  try {
    const orgCollection = await organization();
    const org = await orgCollection.findOne({ _id: new ObjectId(trimmedId) });

    if (!org) {
      return { error: `Organization not found with id: ${trimmedId}` };
    }

    org._id = org._id.toString();
    if (org.ownerId) {
      org.ownerId = org.ownerId.toString();
    }
    if (Array.isArray(org.members)) {
      for (let i = 0; i < org.members.length; i++) {
        if (org.members[i].userId) {
          org.members[i].userId = org.members[i].userId.toString();
        }
      }
    }

    return org;
  } catch (e) {
    return { error: e.message || "Failed to get organization by ID" };
  }
};

export const createOrganization = async (
  name,
  ownerId,
  members = [],
  notificationConfig = {
    email: false,
    emailAddresses: [],
    slackWebhookUrl: "",
    discordWebhookUrl: "",
  },
  isPublic = false,
) => {
  if (name === undefined || name === null) {
    return { error: "name must be provided" };
  }
  if (
    !validations.isValidString(name, { minLength: 1 }) ||
    name.trim().length === 0
  ) {
    return { error: "name must be a non-empty string" };
  }

  if (ownerId === undefined || ownerId === null) {
    return { error: "ownerId must be provided" };
  }
  if (
    !validations.isValidString(ownerId, { minLength: 1 }) ||
    ownerId.trim().length === 0
  ) {
    return { error: "ownerId must be a non-empty string" };
  }
  const trimmedOwnerId = ownerId.trim();
  if (!ObjectId.isValid(trimmedOwnerId)) {
    return { error: "ownerId is not a valid ObjectId" };
  }

  if (members === undefined || members === null || !Array.isArray(members)) {
    return { error: "members must be an array" };
  }

  const formattedMembers = [];
  for (let i = 0; i < members.length; i++) {
    const member = members[i];
    if (!member || typeof member !== "object" || Array.isArray(member)) {
      return { error: `members[${i}] must be a valid object` };
    }
    if (
      member.userId === undefined ||
      member.userId === null ||
      typeof member.userId !== "string" ||
      member.userId.trim().length === 0
    ) {
      return { error: `members[${i}].userId must be a non-empty string` };
    }
    if (!ObjectId.isValid(member.userId.trim())) {
      return { error: `members[${i}].userId is not a valid ObjectId` };
    }
    if (
      member.role === undefined ||
      member.role === null ||
      !validations.isValidString(member.role, { minLength: 1 }) ||
      member.role.trim().length === 0
    ) {
      return { error: `members[${i}].role must be a non-empty string` };
    }

    let joinedDate = new Date();
    if (member.joinedAt !== undefined) {
      if (member.joinedAt === null) {
        return { error: `members[${i}].joinedAt must be a valid date` };
      }
      const parsedDate =
        member.joinedAt instanceof Date
          ? member.joinedAt
          : new Date(member.joinedAt);
      if (Number.isNaN(parsedDate.getTime())) {
        return { error: `members[${i}].joinedAt must be a valid date` };
      }
      joinedDate = parsedDate;
    }

    formattedMembers.push({
      userId: new ObjectId(member.userId.trim()),
      role: member.role.trim(),
      joinedAt: joinedDate,
    });
  }

  if (
    notificationConfig === undefined ||
    notificationConfig === null ||
    typeof notificationConfig !== "object" ||
    Array.isArray(notificationConfig)
  ) {
    return { error: "notificationConfig must be a valid object" };
  }

  if (typeof notificationConfig.email !== "boolean") {
    return { error: "notificationConfig.email must be a boolean" };
  }

  if (!Array.isArray(notificationConfig.emailAddresses)) {
    return { error: "notificationConfig.emailAddresses must be an array" };
  }

  const formattedEmails = [];
  for (let i = 0; i < notificationConfig.emailAddresses.length; i++) {
    const addr = notificationConfig.emailAddresses[i];
    if (typeof addr !== "string" || !validations.isValidEmail(addr.trim())) {
      return {
        error: `notificationConfig.emailAddresses[${i}] must be a valid email address`,
      };
    }
    formattedEmails.push(addr.trim().toLowerCase());
  }

  if (typeof notificationConfig.slackWebhookUrl !== "string") {
    return { error: "notificationConfig.slackWebhookUrl must be a string" };
  }
  const trimmedSlackUrl = notificationConfig.slackWebhookUrl.trim();
  if (trimmedSlackUrl.length > 0 && !validations.isValidUrl(trimmedSlackUrl)) {
    return {
      error:
        "notificationConfig.slackWebhookUrl must be a valid URL or empty string",
    };
  }

  if (typeof notificationConfig.discordWebhookUrl !== "string") {
    return { error: "notificationConfig.discordWebhookUrl must be a string" };
  }
  const trimmedDiscordUrl = notificationConfig.discordWebhookUrl.trim();
  if (
    trimmedDiscordUrl.length > 0 &&
    !validations.isValidUrl(trimmedDiscordUrl)
  ) {
    return {
      error:
        "notificationConfig.discordWebhookUrl must be a valid URL or empty string",
    };
  }

  if (typeof isPublic !== "boolean") {
    return { error: "isPublic must be a boolean" };
  }

  try {
    const orgCollection = await organization();

    const newOrg = {
      name: name.trim(),
      ownerId: new ObjectId(trimmedOwnerId),
      members: formattedMembers,
      notificationConfig: {
        email: notificationConfig.email,
        emailAddresses: formattedEmails,
        slackWebhookUrl: trimmedSlackUrl,
        discordWebhookUrl: trimmedDiscordUrl,
      },
      isPublic,
      createdAt: new Date(),
    };

    const insertInfo = await orgCollection.insertOne(newOrg);
    if (!insertInfo || !insertInfo.acknowledged || !insertInfo.insertedId) {
      return { error: "Could not create organization" };
    }

    const createdOrg = await orgCollection.findOne({
      _id: insertInfo.insertedId,
    });
    if (!createdOrg) {
      return { error: "Organization was created but could not be retrieved" };
    }

    createdOrg._id = createdOrg._id.toString();
    createdOrg.ownerId = createdOrg.ownerId.toString();
    for (let i = 0; i < createdOrg.members.length; i++) {
      createdOrg.members[i].userId = createdOrg.members[i].userId.toString();
    }

    return createdOrg;
  } catch (e) {
    return { error: e.message || "Failed to create organization" };
  }
};

export const deleteOrganization = async (id) => {
  if (id === undefined || id === null) {
    return { error: "Organization ID must be provided" };
  }
  if (
    !validations.isValidString(id, { minLength: 1 }) ||
    id.trim().length === 0
  ) {
    return { error: "Organization ID must be a non-empty string" };
  }

  const trimmedId = id.trim();
  if (!ObjectId.isValid(trimmedId)) {
    return { error: "Organization ID is not a valid ObjectId" };
  }

  try {
    const orgCollection = await organization();
    const deletedOrg = await orgCollection.findOneAndDelete({
      _id: new ObjectId(trimmedId),
    });

    if (!deletedOrg) {
      return {
        error: `Could not delete organization; no organization found with id: ${trimmedId}`,
      };
    }

    deletedOrg._id = deletedOrg._id.toString();
    if (deletedOrg.ownerId) {
      deletedOrg.ownerId = deletedOrg.ownerId.toString();
    }
    if (Array.isArray(deletedOrg.members)) {
      for (let i = 0; i < deletedOrg.members.length; i++) {
        if (deletedOrg.members[i].userId) {
          deletedOrg.members[i].userId =
            deletedOrg.members[i].userId.toString();
        }
      }
    }

    return deletedOrg;
  } catch (e) {
    return { error: e.message || "Failed to delete organization" };
  }
};

export const updateOrganization = async (id, updateFields) => {
  if (id === undefined || id === null) {
    return { error: "Organization ID must be provided" };
  }
  if (
    !validations.isValidString(id, { minLength: 1 }) ||
    id.trim().length === 0
  ) {
    return { error: "Organization ID must be a non-empty string" };
  }

  const trimmedId = id.trim();
  if (!ObjectId.isValid(trimmedId)) {
    return { error: "Organization ID is not a valid ObjectId" };
  }

  if (
    updateFields === undefined ||
    updateFields === null ||
    typeof updateFields !== "object" ||
    Array.isArray(updateFields)
  ) {
    return { error: "updateFields must be a valid non-empty object" };
  }

  if (Object.keys(updateFields).length === 0) {
    return { error: "At least one field must be provided to update" };
  }

  const updates = {};

  if (updateFields.name !== undefined) {
    if (
      updateFields.name === null ||
      !validations.isValidString(updateFields.name, { minLength: 1 }) ||
      updateFields.name.trim().length === 0
    ) {
      return { error: "name must be a non-empty string" };
    }
    updates.name = updateFields.name.trim();
  }

  if (updateFields.ownerId !== undefined) {
    if (
      updateFields.ownerId === null ||
      !validations.isValidString(updateFields.ownerId, { minLength: 1 }) ||
      updateFields.ownerId.trim().length === 0
    ) {
      return { error: "ownerId must be a non-empty string" };
    }
    if (!ObjectId.isValid(updateFields.ownerId.trim())) {
      return { error: "ownerId is not a valid ObjectId" };
    }
    updates.ownerId = new ObjectId(updateFields.ownerId.trim());
  }

  if (updateFields.members !== undefined) {
    if (updateFields.members === null || !Array.isArray(updateFields.members)) {
      return { error: "members must be an array" };
    }

    const formattedMembers = [];
    for (let i = 0; i < updateFields.members.length; i++) {
      const member = updateFields.members[i];
      if (!member || typeof member !== "object" || Array.isArray(member)) {
        return { error: `members[${i}] must be a valid object` };
      }
      if (
        member.userId === undefined ||
        member.userId === null ||
        typeof member.userId !== "string" ||
        member.userId.trim().length === 0
      ) {
        return { error: `members[${i}].userId must be a non-empty string` };
      }
      if (!ObjectId.isValid(member.userId.trim())) {
        return { error: `members[${i}].userId is not a valid ObjectId` };
      }
      if (
        member.role === undefined ||
        member.role === null ||
        !validations.isValidString(member.role, { minLength: 1 }) ||
        member.role.trim().length === 0
      ) {
        return { error: `members[${i}].role must be a non-empty string` };
      }

      let joinedDate = new Date();
      if (member.joinedAt !== undefined) {
        if (member.joinedAt === null) {
          return { error: `members[${i}].joinedAt must be a valid date` };
        }
        const parsedDate =
          member.joinedAt instanceof Date
            ? member.joinedAt
            : new Date(member.joinedAt);
        if (Number.isNaN(parsedDate.getTime())) {
          return { error: `members[${i}].joinedAt must be a valid date` };
        }
        joinedDate = parsedDate;
      }

      formattedMembers.push({
        userId: new ObjectId(member.userId.trim()),
        role: member.role.trim(),
        joinedAt: joinedDate,
      });
    }
    updates.members = formattedMembers;
  }

  if (updateFields.notificationConfig !== undefined) {
    const config = updateFields.notificationConfig;
    if (
      config === null ||
      typeof config !== "object" ||
      Array.isArray(config)
    ) {
      return { error: "notificationConfig must be a valid object" };
    }
    if (Object.keys(config).length === 0) {
      return {
        error: "notificationConfig must contain at least one field to update",
      };
    }

    if (config.email !== undefined) {
      if (typeof config.email !== "boolean") {
        return { error: "notificationConfig.email must be a boolean" };
      }
      updates["notificationConfig.email"] = config.email;
    }

    if (config.emailAddresses !== undefined) {
      if (!Array.isArray(config.emailAddresses)) {
        return { error: "notificationConfig.emailAddresses must be an array" };
      }
      const formattedEmails = [];
      for (let i = 0; i < config.emailAddresses.length; i++) {
        const addr = config.emailAddresses[i];
        if (
          typeof addr !== "string" ||
          !validations.isValidEmail(addr.trim())
        ) {
          return {
            error: `notificationConfig.emailAddresses[${i}] must be a valid email address`,
          };
        }
        formattedEmails.push(addr.trim().toLowerCase());
      }
      updates["notificationConfig.emailAddresses"] = formattedEmails;
    }

    if (config.slackWebhookUrl !== undefined) {
      if (typeof config.slackWebhookUrl !== "string") {
        return { error: "notificationConfig.slackWebhookUrl must be a string" };
      }
      const trimmedSlackUrl = config.slackWebhookUrl.trim();
      if (
        trimmedSlackUrl.length > 0 &&
        !validations.isValidUrl(trimmedSlackUrl)
      ) {
        return {
          error:
            "notificationConfig.slackWebhookUrl must be a valid URL or empty string",
        };
      }
      updates["notificationConfig.slackWebhookUrl"] = trimmedSlackUrl;
    }

    if (config.discordWebhookUrl !== undefined) {
      if (typeof config.discordWebhookUrl !== "string") {
        return {
          error: "notificationConfig.discordWebhookUrl must be a string",
        };
      }
      const trimmedDiscordUrl = config.discordWebhookUrl.trim();
      if (
        trimmedDiscordUrl.length > 0 &&
        !validations.isValidUrl(trimmedDiscordUrl)
      ) {
        return {
          error:
            "notificationConfig.discordWebhookUrl must be a valid URL or empty string",
        };
      }
      updates["notificationConfig.discordWebhookUrl"] = trimmedDiscordUrl;
    }
  }

  if (updateFields.isPublic !== undefined) {
    if (typeof updateFields.isPublic !== "boolean") {
      return { error: "isPublic must be a boolean" };
    }
    updates.isPublic = updateFields.isPublic;
  }

  if (Object.keys(updates).length === 0) {
    return { error: "No valid updatable fields were provided" };
  }

  try {
    const orgCollection = await organization();
    const updatedOrg = await orgCollection.findOneAndUpdate(
      { _id: new ObjectId(trimmedId) },
      { $set: updates },
      { returnDocument: "after" },
    );

    if (!updatedOrg) {
      return { error: `Organization not found with id: ${trimmedId}` };
    }

    updatedOrg._id = updatedOrg._id.toString();
    if (updatedOrg.ownerId) {
      updatedOrg.ownerId = updatedOrg.ownerId.toString();
    }
    if (Array.isArray(updatedOrg.members)) {
      for (let i = 0; i < updatedOrg.members.length; i++) {
        if (updatedOrg.members[i].userId) {
          updatedOrg.members[i].userId =
            updatedOrg.members[i].userId.toString();
        }
      }
    }

    return updatedOrg;
  } catch (e) {
    return { error: e.message || "Failed to update organization" };
  }
};
