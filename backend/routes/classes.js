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

// CLASSES

// GET class
router.get("/api/classes/:id", (req, res) => {
  const result = findById(db.classes, req.params.id);

  if (!result) {
    return res.status(404).json({ message: "Class not found" });
  }

  res.json({ result });
});

// GET class students
router.get("/api/classes/:id/students", (req, res) => {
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
router.get(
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

module.exports = router;
