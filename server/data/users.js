import { user } from "../config/mongoCollections.js";
import * as validations from "../utils/validations.js";
import * as helpers from "../utils/helpers.js";

export const getAllUsers = async () => {
  const userCollection = await user();
  const users = await userCollection.find({}).toArray();
  return helpers.dataResult(users, "Could not retrieve users", 500, ["_id"]);
};

export const getUserById = async (uid) => {
  if (
    !validations.isValidString(uid, { minLength: 1 }) ||
    uid.trim().length === 0
  ) {
    return { error: "User ID must be a non-empty string", status: 400 };
  }

  const trimmedUid = uid.trim();
  const userCollection = await user();
  const foundUser = await userCollection.findOne({ firebaseUid: trimmedUid });

  return helpers.dataResult(
    foundUser,
    `User not found with uid: ${trimmedUid}`,
    404,
    ["_id"],
  );
};

export const createUser = async (firebaseUid, email, name) => {
  if (
    !validations.isValidString(firebaseUid, { minLength: 1 }) ||
    firebaseUid.trim().length === 0
  ) {
    return { error: "firebaseUid must be a non-empty string", status: 400 };
  }
  if (typeof email !== "string" || !validations.isValidEmail(email.trim())) {
    return { error: "email must be a valid email address string", status: 400 };
  }
  if (!validations.isValidName(name)) {
    return {
      error: "name must be a valid non-empty string (max 50 characters)",
      status: 400,
    };
  }

  const trimmedUid = firebaseUid.trim();
  const nEmail = email.trim().toLowerCase();
  const trimmedName = name.trim();

  const userCollection = await user();
  const existingUser = await userCollection.findOne({
    $or: [{ firebaseUid: trimmedUid }, { email: nEmail }],
  });
  if (existingUser) {
    return {
      error: "A user with this firebaseUid or email already exists",
      status: 409,
    };
  }

  const newUser = {
    firebaseUid: trimmedUid,
    email: nEmail,
    name: trimmedName,
    createdAt: new Date(),
  };

  const insertInfo = await userCollection.insertOne(newUser);
  if (!insertInfo?.acknowledged || !insertInfo.insertedId) {
    return { error: "Could not create user", status: 500 };
  }

  return helpers.dataResult(
    { _id: insertInfo.insertedId, ...newUser },
    "Could not create user",
    500,
    ["_id"],
  );
};

export const deleteUser = async (uid) => {
  if (
    !validations.isValidString(uid, { minLength: 1 }) ||
    uid.trim().length === 0
  ) {
    return { error: "User ID must be a non-empty string", status: 400 };
  }

  const trimmedUid = uid.trim();
  const userCollection = await user();
  const deletedUser = await userCollection.findOneAndDelete({
    firebaseUid: trimmedUid,
  });

  return helpers.dataResult(
    deletedUser,
    `User not found with uid: ${trimmedUid}`,
    404,
    ["_id"],
  );
};

export const updateUser = async (uid, updateFields) => {
  if (
    !validations.isValidString(uid, { minLength: 1 }) ||
    uid.trim().length === 0
  ) {
    return { error: "User ID must be a non-empty string", status: 400 };
  }
  if (
    !updateFields ||
    typeof updateFields !== "object" ||
    Array.isArray(updateFields) ||
    Object.keys(updateFields).length === 0
  ) {
    return { error: "updateFields must be a non-empty object", status: 400 };
  }

  const updates = {};

  if (updateFields.email !== undefined) {
    if (
      typeof updateFields.email !== "string" ||
      !validations.isValidEmail(updateFields.email.trim())
    ) {
      return {
        error: "email must be a valid email address string",
        status: 400,
      };
    }
    updates.email = updateFields.email.trim().toLowerCase();
  }

  if (updateFields.name !== undefined) {
    if (!validations.isValidName(updateFields.name)) {
      return {
        error: "name must be a valid non-empty string (max 50 characters)",
        status: 400,
      };
    }
    updates.name = updateFields.name.trim();
  }

  if (Object.keys(updates).length === 0) {
    return { error: "No valid updatable fields were provided", status: 400 };
  }

  const trimmedUid = uid.trim();
  const userCollection = await user();

  if (updates.email) {
    const emailConflict = await userCollection.findOne({
      email: updates.email,
      firebaseUid: { $ne: trimmedUid },
    });
    if (emailConflict) {
      return {
        error: "Email is already in use by another account",
        status: 409,
      };
    }
  }

  const updatedUser = await userCollection.findOneAndUpdate(
    { firebaseUid: trimmedUid },
    { $set: updates },
    { returnDocument: "after" },
  );

  return helpers.dataResult(
    updatedUser,
    `User not found with uid: ${trimmedUid}`,
    404,
    ["_id"],
  );
};
