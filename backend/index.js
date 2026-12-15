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
  return [
    "0",
    "1",
    "1+",
    "2=",
    "2-",
    "2",
    "2+",
    "3=",
    "3-",
    "3",
    "3+",
    "4=",
    "4-",
    "4",
    "4+",
    "5=",
    "5-",
    "5",
    "5+",
    "6=",
    "6",
  ].includes(value);
}

function validWeight(weight) {
  return Number.isInteger(weight) && weight >= 0;
}

function validSemester(semester) {
  return semester === 1 || semester === 2;
}

function validFinalGrade(value) {
  return Number.isInteger(value) && value >= 0 && value <= 6;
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

// GET complete class data for a specific subject
// example response:
/*

{
  "result": {
    "school": {
      "id": 0,
      "name": "Techikum Informatyczno-Astronomiczne",
      "address": {
        "city": "Kraków",
        "street": "ul. Mikołaja Kopernika 68r"
      },
      "schoolYears": ["2026/2027"]
    },

    "class": {
      "id": 0,
      "schoolId": 0,
      "name": "1a",
      "profile": "matematyczno-fizyczny",
      "schoolYear": "2026/2027",
      "tutorId": 0,
      "tutor": {
        "id": 0,
        "firstName": "Janusz",
        "lastName": "Nosacz",
        "title": "mgr",
        "email": "j.nosacz@szkola.pl",
        "schoolId": [0],
        "subjects": ["ASTRONOMY"]
      },
      "subjects": [
        {
          "subject": "ASTRONOMY",
          "teacherId": 0,
          "name": "Astronomia",
          "teacher": {
            "id": 0,
            "firstName": "Janusz",
            "lastName": "Nosacz",
            "title": "mgr",
            "email": "j.nosacz@szkola.pl",
            "schoolId": [0],
            "subjects": ["ASTRONOMY"]
          }
        }
      ]
    },

    "subject": {
      "code": "ASTRONOMY",
      "name": "Astronomia",
      "teacher": {
        "id": 0,
        "firstName": "Janusz",
        "lastName": "Nosacz",
        "title": "mgr",
        "email": "j.nosacz@szkola.pl",
        "schoolId": [0],
        "subjects": ["ASTRONOMY"]
      }
    },

    "teachers": [
      {
        "id": 0,
        "firstName": "Janusz",
        "lastName": "Nosacz",
        "title": "mgr",
        "email": "j.nosacz@szkola.pl",
        "schoolId": [0],
        "subjects": ["ASTRONOMY"]
      }
    ],

    "students": [
      {
        "id": 0,
        "firstName": "Jan",
        "lastName": "Kowalski",
        "classId": 0,
        "birthDate": "2010-05-14",
        "contact": {
          "email": "j.kowalski@szkola.pl",
          "parentPhone": "+48 500 600 700"
        },
        "grades": [
          {
            "id": 0,
            "studentId": 0,
            "assignmentId": 0,
            "value": 3,
            "comment": "Błędy rachunkowe",
            "createdAt": "2026-11-20T08:35:00.000Z",
            "improvements": [
              {
                "value": 4,
                "date": "2026-11-25T10:00:00.000Z"
              },
              {
                "value": 5,
                "date": "2026-12-01T10:00:00.000Z"
              }
            ],
            "assignment": {
              "id": 0,
              "classId": 0,
              "title": "Kartkówka - równania liniowe",
              "subject": "ASTRONOMY",
              "type": "QUIZ",
              "short": "k1",
              "weight": 1,
              "color": "#d22",
              "semester": 1,
            }
          }
        ]
      },
      {
        "id": 1,
        "firstName": "Agnieszka",
        "lastName": "Jakaśtam",
        "classId": 0,
        "birthDate": "2010-06-10",
        "contact": {
          "email": "a.jjj@szkola.pl",
          "parentPhone": "+48 200 500 700"
        },
        "grades": []
      }
    ],

    "lessons": [
      {
        "id": 0,
        "classId": 0,
        "teacherId": 0,
        "subject": "ASTRONOMY",
        "date": "2026-11-20",
        "startTime": "08:00",
        "endTime": "08:45",
        "topic": "Równania liniowe",
        "createdAt": "2026-11-20T07:55:00.000Z",
        "subjectName": "Astronomia",
        "teacher": {
          "id": 0,
          "firstName": "Janusz",
          "lastName": "Nosacz"
        },
        "attendance": {
          "id": 0,
          "lessonId": 0,
          "statuses": [
            {
              "studentId": 0,
              "status": "PRESENT"
            }
          ]
        }
      }
    ],

    "assessments": [
      {
        "id": 0,
        "classId": 0,
        "title": "Kartkówka - równania liniowe",
        "type": "QUIZ",
        "subject": "ASTRONOMY",
        "weight": 2,
        "description": "Kartkówka z rozwiązywania równań",
        "createdAt": "2026-11-20T08:30:00.000Z",
        "subjectName": "Astronomia",
        "typeName": "Kartkówka"
      }
    ],

    "assignments": [
      {
        "id": 0,
        "classId": 0,
        "title": "Kartkówka - równania liniowe",
        "subject": "ASTRONOMY",
        "type": "QUIZ",
        "short": "k1",
        "weight": 1,
        "color": "#d22",
        "subjectName": "Astronomia",
        "typeName": "Kartkówka"
      }
    ],

    "dictionaries": {
      "subjects": {
        "MATH": "Matematyka",
        "POLISH": "Język polski",
        "ENGLISH": "Język angielski",
        "BIOLOGY": "Biologia",
        "ASTRONOMY": "Astronomia"
      },
      "gradeTypes": {
        "ACTIVITY": "Aktywność",
        "OTHER": "Inna",
        "QUIZ": "Kartkówka",
        "ORAL": "Odpowiedź ustna",
        "ANNUAL_PREDICTED": "Przewidywana roczna",
        "SEMESTER_PREDICTED": "Przewidywana śródroczna",
        "ANNUAL": "Roczna",
        "TEST": "Sprawdzian",
        "SEMESTER": "Śródroczna",
        "HOMEWORK": "Zadanie",
        "NOTEBOOK": "Zeszyt"
      },
      "attendanceStatuses": {
        "PRESENT": "ob",
        "ABSENT": "nb",
        "EXCUSED": "zw",
        "EARLY": "zk",
        "LATE": "sp"
      }
    }
  }
}
*/
app.get(
  "/api/schools/:schoolId/classes/:classId/subjects/:subject/full",
  (req, res) => {
    const schoolId = Number(req.params.schoolId);
    const classId = Number(req.params.classId);
    const subjectCode = req.params.subject;

    // VALIDATE IDS
    if (
      !Number.isInteger(schoolId) ||
      !Number.isInteger(classId) ||
      schoolId < 0 ||
      classId < 0
    ) {
      return res.status(400).json({
        message: "Invalid school or class ID",
      });
    }

    // FIND SCHOOL AND CLASS
    const school = findById(db.schools, schoolId);
    const schoolClass = findById(db.classes, classId);

    if (!school) {
      return res.status(404).json({
        message: "School not found",
      });
    }

    if (!schoolClass || schoolClass.schoolId !== schoolId) {
      return res.status(404).json({
        message: "Class not found in this school",
      });
    }

    // VALIDATE SUBJECT
    if (!validSubject(subjectCode)) {
      return res.status(400).json({
        message: "Invalid subject",
      });
    }

    // CHECK IF SUBJECT BELONGS TO CLASS
    const classSubject = schoolClass.subjects.find(
      (item) => item.subject === subjectCode,
    );

    if (!classSubject) {
      return res.status(404).json({
        message: "Subject not found in this class",
      });
    }

    // SUBJECT TEACHER
    const subjectTeacher =
      findById(db.teachers, classSubject.teacherId) || null;

    // SCHOOL
    const schoolData = {
      ...school,
    };

    // CLASS
    const classData = {
      ...schoolClass,
      tutor: findById(db.teachers, schoolClass.tutorId) || null,
      subjects: [
        {
          ...classSubject,
          name: db.subjects[subjectCode],
          teacher: subjectTeacher,
        },
      ],
    };

    // ASSIGNMENTS FOR SELECTED SUBJECT
    const assignments = db.assignments.filter(
      (item) => item.classId === classId && item.subject === subjectCode,
    );

    const assignmentIds = new Set(assignments.map((item) => item.id));

    // FINAL GRADES FOR SELECTED SUBJECT
    const finalGrades = db.finalGrades || [];

    // STUDENTS WITH THEIR GRADES AND FINAL GRADES
    const students = db.students
      .filter((student) => student.classId === classId)
      .map((student) => {
        const grades = db.grades
          .filter(
            (grade) =>
              grade.studentId === student.id &&
              assignmentIds.has(grade.assignmentId),
          )
          .map((grade) => {
            const assignment = findById(assignments, grade.assignmentId);

            return {
              ...grade,

              assignment: assignment
                ? {
                    ...assignment,
                    subjectName: db.subjects[assignment.subject],
                    typeName: db.gradeTypes[assignment.type],
                  }
                : null,
            };
          });

        // FINAL GRADES
        const studentFinalGrades = finalGrades.filter(
          (grade) =>
            grade.studentId === student.id &&
            grade.subject === subjectCode &&
            grade.schoolYear === schoolClass.schoolYear,
        );

        return {
          ...student,
          grades,
          finalGrades: studentFinalGrades,
        };
      });

    // LESSONS FOR SELECTED SUBJECT
    const lessons = db.lessons
      .filter(
        (lesson) =>
          lesson.classId === classId && lesson.subject === subjectCode,
      )
      .sort((a, b) => {
        return (
          a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime)
        );
      })
      .map((lesson) => {
        const attendance = db.attendance.find(
          (item) => item.lessonId === lesson.id,
        ) || {
          id: null,
          lessonId: lesson.id,
          statuses: [],
        };

        return {
          ...lesson,

          subjectName: db.subjects[lesson.subject],

          teacher: findById(db.teachers, lesson.teacherId) || null,

          attendance,
        };
      });

    // ASSESSMENTS FOR SELECTED SUBJECT
    const assessments = db.assessments
      .filter(
        (item) => item.classId === classId && item.subject === subjectCode,
      )
      .map((item) => ({
        ...item,
        subjectName: db.subjects[item.subject],
        typeName: db.gradeTypes[item.type],
      }));

    // ASSIGNMENTS WITH READABLE INFORMATION
    const assignmentsData = assignments.map((item) => ({
      ...item,
      subjectName: db.subjects[item.subject],
      typeName: db.gradeTypes[item.type],
    }));

    // TEACHERS FOR SELECTED SUBJECT
    const teacherIds = [
      classSubject.teacherId,
      ...lessons.map((lesson) => lesson.teacherId),
    ];

    const teachers = [...new Set(teacherIds)]
      .map((id) => findById(db.teachers, id))
      .filter(Boolean);

    // FINAL RESPONSE
    res.json({
      result: {
        school: schoolData,

        class: classData,

        subject: {
          code: subjectCode,
          name: db.subjects[subjectCode],
          teacher: subjectTeacher,
        },

        teachers,

        students,

        lessons,

        assessments,

        assignments: assignmentsData,

        dictionaries: {
          subjects: db.subjects,
          gradeTypes: db.gradeTypes,
          attendanceStatuses: db.attendanceStatuses,
        },
      },
    });
  },
);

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

// GET semester assignments
app.get("/api/classes/:id/assignments/:semester", (req, res) => {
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
app.post("/api/classes/:id/assignments", (req, res) => {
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

// GRADES

app.get("/api/grades/:id", (req, res) => {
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
app.put("/api/grades/:id", (req, res) => {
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

// POST add grade improvement
app.post("/api/grades/:id/improvements", (req, res) => {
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
app.put("/api/grades/:id/improvements/:improvementIndex", (req, res) => {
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

app.delete(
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

// FINAL GRADING

// GET final grades for class
app.get("/api/classes/:id/final-grades", (req, res) => {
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
app.get("/api/students/:id/final-grades", (req, res) => {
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
app.get("/api/final-grades/:id", (req, res) => {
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
app.post("/api/students/:studentId/final-grades", (req, res) => {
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
app.put("/api/final-grades/:id", (req, res) => {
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
app.delete("/api/final-grades/:id", (req, res) => {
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
