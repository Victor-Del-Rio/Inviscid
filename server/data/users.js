import { ObjectId } from "mongodb";
import { user } from "../config/mongoCollections.js";
import { validations } from "../utils/validations.js";

export const getAllUsers = async () => {
  try {
    const userCollection = await user();
    const users = await userCollection.find({}).toArray();

    if (!users) {
      return { error: "Could not retrieve users from database" };
    }

    for (let i = 0; i < users.length; i++) {
      users[i]._id = users[i]._id.toString();
      if (Array.isArray(users[i].organizations)) {
        for (let j = 0; j < users[i].organizations.length; j++) {
          if (users[i].organizations[j].orgId) {
            users[i].organizations[j].orgId =
              users[i].organizations[j].orgId.toString();
          }
        }
      }
    }

    return users;
  } catch (e) {
    return { error: e.message || "Failed to get all users" };
  }
};

export const getUserById = async (id) => {
  if (id === undefined || id === null) {
    return { error: "User ID must be provided" };
  }
  if (
    !validations.isValidString(id, { minLength: 1 }) ||
    id.trim().length === 0
  ) {
    return { error: "User ID must be a non-empty string" };
  }

  const trimmedId = id.trim();
  if (!ObjectId.isValid(trimmedId)) {
    return { error: "User ID is not a valid ObjectId" };
  }

  try {
    const userCollection = await user();
    const user = await userCollection.findOne({ _id: new ObjectId(trimmedId) });

    if (!user) {
      return { error: `User not found with id: ${trimmedId}` };
    }

    user._id = user._id.toString();
    if (Array.isArray(user.organizations)) {
      for (let i = 0; i < user.organizations.length; i++) {
        if (user.organizations[i].orgId) {
          user.organizations[i].orgId = user.organizations[i].orgId.toString();
        }
      }
    }

    return user;
  } catch (e) {
    return { error: e.message || "Failed to get user by ID" };
  }
};

export const createUser = async (
  firebaseUid,
  email,
  name,
  organizations = [],
) => {
  if (firebaseUid === undefined || firebaseUid === null) {
    return { error: "firebaseUid must be provided" };
  }
  if (
    !validations.isValidString(firebaseUid, { minLength: 1 }) ||
    firebaseUid.trim().length === 0
  ) {
    return { error: "firebaseUid must be a non-empty string" };
  }

  if (email === undefined || email === null) {
    return { error: "email must be provided" };
  }
  if (typeof email !== "string" || !validations.isValidEmail(email.trim())) {
    return { error: "email must be a valid email address string" };
  }

  if (name === undefined || name === null) {
    return { error: "name must be provided" };
  }
  if (
    !validations.isValidString(name, { minLength: 1 }) ||
    name.trim().length === 0
  ) {
    return { error: "name must be a non-empty string" };
  }

  if (
    organizations === undefined ||
    organizations === null ||
    !Array.isArray(organizations)
  ) {
    return { error: "organizations must be an array" };
  }

  const formattedOrgs = [];
  for (let i = 0; i < organizations.length; i++) {
    const org = organizations[i];
    if (!org || typeof org !== "object" || Array.isArray(org)) {
      return { error: `organizations[${i}] must be a valid object` };
    }
    if (
      org.orgId === undefined ||
      org.orgId === null ||
      typeof org.orgId !== "string" ||
      org.orgId.trim().length === 0
    ) {
      return { error: `organizations[${i}].orgId must be a non-empty string` };
    }
    if (!ObjectId.isValid(org.orgId.trim())) {
      return { error: `organizations[${i}].orgId is not a valid ObjectId` };
    }
    if (
      org.role === undefined ||
      org.role === null ||
      !validations.isValidString(org.role, { minLength: 1 }) ||
      org.role.trim().length === 0
    ) {
      return { error: `organizations[${i}].role must be a non-empty string` };
    }

    formattedOrgs.push({
      orgId: new ObjectId(org.orgId.trim()),
      role: org.role.trim(),
    });
  }

  const trimmedUid = firebaseUid.trim();
  const normalizedEmail = email.trim().toLowerCase();
  const trimmedName = name.trim();

  try {
    const userCollection = await user();

    const existingUser = await userCollection.findOne({
      $or: [{ firebaseUid: trimmedUid }, { email: normalizedEmail }],
    });
    if (existingUser) {
      return { error: "A user with this firebaseUid or email already exists" };
    }

    const newUser = {
      firebaseUid: trimmedUid,
      email: normalizedEmail,
      name: trimmedName,
      organizations: formattedOrgs,
      createdAt: new Date(),
    };

    const insertInfo = await userCollection.insertOne(newUser);
    if (!insertInfo || !insertInfo.acknowledged || !insertInfo.insertedId) {
      return { error: "Could not create user" };
    }

    const createdUser = await userCollection.findOne({
      _id: insertInfo.insertedId,
    });
    if (!createdUser) {
      return { error: "User was created but could not be retrieved" };
    }

    createdUser._id = createdUser._id.toString();
    for (let i = 0; i < createdUser.organizations.length; i++) {
      createdUser.organizations[i].orgId =
        createdUser.organizations[i].orgId.toString();
    }

    return createdUser;
  } catch (e) {
    return { error: e.message || "Failed to create user" };
  }
};

