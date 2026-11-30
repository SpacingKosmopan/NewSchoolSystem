const fs = require("fs");
const path = require("path");

const DB_PATH = path.join(__dirname, "db.json");
const TEMP_PATH = path.join(__dirname, "db.tmp.json");

function loadDatabase() {
  if (!fs.existsSync(DB_PATH)) {
    throw new Error("db.json does not exist!");
  }

  return JSON.parse(fs.readFileSync(DB_PATH, "utf-8"));
}

function saveDatabase(data) {
  fs.writeFileSync(TEMP_PATH, JSON.stringify(data, null, 2), "utf-8");

  fs.renameSync(TEMP_PATH, DB_PATH);
}

module.exports = {
  loadDatabase,
  saveDatabase,
};
