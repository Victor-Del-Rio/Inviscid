import { ObjectId } from "mongodb";
import { organization } from "../config/mongoCollections.js";
import { validations } from "../utils/validations.js";

export const getOrganizations = async () => {
  const organizationCollection = await organization();
  const organizations = await organizationCollection.find({}).toArray();
  return organizations;
};

export const getOrganizationById = async (id) => {
  const organizationCollection = await organization();
  const organization = await organizationCollection.findOne({ _id: id });
  if (!organization) {
    throw "Organization not found";
  }

  return organization;
};
