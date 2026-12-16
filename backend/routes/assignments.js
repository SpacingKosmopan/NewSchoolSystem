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

// ASSIGNMENTS

// GET class assignments
router.get("/api/classes/:id/assignments", (req, res) => {
  const classId = Number(req.params.id);

  if (!findById(db.classes, classId)) {
    return res.status(404).json({ message: "Class not found" });
  }

  const result = db.assignments.filter((a) => a.classId === classId);

  res.json({ result });
});

// GET semester assignments
router.get("/api/classes/:id/assignments/:semester", (req, res) => {
  const classId = Number(req.params.id);
  const semester = Number(req.params.semester);

  if (!findById(db.classes, classId)) {
    return res.status(404).json({ message: "Class not found" });
  }

  const result = db.assignments.filter(
    (a) => a.classId === classId && a.semester === semester,
  );

  res.json({ result });
});

// POST assignment
router.post("/api/classes/:id/assignments", (req, res) => {
  const classId = Number(req.params.id);

  const { title, subject, type, short, weight, color, semester } = req.body;
  const semesterNum = Number(semester);

  if (!findById(db.classes, classId)) {
    return res.status(404).json({ message: "Class not found" });
  }

  console.log({
    titleOk: Boolean(title),
    subjectOk: validSubject(subject),
    typeOk: validGradeType(type),
    shortOk: Boolean(short),
    weightOk: validWeight(weight),
    colorOk: /^#[0-9a-fA-F]{6}$/.test(color),
    semesterOk: semesterNum === 1 || semesterNum === 2,
  });

  if (
    !title ||
    !validSubject(subject) ||
    !validGradeType(type) ||
    !short ||
    !validWeight(weight) ||
    !/^#[0-9a-fA-F]{6}$/.test(color) ||
    !(semesterNum === 1 || semesterNum === 2)
  ) {
    return res.status(400).json({ message: "Invalid assignment data" });
  }

  const duplicate = db.assignments.some(
    (a) =>
      a.classId === classId &&
      a.subject === subject &&
      a.short.toLowerCase() === short.toLowerCase(),
  );

  if (duplicate) {
    return res.status(409).json({
      message: "Assignment short name already exists",
    });
  }

  const assignment = {
    id: nextId(db.assignments),
    classId,
    title,
    subject,
    type,
    short,
    weight,
    color,
    semester: semesterNum,
  };

  try {
    updateDatabase((next) => {
      next.assignments.push(assignment);
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Database save failed" });
  }

  res.status(201).json({ success: true, result: assignment });
});

module.exports = router;