export const deleteUser = async (id) => {
  if (id === undefined || id === null) {
    return { error: "User ID must be provided" };
  }
  if (
    !validations.isValidString(id, { minLength: 1 }) ||
    id.trim().length === 0
  ) {
    return { error: "User ID must be a non-empty string" };
  }

  const trimmedId = id.trim();
  if (!ObjectId.isValid(trimmedId)) {
    return { error: "User ID is not a valid ObjectId" };
  }

  try {
    const userCollection = await user();
    const deletedUser = await userCollection.findOneAndDelete({
      _id: new ObjectId(trimmedId),
    });

    if (!deletedUser) {
      return {
        error: `Could not delete user; no user found with id: ${trimmedId}`,
      };
    }

    deletedUser._id = deletedUser._id.toString();
    if (Array.isArray(deletedUser.organizations)) {
      for (let i = 0; i < deletedUser.organizations.length; i++) {
        if (deletedUser.organizations[i].orgId) {
          deletedUser.organizations[i].orgId =
            deletedUser.organizations[i].orgId.toString();
        }
      }
    }

    return deletedUser;
  } catch (e) {
    return { error: e.message || "Failed to delete user" };
  }
};

export const updateUser = async (id, updateFields) => {
  if (id === undefined || id === null) {
    return { error: "User ID must be provided" };
  }
  if (
    !validations.isValidString(id, { minLength: 1 }) ||
    id.trim().length === 0
  ) {
    return { error: "User ID must be a non-empty string" };
  }

  const trimmedId = id.trim();
  if (!ObjectId.isValid(trimmedId)) {
    return { error: "User ID is not a valid ObjectId" };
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

  if (updateFields.firebaseUid !== undefined) {
    if (
      updateFields.firebaseUid === null ||
      !validations.isValidString(updateFields.firebaseUid, { minLength: 1 }) ||
      updateFields.firebaseUid.trim().length === 0
    ) {
      return { error: "firebaseUid must be a non-empty string" };
    }
    updates.firebaseUid = updateFields.firebaseUid.trim();
  }

  if (updateFields.email !== undefined) {
    if (
      updateFields.email === null ||
      typeof updateFields.email !== "string" ||
      !validations.isValidEmail(updateFields.email.trim())
    ) {
      return { error: "email must be a valid email address string" };
    }
    updates.email = updateFields.email.trim().toLowerCase();
  }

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

  if (updateFields.organizations !== undefined) {
    if (
      updateFields.organizations === null ||
      !Array.isArray(updateFields.organizations)
    ) {
      return { error: "organizations must be an array" };
    }

    const formattedOrgs = [];
    for (let i = 0; i < updateFields.organizations.length; i++) {
      const org = updateFields.organizations[i];
      if (!org || typeof org !== "object" || Array.isArray(org)) {
        return { error: `organizations[${i}] must be a valid object` };
      }
      if (
        org.orgId === undefined ||
        org.orgId === null ||
        typeof org.orgId !== "string" ||
        org.orgId.trim().length === 0
      ) {
        return {
          error: `organizations[${i}].orgId must be a non-empty string`,
        };
      }
      if (!ObjectId.isValid(org.orgId.trim())) {
        return { error: `organizations[${i}].orgId is not a valid ObjectId` };
      }
      if (
        org.role === undefined ||
        org.role === null ||
        !validations.isValidString(org.role, { minLength: 1 }) ||
        org.role.trim().length === 0
      ) {
        return { error: `organizations[${i}].role must be a non-empty string` };
      }

      formattedOrgs.push({
        orgId: new ObjectId(org.orgId.trim()),
        role: org.role.trim(),
      });
    }
    updates.organizations = formattedOrgs;
  }

  if (Object.keys(updates).length === 0) {
    return { error: "No valid updatable fields were provided" };
  }

  try {
    const userCollection = await user();
    const updatedUser = await userCollection.findOneAndUpdate(
      { _id: new ObjectId(trimmedId) },
      { $set: updates },
      { returnDocument: "after" },
    );

    if (!updatedUser) {
      return { error: `User not found with id: ${trimmedId}` };
    }

    updatedUser._id = updatedUser._id.toString();
    if (Array.isArray(updatedUser.organizations)) {
      for (let i = 0; i < updatedUser.organizations.length; i++) {
        if (updatedUser.organizations[i].orgId) {
          updatedUser.organizations[i].orgId =
            updatedUser.organizations[i].orgId.toString();
        }
      }
    }

    return updatedUser;
  } catch (e) {
    return { error: e.message || "Failed to update user" };
  }
};
