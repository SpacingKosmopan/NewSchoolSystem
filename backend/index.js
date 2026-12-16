// RUN: nodemon ./index.js

const express = require("express");
const cors = require("cors");
const path = require("path");
const fs = require("fs");

const app = express();
const PORT = 3000;

const {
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
} = require("./database");

app.use(cors());
app.use(express.json());

// HOME

app.get("/", (req, res) => {
  res.send("School API is working!");
});

app.listen(PORT, () => {
  console.log(`Serwer działa na porcie ${PORT}`);
});

// EXPORTS
module.exports = { db, findById };

// Automatyczne podpięcie wszystkich routerów z folderu ./routes
const routesPath = path.join(__dirname, "routes");
fs.readdirSync(routesPath).forEach((file) => {
  if (file.endsWith(".js")) {
    const router = require(path.join(routesPath, file));
    app.use(router);
  }
});
