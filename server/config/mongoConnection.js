import { MongoClient } from "mongodb";
import { mongoUri, mongoDatabaseName } from "./mongoSettings.js";

let _connection = undefined;
let _db = undefined;

const dbConnection = async () => {
  if (_db) return _db;

  if (!_connection) {
    _connection = await MongoClient.connect(mongoUri);
  }

  _db = _connection.db(mongoDatabaseName);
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