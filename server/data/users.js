import { ObjectId } from "mongodb";
import { user } from "../config/mongoCollections.js";
import { validations } from "../utils/validations.js";

export const getUsers = async () => {
  const userCollection = await user();
  const users = await userCollection.find({}).toArray();
  return users;
};

export const getUserById = async (id) => {
  const userCollection = await user();
  const user = await userCollection.findOne({ _id: id });
  if (!user) {
    throw "User not found";
  }

  return user;
};

export const getUserByFirebaseUid = async (firebaseUid) => {
  const userCollection = await user();
  const user = await userCollection.findOne({ firebaseUid: firebaseUid });
  if (!user) {
    throw "User not found";
  }

  return user;
};
