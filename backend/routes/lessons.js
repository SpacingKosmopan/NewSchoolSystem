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

// LESSONS

// GET class lessons
router.get("/api/classes/:id/lessons", (req, res) => {
  const classId = Number(req.params.id);

  if (!findById(db.classes, classId)) {
    return res.status(404).json({ message: "Class not found" });
  }

  const result = db.lessons
    .filter((l) => l.classId === classId)
    .sort((a, b) => {
      return (
        a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime)
      );
    });

  res.json({ result });
});

// GET single lesson
router.get("/api/lessons/:id", (req, res) => {
  const result = findById(db.lessons, req.params.id);

  if (!result) {
    return res.status(404).json({ message: "Lesson not found" });
  }

  res.json({ result });
});

// POST create lesson
router.post("/api/classes/:id/lessons", (req, res) => {
  const classId = Number(req.params.id);

  const { teacherId, subject, date, startTime, endTime, topic } = req.body;

  const schoolClass = findById(db.classes, classId);
  const teacher = findById(db.teachers, teacherId);

  if (!schoolClass) {
    return res.status(404).json({ message: "Class not found" });
  }

  if (!teacher || !teacher.schoolId.includes(schoolClass.schoolId)) {
    return res.status(400).json({ message: "Invalid teacher" });
  }

  if (!validSubject(subject) || !teacher.subjects.includes(subject)) {
    return res.status(400).json({ message: "Invalid subject" });
  }

  if (
    !date ||
    !startTime ||
    !endTime ||
    !topic ||
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    !/^\d{2}:\d{2}$/.test(startTime) ||
    !/^\d{2}:\d{2}$/.test(endTime) ||
    startTime >= endTime
  ) {
    return res.status(400).json({ message: "Invalid lesson data" });
  }

  const lesson = {
    id: nextId(db.lessons),
    classId,
    teacherId,
    subject,
    date,
    startTime,
    endTime,
    topic,
    createdAt: new Date().toISOString(),
  };

  try {
    updateDatabase((next) => {
      next.lessons.push(lesson);
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Database save failed" });
  }

  res.status(201).json({ success: true, result: lesson });
});

// PUT update lesson
router.put("/api/lessons/:id", (req, res) => {
  const lessonId = Number(req.params.id);
  const lesson = findById(db.lessons, lessonId);

  if (!lesson) {
    return res.status(404).json({ message: "Lesson not found" });
  }

  const updated = {
    ...lesson,
    ...req.body,
    id: lesson.id,
    classId: lesson.classId,
    teacherId: lesson.teacherId,
    createdAt: lesson.createdAt,
  };

  if (
    !validSubject(updated.subject) ||
    !updated.topic ||
    !/^\d{4}-\d{2}-\d{2}$/.test(updated.date) ||
    !/^\d{2}:\d{2}$/.test(updated.startTime) ||
    !/^\d{2}:\d{2}$/.test(updated.endTime) ||
    updated.startTime >= updated.endTime
  ) {
    return res.status(400).json({ message: "Invalid lesson data" });
  }

  try {
    updateDatabase((next) => {
      const index = next.lessons.findIndex((l) => l.id === lessonId);
      next.lessons[index] = updated;
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Database save failed" });
  }

  res.json({ success: true, result: updated });
});

module.exports = router;
