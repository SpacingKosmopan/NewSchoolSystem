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

// STUDENTS

// GET student
router.get("/api/students/:id", (req, res) => {
  const result = findById(db.students, req.params.id);

  if (!result) {
    return res.status(404).json({ message: "Student not found" });
  }

  res.json({ result });
});

// GET student grades
router.get("/api/students/:id/grades", (req, res) => {
  const studentId = Number(req.params.id);

  if (!findById(db.students, studentId)) {
    return res.status(404).json({ message: "Student not found" });
  }

  const result = db.grades.filter((g) => g.studentId === studentId);

  res.json({ result });
});

module.exports = router;
