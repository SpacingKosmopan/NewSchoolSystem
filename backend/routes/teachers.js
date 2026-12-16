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

// TEACHERS

router.get("/api/teachers", (req, res) => {
  res.json({ result: db.teachers });
});

router.get("/api/teachers/:id", (req, res) => {
  const teacher = findById(db.teachers, req.params.id);

  if (!teacher) {
    return res.status(404).json({ message: "Teacher not found" });
  }

  res.json({ result: teacher });
});

// GET teacher classes
router.get("/api/teachers/:id/classes", (req, res) => {
  const teacher = findById(db.teachers, req.params.id);

  if (!teacher) {
    return res.status(404).json({ message: "Teacher not found" });
  }

  const result = db.classes.filter((c) => c.tutorId === teacher.id);

  res.json({ result });
});

module.exports = router;
