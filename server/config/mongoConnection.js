import { MongoClient } from "mongodb";
import { dbSettings } from "./settings.js";

let _connection = undefined;
let _db = undefined;

const dbConnection = async () => {
  if (_db) return _db;

  if (!_connection) {
    _connection = await MongoClient.connect(dbSettings.serverUrl);
  }

  _db = _connection.db(dbSettings.dbName);
  return _db;
};

const closeConnection = async () => {
  if (_connection) {
    await _connection.close();
    _connection = undefined;
    _db = undefined;
  }
};

export { dbConnection, closeConnection };
