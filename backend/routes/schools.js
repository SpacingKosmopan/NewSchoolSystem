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

// SCHOOLS

// GET all schools
router.get("/api/schools", (req, res) => {
  res.json({ result: db.schools });
});

// GET school
router.get("/api/schools/:id", (req, res) => {
  const school = findById(db.schools, req.params.id);

  if (!school) {
    return res.status(404).json({ message: "School not found" });
  }

  res.json({ result: school });
});

// GET school classes
router.get("/api/schools/:id/classes", (req, res) => {
  const school = findById(db.schools, req.params.id);

  if (!school) {
    return res.status(404).json({ message: "School not found" });
  }

  const result = db.classes.filter((c) => c.schoolId === school.id);

  res.json({ result });
});

module.exports = router;
