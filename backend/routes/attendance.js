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

// ATTENDANCE

// GET lesson attendance
router.get("/api/lessons/:id/attendance", (req, res) => {
  const lessonId = Number(req.params.id);

  if (!findById(db.lessons, lessonId)) {
    return res.status(404).json({ message: "Lesson not found" });
  }

  const result = db.attendance.find((a) => a.lessonId === lessonId);

  res.json({
    result: result || {
      id: null,
      lessonId,
      statuses: [],
    },
  });
});

// PUT lesson attendance
router.put("/api/lessons/:id/attendance", (req, res) => {
  const lessonId = Number(req.params.id);
  const { statuses } = req.body;

  const lesson = findById(db.lessons, lessonId);

  if (!lesson) {
    return res.status(404).json({ message: "Lesson not found" });
  }

  if (!Array.isArray(statuses)) {
    return res.status(400).json({ message: "Statuses array required" });
  }

  const classStudents = db.students.filter((s) => s.classId === lesson.classId);

  const seen = new Set();

  for (const item of statuses) {
    if (
      !classStudents.some((s) => s.id === item.studentId) ||
      !Object.hasOwn(db.attendanceStatuses, item.status) ||
      seen.has(item.studentId)
    ) {
      return res.status(400).json({ message: "Invalid attendance data" });
    }

    seen.add(item.studentId);
  }

  const existing = db.attendance.find((a) => a.lessonId === lessonId);

  const record = {
    id: existing ? existing.id : nextId(db.attendance),
    lessonId,
    statuses,
  };

  try {
    updateDatabase((next) => {
      const index = next.attendance.findIndex((a) => a.lessonId === lessonId);

      if (index === -1) {
        next.attendance.push(record);
      } else {
        next.attendance[index] = record;
      }
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Database save failed" });
  }

  res.json({ success: true, result: record });
});

module.exports = router;
