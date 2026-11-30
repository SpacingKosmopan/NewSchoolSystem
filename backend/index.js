// RUN: nodemon ./index.js

const express = require("express");
const cors = require("cors");

const { loadDatabase, saveDatabase } = require("./database");

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

let db = loadDatabase();

// HELPERS

function updateDatabase(callback) {
  const next = structuredClone(db);

  callback(next);

  saveDatabase(next);
  db = next;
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
  return Number.isFinite(value) && value >= 1 && value <= 6;
}

function validWeight(weight) {
  return Number.isInteger(weight) && weight >= 1;
}

// HOME

app.get("/", (req, res) => {
  res.send("School API is working!");
});

// SCHOOLS

// GET all schools
app.get("/api/schools", (req, res) => {
  res.json({ result: db.schools });
});

// GET school
app.get("/api/schools/:id", (req, res) => {
  const school = findById(db.schools, req.params.id);

  if (!school) {
    return res.status(404).json({ message: "School not found" });
  }

  res.json({ result: school });
});

// GET school classes
app.get("/api/schools/:id/classes", (req, res) => {
  const school = findById(db.schools, req.params.id);

  if (!school) {
    return res.status(404).json({ message: "School not found" });
  }

  const result = db.classes.filter((c) => c.schoolId === school.id);

  res.json({ result });
});

// SUBJECTS

app.get("/api/subjects", (req, res) => {
  res.json({ result: db.subjects });
});

app.get("/api/grade-types", (req, res) => {
  res.json({ result: db.gradeTypes });
});

// TEACHERS

app.get("/api/teachers", (req, res) => {
  res.json({ result: db.teachers });
});

app.get("/api/teachers/:id", (req, res) => {
  const teacher = findById(db.teachers, req.params.id);

  if (!teacher) {
    return res.status(404).json({ message: "Teacher not found" });
  }

  res.json({ result: teacher });
});

// GET teacher classes
app.get("/api/teachers/:id/classes", (req, res) => {
  const teacher = findById(db.teachers, req.params.id);

  if (!teacher) {
    return res.status(404).json({ message: "Teacher not found" });
  }

  const result = db.classes.filter((c) => c.tutorId === teacher.id);

  res.json({ result });
});

// CLASSES

// GET class
app.get("/api/classes/:id", (req, res) => {
  const result = findById(db.classes, req.params.id);

  if (!result) {
    return res.status(404).json({ message: "Class not found" });
  }

  res.json({ result });
});

// GET class students
app.get("/api/classes/:id/students", (req, res) => {
  const classId = Number(req.params.id);

  if (!findById(db.classes, classId)) {
    return res.status(404).json({ message: "Class not found" });
  }

  const result = db.students.filter((s) => s.classId === classId);

  res.json({ result });
});

// STUDENTS

// GET student
app.get("/api/students/:id", (req, res) => {
  const result = findById(db.students, req.params.id);

  if (!result) {
    return res.status(404).json({ message: "Student not found" });
  }

  res.json({ result });
});

// GET student grades
app.get("/api/students/:id/grades", (req, res) => {
  const studentId = Number(req.params.id);

  if (!findById(db.students, studentId)) {
    return res.status(404).json({ message: "Student not found" });
  }

  const result = db.grades.filter((g) => g.studentId === studentId);

  res.json({ result });
});

// LESSONS

