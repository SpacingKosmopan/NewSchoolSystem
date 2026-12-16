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

// GRADES

router.get("/api/grades/:id", (req, res) => {
  const gradeId = Number(req.params.id);

  if (!Number.isInteger(gradeId) || gradeId < 0) {
    return res.status(400).json({
      message: "Invalid grade ID",
    });
  }

  const grade = findById(db.grades, gradeId);

  if (!grade) {
    return res.status(404).json({
      message: "Grade not found",
    });
  }

  const assignment = findById(db.assignments, grade.assignmentId);

  const student = findById(db.students, grade.studentId);

  if (!assignment) {
    return res.status(404).json({
      message: "Assignment not found",
    });
  }

  if (!student) {
    return res.status(404).json({
      message: "Student not found",
    });
  }

  res.json({
    result: {
      ...grade,
      assignment: {
        ...assignment,
        subjectName: db.subjects[assignment.subject],
        typeName: db.gradeTypes[assignment.type],
      },
      student,
    },
  });
});

// GET grades for assignment
router.get("/api/assignments/:id/grades", (req, res) => {
  const assignmentId = Number(req.params.id);

  if (!findById(db.assignments, assignmentId)) {
    return res.status(404).json({ message: "Assignment not found" });
  }

  const result = db.grades.filter((g) => g.assignmentId === assignmentId);

  res.json({ result });
});

// POST batch grades
router.post("/api/assignments/:id/grades", (req, res) => {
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

  const firstId = nextId(db.grades);

  const createdGrades = grades.map((item, index) => ({
    id: firstId + index,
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
router.put("/api/grades/:id", (req, res) => {
  const gradeId = Number(req.params.id);

  if (!Number.isInteger(gradeId) || gradeId < 0) {
    return res.status(400).json({ message: "Invalid grade ID" });
  }

  const grade = findById(db.grades, gradeId);

  if (!grade) {
    return res.status(404).json({ message: "Grade not found" });
  }

  const { value, comment, assignmentId } = req.body;

  if (!validGrade(value)) {
    return res.status(400).json({ message: "Invalid grade value" });
  }

  if (assignmentId !== undefined) {
    const parsedAssignmentId = Number(assignmentId);

    if (
      assignmentId === null ||
      !Number.isInteger(parsedAssignmentId) ||
      parsedAssignmentId < 0
    ) {
      return res.status(400).json({ message: "Invalid assignment ID" });
    }

    if (!findById(db.assignments, parsedAssignmentId)) {
      return res.status(404).json({ message: "Assignment not found" });
    }
  }

  const updated = {
    ...grade,
    value,
    comment: comment !== undefined ? comment : grade.comment,
    assignmentId:
      assignmentId !== undefined ? Number(assignmentId) : grade.assignmentId,
  };

  try {
    updateDatabase((next) => {
      const index = next.grades.findIndex((g) => g.id === gradeId);
      if (index !== -1) {
        next.grades[index] = updated;
      }
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Database save failed" });
  }

  res.json({ success: true, result: updated });
});

// DELETE grade
router.delete("/api/grades/:id", (req, res) => {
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

// POST add grade improvement
router.post("/api/grades/:id/improvements", (req, res) => {
  const gradeId = Number(req.params.id);
  const { value, comment, weight } = req.body;

  if (!Number.isInteger(gradeId) || gradeId < 0) {
    return res.status(400).json({
      message: "Invalid grade ID",
    });
  }

  const grade = findById(db.grades, gradeId);

  if (!grade) {
    return res.status(404).json({
      message: "Grade not found",
    });
  }

  if (!validGrade(value)) {
    return res.status(400).json({
      message: "Invalid improvement value",
    });
  }

  if (!validWeight(weight)) {
    return res.status(400).json({
      message: "Invalid improvement weight",
    });
  }

  const improvement = {
    value,
    createdAt: new Date().toISOString(),
    comment: comment || "",
    weight,
  };

  const updated = {
    ...grade,
    improvements: [...(grade.improvements || []), improvement],
  };

  try {
    updateDatabase((next) => {
      const index = next.grades.findIndex((g) => g.id === gradeId);

      next.grades[index] = updated;
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      message: "Database save failed",
    });
  }

  res.status(201).json({
    success: true,
    result: updated,
  });
});

// PUT update grade improvement
router.put("/api/grades/:id/improvements/:improvementIndex", (req, res) => {
  const gradeId = Number(req.params.id);
  const improvementIndex = Number(req.params.improvementIndex);

  const { value, comment, weight } = req.body;

  if (
    !Number.isInteger(gradeId) ||
    gradeId < 0 ||
    !Number.isInteger(improvementIndex) ||
    improvementIndex < 0
  ) {
    return res.status(400).json({
      message: "Invalid grade or improvement ID",
    });
  }

  const grade = findById(db.grades, gradeId);

  if (!grade) {
    return res.status(404).json({
      message: "Grade not found",
    });
  }

  const improvements = grade.improvements || [];

  if (improvementIndex >= improvements.length) {
    return res.status(404).json({
      message: "Improvement not found",
    });
  }

  if (!validGrade(value)) {
    return res.status(400).json({
      message: "Invalid improvement value",
    });
  }

  if (!validWeight(weight)) {
    return res.status(400).json({
      message: "Invalid improvement weight",
    });
  }

  const updatedImprovement = {
    ...improvements[improvementIndex],
    value,
    comment: comment ?? improvements[improvementIndex].comment,
    weight,
  };

  const updated = {
    ...grade,
    improvements: improvements.map((item, index) =>
      index === improvementIndex ? updatedImprovement : item,
    ),
  };

  try {
    updateDatabase((next) => {
      const index = next.grades.findIndex((g) => g.id === gradeId);

      next.grades[index] = updated;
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

router.delete(
  "/api/grades/:id/improvements/:improvementIndex",
  async (req, res) => {
    const gradeId = Number(req.params.id);
    const improvementIndex = Number(req.params.improvementIndex);

    if (!Number.isInteger(gradeId) || gradeId < 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid grade ID",
      });
    }

    if (!Number.isInteger(improvementIndex) || improvementIndex < 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid improvement index",
      });
    }

    try {
      let updatedGrade;

      await updateDatabase((draft) => {
        const grade = findById(draft.grades, gradeId);

        if (!grade) {
          throw new Error("GRADE_NOT_FOUND");
        }

        if (
          !Array.isArray(grade.improvements) ||
          improvementIndex >= grade.improvements.length
        ) {
          throw new Error("IMPROVEMENT_NOT_FOUND");
        }

        grade.improvements.splice(improvementIndex, 1);
        updatedGrade = grade;
      });

      return res.json({
        success: true,
        result: updatedGrade,
      });
    } catch (error) {
      if (error.message === "GRADE_NOT_FOUND") {
        return res.status(404).json({
          success: false,
          message: "Grade not found",
        });
      }

      if (error.message === "IMPROVEMENT_NOT_FOUND") {
        return res.status(404).json({
          success: false,
          message: "Improvement not found",
        });
      }

      return res.status(500).json({
        success: false,
        message: "Failed to delete improvement",
      });
    }
  },
);

module.exports = router;
