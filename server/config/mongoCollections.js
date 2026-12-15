import { dbConnection } from "./mongoConnection.js";

const getCollectionFn = (collectionName) => {
  let _col = undefined;

  return async () => {
    if (!_col) {
      const db = await dbConnection();
      _col = db.collection(collectionName);
    }
    return _col;
  };
};

export const user = getCollectionFn("users");
export const organization = getCollectionFn("organizations");
export const monitor = getCollectionFn("monitors");
export const log = getCollectionFn("logs");
export const incident = getCollectionFn("incidents");
export const report = getCollectionFn("reports");
export const invite = getCollectionFn("invites");