// GET class lessons
app.get("/api/classes/:id/lessons", (req, res) => {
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
app.get("/api/lessons/:id", (req, res) => {
  const result = findById(db.lessons, req.params.id);

  if (!result) {
    return res.status(404).json({ message: "Lesson not found" });
  }

  res.json({ result });
});

// POST create lesson
app.post("/api/classes/:id/lessons", (req, res) => {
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
app.put("/api/lessons/:id", (req, res) => {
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

// ASSESSMENTS

// GET class assessments
app.get("/api/classes/:id/assessments", (req, res) => {
  const classId = Number(req.params.id);

  if (!findById(db.classes, classId)) {
    return res.status(404).json({ message: "Class not found" });
  }

  const result = db.assessments.filter((a) => a.classId === classId);

  res.json({ result });
});

// POST assessment
app.post("/api/classes/:id/assessments", (req, res) => {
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

// ASSIGNMENTS

// GET class assignments
app.get("/api/classes/:id/assignments", (req, res) => {
  const classId = Number(req.params.id);

  if (!findById(db.classes, classId)) {
    return res.status(404).json({ message: "Class not found" });
  }

  const result = db.assignments.filter((a) => a.classId === classId);

  res.json({ result });
});

// POST assignment
app.post("/api/classes/:id/assignments", (req, res) => {
  const classId = Number(req.params.id);

  const { title, subject, type, short, weight, color } = req.body;

  if (!findById(db.classes, classId)) {
    return res.status(404).json({ message: "Class not found" });
  }

  if (
    !title ||
    !validSubject(subject) ||
    !validGradeType(type) ||
    !short ||
    !validWeight(weight) ||
    !/^#[0-9a-fA-F]{6}$/.test(color)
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

// GRADES

// GET grades for assignment
app.get("/api/assignments/:id/grades", (req, res) => {
  const assignmentId = Number(req.params.id);

  if (!findById(db.assignments, assignmentId)) {
    return res.status(404).json({ message: "Assignment not found" });
  }

  const result = db.grades.filter((g) => g.assignmentId === assignmentId);

  res.json({ result });
});

// POST batch grades
app.post("/api/assignments/:id/grades", (req, res) => {
  const assignmentId = Number(req.params.id);
  const { grades } = req.body;

  const assignment = findById(db.assignments, assignmentId);

  if (!assignment) {
    return res.status(404).json({ message: "Assignment not found" });
  }

  if (!Array.isArray(grades) || grades.length === 0) {
    return res.status(400).json({ message: "Grades array required" });
  }

  const seenStudents = new Set();

  for (const item of grades) {
    const student = findById(db.students, item.studentId);

    if (
      !student ||
      student.classId !== assignment.classId ||
      !validGrade(item.value) ||
      seenStudents.has(item.studentId)
    ) {
      return res.status(400).json({
        message: "Invalid or duplicate student grade",
      });
    }

    seenStudents.add(item.studentId);
  }

  const createdGrades = grades.map((item) => ({
    id: nextId(db.grades) + grades.indexOf(item),
    studentId: item.studentId,
    assignmentId,
    value: item.value,
    comment: item.comment || "",
    createdAt: new Date().toISOString(),
    improvements: [],
  }));

  try {
    updateDatabase((next) => {
      next.grades.push(...createdGrades);
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Database save failed" });
  }

  res.status(201).json({
    success: true,
    result: createdGrades,
  });
});

// PUT single grade
app.put("/api/grades/:id", (req, res) => {
  const gradeId = Number(req.params.id);
  const grade = findById(db.grades, gradeId);

  if (!grade) {
    return res.status(404).json({ message: "Grade not found" });
  }

  const { value, comment } = req.body;

  if (!validGrade(value)) {
    return res.status(400).json({ message: "Invalid grade value" });
  }

  const updated = {
    ...grade,
    value,
    comment: comment ?? grade.comment,
  };

  try {
    updateDatabase((next) => {
      const index = next.grades.findIndex((g) => g.id === gradeId);
      next.grades[index] = updated;
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Database save failed" });
  }

  res.json({ success: true, result: updated });
});

// DELETE grade
app.delete("/api/grades/:id", (req, res) => {
  const gradeId = Number(req.params.id);

  if (!findById(db.grades, gradeId)) {
    return res.status(404).json({ message: "Grade not found" });
  }

  try {
    updateDatabase((next) => {
      next.grades = next.grades.filter((g) => g.id !== gradeId);
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Database save failed" });
  }

  res.json({ success: true });
});

// ATTENDANCE

// GET lesson attendance
app.get("/api/lessons/:id/attendance", (req, res) => {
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
app.put("/api/lessons/:id/attendance", (req, res) => {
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

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
