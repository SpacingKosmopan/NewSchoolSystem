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

// FINAL GRADING

// GET final grades for class
router.get("/api/classes/:id/final-grades", (req, res) => {
  const classId = Number(req.params.id);
  const semester = Number(req.query.semester);
  const subject = req.query.subject;

  const schoolClass = findById(db.classes, classId);

  if (!schoolClass) {
    return res.status(404).json({ message: "Class not found" });
  }

  if (req.query.semester !== undefined && !validSemester(semester)) {
    return res.status(400).json({ message: "Invalid semester" });
  }

  if (subject !== undefined && !validSubject(subject)) {
    return res.status(400).json({ message: "Invalid subject" });
  }

  const result = (db.finalGrades || []).filter(
    (grade) =>
      grade.classId === classId &&
      grade.schoolYear === schoolClass.schoolYear &&
      (req.query.semester === undefined || grade.semester === semester) &&
      (subject === undefined || grade.subject === subject),
  );

  res.json({ result });
});

// GET final grades for student
router.get("/api/students/:id/final-grades", (req, res) => {
  const studentId = Number(req.params.id);
  const student = findById(db.students, studentId);

  if (!student) {
    return res.status(404).json({ message: "Student not found" });
  }

  const result = (db.finalGrades || []).filter(
    (grade) => grade.studentId === studentId,
  );

  res.json({ result });
});

// GET final grade by id
router.get("/api/final-grades/:id", (req, res) => {
  const gradeId = Number(req.params.id);
  const grade = findById(db.finalGrades || [], gradeId);

  if (!grade) {
    return res.status(404).json({ message: "Final grade not found" });
  }

  res.json({ result: grade });
});

/*
{
  "subject": "ASTRONOMY",
  "semester": 1,
  "predicted": "4",
  "final": 5
}
*/
router.post("/api/students/:studentId/final-grades", (req, res) => {
  const studentId = Number(req.params.studentId);
  const {
    subject,
    semester,
    predicted,
    final,
    predictedComment,
    finalComment,
  } = req.body;

  const student = findById(db.students, studentId);

  if (!student) {
    return res.status(404).json({
      message: "Student not found",
    });
  }

  const schoolClass = findById(db.classes, student.classId);

  if (!schoolClass) {
    return res.status(404).json({
      message: "Student class not found",
    });
  }

  if (!validSubject(subject)) {
    return res.status(400).json({
      message: "Invalid subject",
    });
  }

  if (!validSemester(semester)) {
    return res.status(400).json({
      message: "Invalid semester",
    });
  }

  const classSubject = schoolClass.subjects.find(
    (item) => item.subject === subject,
  );

  if (!classSubject) {
    return res.status(400).json({
      message: "Subject does not belong to student's class",
    });
  }

  const hasPredicted = predicted !== undefined && predicted !== null;
  const hasFinal = final !== undefined && final !== null;

  if (
    (!hasPredicted && !hasFinal) ||
    (hasPredicted && !validGrade(predicted)) ||
    (hasFinal && !validFinalGrade(final))
  ) {
    return res.status(400).json({
      message: "Invalid predicted or final grade",
    });
  }

  const existingGrades = db.finalGrades || [];

  const duplicate = existingGrades.some(
    (grade) =>
      grade.studentId === studentId &&
      grade.subject === subject &&
      grade.schoolYear === schoolClass.schoolYear &&
      grade.semester === semester,
  );

  if (duplicate) {
    return res.status(409).json({
      message: "Final grade already exists for this period",
    });
  }

  const now = new Date().toISOString();
  const teacherId = classSubject.teacherId;

  const record = {
    id: nextId(existingGrades),
    studentId,
    classId: schoolClass.id,
    subject,
    schoolYear: schoolClass.schoolYear,
    semester,

    predicted: hasPredicted
      ? {
          value: predicted,
          createdAt: now,
          teacherId,
          comment: predictedComment,
        }
      : null,

    final: hasFinal
      ? {
          value: final,
          createdAt: now,
          teacherId,
          comment: finalComment,
        }
      : null,
  };

  try {
    updateDatabase((next) => {
      next.finalGrades ||= [];
      next.finalGrades.push(record);
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      message: "Database save failed",
    });
  }

  res.status(201).json({
    success: true,
    result: record,
  });
});

/*
{
  "final": "4",
  "finalComment": "Dobra praca w całym semestrze"
}
{
  "final": null DELETE
}
{
  "predicted": null, X NIE ZADZIAŁA
  "final": not null
}
*/
// PUT update final grade
router.put("/api/final-grades/:id", (req, res) => {
  const gradeId = Number(req.params.id);

  if (!Number.isInteger(gradeId) || gradeId < 0) {
    return res.status(400).json({
      message: "Invalid final grade ID",
    });
  }

  const grade = findById(db.finalGrades || [], gradeId);
  if (!grade) {
    return res.status(404).json({
      message: "Final grade not found",
    });
  }

  const { predicted, final, predictedComment, finalComment } = req.body;

  if (predicted === undefined && final === undefined) {
    return res.status(400).json({
      message: "No grade data provided",
    });
  }

  const nextFinal = final === undefined ? grade.final : final;

  if (predicted === null && nextFinal !== null) {
    return res.status(400).json({
      message: "Cannot delete predicted grade while final grade exists",
    });
  }

  if (predicted !== undefined && predicted !== null && !validGrade(predicted)) {
    return res.status(400).json({
      message: "Invalid predicted grade",
    });
  }

  if (final !== undefined && final !== null && !validFinalGrade(final)) {
    return res.status(400).json({
      message: "Invalid final grade",
    });
  }

  const teacher = findById(
    db.teachers,
    db.classes
      .find((c) => c.id === grade.classId)
      ?.subjects.find((s) => s.subject === grade.subject)?.teacherId,
  );

  if (!teacher) {
    return res.status(404).json({
      message: "Subject teacher not found",
    });
  }

  const now = new Date().toISOString();

  const updated = {
    ...grade,
    predicted:
      predicted === undefined
        ? grade.predicted
        : predicted === null
          ? null
          : {
              value: predicted,
              createdAt: now,
              teacherId: teacher.id,
              comment:
                typeof predictedComment === "string" ? predictedComment : "",
            },
    final:
      final === undefined
        ? grade.final
        : final === null
          ? null
          : {
              value: final,
              createdAt: now,
              teacherId: teacher.id,
              comment: typeof finalComment === "string" ? finalComment : "",
            },
  };

  try {
    updateDatabase((next) => {
      const index = next.finalGrades.findIndex((item) => item.id === gradeId);
      next.finalGrades[index] = updated;
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      message: "Database save failed",
    });
  }

  res.json({
    success: true,
    result: updated,
  });
});

// DELETE final grade
router.delete("/api/final-grades/:id", (req, res) => {
  const gradeId = Number(req.params.id);

  if (!Number.isInteger(gradeId) || gradeId < 0) {
    return res.status(400).json({
      message: "Invalid final grade ID",
    });
  }

  if (!findById(db.finalGrades || [], gradeId)) {
    return res.status(404).json({
      message: "Final grade not found",
    });
  }

  try {
    updateDatabase((next) => {
      next.finalGrades = next.finalGrades.filter(
        (grade) => grade.id !== gradeId,
      );
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      message: "Database save failed",
    });
  }

  res.json({ success: true });
});

module.exports = router;
