const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

const DB_PATH = path.join(__dirname, "db.json");

function loadDatabase() {
  const data = fs.readFileSync(DB_PATH, "utf-8");
  return JSON.parse(data);
}

function saveDatabase() {
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), "utf-8");
}

let db = loadDatabase();

///

app.get("/api/classes/:id/students", (req, res) => {
  const id = Number(req.params.id);

  if (!db.classes.find((c) => c.id === id)) {
    return res.status(404).json({ message: "Class not found" });
  }

  const result = db.students.filter((s) => s.classId === id);

  if (result.length === 0) {
    return res.status(404).json({ message: "No students found" });
  }

  res.json({ result });
});

app.get("/api/classes/:id", (req, res) => {
  const classId = Number(req.params.id);

  const result = db.classes.find((c) => c.id === classId);

  if (!result) {
    return res.status(404).json({ message: "Class not found" });
  }

  res.json({ result });
});

app.get("/api/students/:id/grades", (req, res) => {
  const studentId = Number(req.params.id);

  if (!db.students.some((s) => s.id === studentId)) {
    return res.status(404).json({
      message: "Student not found",
    });
  }

  const result = db.grades.filter((g) => g.studentId === studentId);

  res.json({ result });
});

app.post("/api/students/:id/grades", (req, res) => {
  const studentId = Number(req.params.id);
  const { grade, weight, subject, comment } = req.body;

  const student = db.students.find((s) => s.id === studentId);

  if (!student) {
    return res.status(404).json({
      message: "Student not found",
    });
  }

  if (
    !Number.isFinite(Number(grade)) ||
    Number(grade) < 1 ||
    Number(grade) > 6 ||
    !Number.isInteger(Number(weight)) ||
    Number(weight) < 1 ||
    !Object.hasOwn(db.subjects, subject)
  ) {
    return res.status(400).json({
      message: "Invalid data",
    });
  }

  const newGrade = {
    id: db.grades.length > 0 ? Math.max(...db.grades.map((g) => g.id)) + 1 : 0,
    studentId,
    subject,
    grade: Number(grade),
    weight: Number(weight),
    comment: comment || "",
    createdAt: new Date().toISOString(),
  };

  db.grades.push(newGrade);

  saveDatabase();

  res.status(201).json({
    success: true,
    result: newGrade,
  });
});

app.get("/api/students/:id/grades/:subject", (req, res) => {
  const studentId = Number(req.params.id);

  if (!db.students.find((s) => s.id === studentId)) {
    return res.status(404).json({ message: "Student not found" });
  }

  const subjectKey = req.params.subject.toUpperCase();

  if (!db.subjects[subjectKey]) {
    return res.status(400).json({ message: "Invalid subject name" });
  }

  const subjectName = db.subjects[subjectKey];

  const studentGrades = db.grades[studentId] || [];

  const result = studentGrades.filter((g) => g.subject === subjectName);

  res.json({ result });
});

app.get("/api/subjects", (req, res) => {
  res.json({ result: db.subjects });
});

app.get("/api/students/:id", (req, res) => {
  const studentId = Number(req.params.id);

  const result = db.students.find((s) => s.id === studentId);

  if (!result) {
    return res.status(404).json({ message: "Student not found" });
  }

  res.json({ result });
});
