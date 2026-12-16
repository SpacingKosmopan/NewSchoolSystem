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

// ASSESSMENTS

// GET class assessments
router.get("/api/classes/:id/assessments", (req, res) => {
  const classId = Number(req.params.id);

  if (!findById(db.classes, classId)) {
    return res.status(404).json({ message: "Class not found" });
  }

  const result = db.assessments.filter((a) => a.classId === classId);

  res.json({ result });
});

// POST assessment
router.post("/api/classes/:id/assessments", (req, res) => {
  const classId = Number(req.params.id);
  const { title, type, subject, weight, description } = req.body;

  if (!findById(db.classes, classId)) {
    return res.status(404).json({ message: "Class not found" });
  }

  if (
    !title ||
    !validGradeType(type) ||
    !validSubject(subject) ||
    !validWeight(weight)
  ) {
    return res.status(400).json({ message: "Invalid assessment data" });
  }

  const assessment = {
    id: nextId(db.assessments),
    classId,
    title,
    type,
    subject,
    weight,
    description: description || "",
    createdAt: new Date().toISOString(),
  };

  try {
    updateDatabase((next) => {
      next.assessments.push(assessment);
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Database save failed" });
  }

  res.status(201).json({ success: true, result: assessment });
});

module.exports = router;
