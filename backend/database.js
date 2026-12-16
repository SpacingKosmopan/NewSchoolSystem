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

const db = loadDatabase();

// HELPERS

function updateDatabase(callback) {
  const next = structuredClone(db);

  callback(next);

  saveDatabase(next);
  Object.assign(db, next);
}

function nextId(collection) {
  return collection.length > 0
    ? Math.max(...collection.map((item) => item.id)) + 1
    : 0;
}

function findById(collection, id) {
  return collection.find((item) => item.id === Number(id));
}

function validSubject(subject) {
  return Object.hasOwn(db.subjects, subject);
}

function validGradeType(type) {
  return Object.hasOwn(db.gradeTypes, type);
}

function validGrade(value) {
  return [
    "0",
    "1",
    "1+",
    "2=",
    "2-",
    "2",
    "2+",
    "3=",
    "3-",
    "3",
    "3+",
    "4=",
    "4-",
    "4",
    "4+",
    "5=",
    "5-",
    "5",
    "5+",
    "6=",
    "6",
  ].includes(value);
}

function validWeight(weight) {
  return Number.isInteger(weight) && weight >= 0;
}

function validSemester(semester) {
  return semester === 1 || semester === 2;
}

function validFinalGrade(value) {
  return ["1", "2", "3", "4", "5", "6"].includes(value);
}

module.exports = {
  db,
  updateDatabase,
  nextId,
  findById,
  validSubject,
  validGradeType,
  validGrade,
  validWeight,
  validSemester,
  validFinalGrade,
};
