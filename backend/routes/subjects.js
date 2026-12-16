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
} = require("../database.js");
const express = require("express");
const router = express.Router();

// SUBJECTS

router.get("/api/subjects", (req, res) => {
  res.json({ result: db.subjects });
});

router.get("/api/grade-types", (req, res) => {
  res.json({ result: db.gradeTypes });
});

module.exports = router;
