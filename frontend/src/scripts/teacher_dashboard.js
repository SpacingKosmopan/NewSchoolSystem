import { Toast } from "./toast_notification.js";

const gradesDict = new Map([
  ["0", 0],
  ["1", 1],
  ["1+", 1.25],
  ["2=", 1.5],
  ["2-", 1.75],
  ["2", 2],
  ["2+", 2.25],
  ["3=", 2.5],
  ["3-", 2.75],
  ["3", 3],
  ["3+", 3.25],
  ["4=", 3.5],
  ["4-", 3.75],
  ["4", 4],
  ["4+", 4.25],
  ["5=", 4.5],
  ["5-", 4.75],
  ["5", 5],
  ["5+", 5.25],
  ["6=", 5.5],
  ["6-", 5.75],
  ["6", 6],
]);

const validGrades = [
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
];

const API_URL = "http://localhost:3000";
let selectedSemester = 3;

async function apiRequest(endpoint, options = {}) {
  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(data?.message || `API Error: ${response.status}`);
  }

  return data;
}

function parseNonNegativeInteger(value) {
  const raw = String(value).trim();

  if (!raw) return null;

  const number = Number(raw);

  return Number.isSafeInteger(number) && number >= 0 ? number : null;
}

function getContrastYIQ(hexColor) {
  const hex = hexColor.replace("#", "");

  const r = parseInt(hex.substring(0, 2), 16);
  const g = parseInt(hex.substring(2, 4), 16);
  const b = parseInt(hex.substring(4, 6), 16);

  // Obliczenie postrzeganej jasności (wagi uwzględniają czułość ludzkiego oka)
  const yiq = (r * 299 + g * 587 + b * 114) / 1000;

  return yiq >= 128 ? "#000000" : "#FFFFFF";
}

/**
 * Ten skrypt odpowiada za panel nauczyciela - szkoły > klasy > dziennik zajęć (materiał + przebieg zajęć + oceny seryjne)
 */
export function renderDashboard(teacherId) {
  document.querySelectorAll(".journal-container").forEach((el) => el.remove());

  const container = document.createElement("div");
  container.className = "journal-container";

  const header = document.createElement("div");
  header.className = "journal-header";
  header.innerHTML = `<h2>Dziennik elektroniczny</h2>
    <div id="breadcrumbs">
      <a href="."><i class="bi bi-house-fill"></i></a>
        <i class="bi bi-chevron-right"></i>
    </div>`;
  container.appendChild(header);

  const body = document.createElement("div");
  body.className = "journal-body";

  container.appendChild(body);

  document.body.appendChild(container);

  const params = new URLSearchParams(window.location.search);

  const page = params.get("page");

  let schoolId = parseInt(params.get("schoolId"));
  let classId = parseInt(params.get("classId"));
  let subject = params.get("subject");

  switch (page) {
    case "schools":
      console.log("Viewing schools");
      renderSchools(body, teacherId);
      break;
    case "classes":
      console.log("Viewing classes");
      renderClasses(body, teacherId, schoolId);
      break;
    case "journal":
      console.log("Viewing class journal");
      if (subject !== null)
        renderJournal(body, teacherId, schoolId, classId, subject);
      else Toast.error("Błąd przedmiotu", 5000);
      break;
    default:
      renderDashboardPanel(body);
      return;
  }
}

function setBreadCrumbs(items = []) {
  const breadcrumbs = document.querySelector("#breadcrumbs");

  breadcrumbs.innerHTML = `
    <a href=".">
      <i class="bi bi-house-fill"></i>
    </a>
    <i class="bi bi-chevron-right"></i>
  `;

  items.forEach((item) => {
    breadcrumbs.innerHTML += `
      ${
        item.href
          ? `<a href="${item.href}">${item.name}</a>`
          : `<span>${item.name}</span>`
      }
      <i class="bi bi-chevron-right"></i>
    `;
  });
}

function renderDashboardPanel(body) {
  body.innerHTML = `<a href=".?page=schools">Zobacz szkoły</a>`;
}

async function renderSchools(body, teacherId) {
  setBreadCrumbs([
    {
      name: "Szkoły",
      href: ".?page=schools",
    },
  ]);

  try {
    const schools = await getTeacherSchools(teacherId);

    body.innerHTML = `Wybierz szkołę:`;

    schools.forEach((school) => {
      const schoolContainer = document.createElement("div");
      schoolContainer.className = "schools-list-element";
      schoolContainer.innerHTML = `
        <h3>Szkoła: ${school.result.name || "-"}</h3>
        <p>${school.result.address.city || "-"}, ${school.result.address.street || "-"}</p>
        <div>
          <a 
            class="go-to-icon-link" 
            href=".?page=classes&schoolId=${school.result.id}">
              <i class="bi bi-arrow-right-square-fill"></i>
          </a>
        </div>
      `;
      body.appendChild(schoolContainer);
    });
  } catch (error) {
    console.error(error);
  }
}

async function getTeacherSchools(teacherId) {
  const teacher = await apiRequest(`/api/teachers/${teacherId}`);

  const schools = await Promise.all(
    teacher.result.schoolId.map(async (schoolId) => {
      return apiRequest(`/api/schools/${schoolId}`);
    }),
  );

  return schools;
}

async function renderClasses(body, teacherId, schoolId) {
  try {
    const school = await apiRequest(`/api/schools/${schoolId}`);

    const subjectsJson = await apiRequest(`/api/subjects`);
    const subjects = subjectsJson.result;

    setBreadCrumbs([
      {
        name: "Szkoły",
        href: ".?page=schools",
      },
      {
        name: school.result.name,
      },
    ]);

    const classes = await getTeacherSchoolClasses(teacherId, schoolId);

    classes.forEach((c) => {
      const schoolContainer = document.createElement("div");
      schoolContainer.className = "schools-list-element";
      schoolContainer.innerHTML = `
        <div style="display: flex; flex-direction: row; gap: 30px;">
          <h3>Klasa: ${c.name || "-"}</h3>
          <p>profil ${c.profile || "-"}</p>
          <a 
            class="go-to-icon-link" 
            href=".?page=journal&schoolId=${schoolId}&classId=${c.id}">
              <i class="bi bi-arrow-right-square-fill"></i>
          </a>
        </div>

        <div>
          ${c.subjects
            .map(
              (item) =>
                `<a 
                href=".?page=journal&schoolId=${schoolId}&classId=${c.id}&subject=${item.subject}"
                >
                ${subjects[item.subject] || item.subject}
              </a>
              `,
            )
            .join("")}
        </div>
      `;
      body.appendChild(schoolContainer);
    });
  } catch (error) {
    Toast.error("Nie udało się pobrać informacji o szkołach", 5000);
    console.error(error);
  }
}

async function getTeacherSchoolClasses(teacherId, schoolId) {
  const result = await apiRequest(`/api/teachers/${teacherId}/classes`);

  return result.result;
}

async function renderJournal(body, teacherId, schoolId, classId, subject) {
  const form = document.getElementById("assignmentForm");
  if (!form) {
    Toast.error("Wystąpił błąd", 5000);
    console.error({ form });
    return;
  }

  form.elements["classIdInput"].value = classId;

  try {
    const data = await getClassStudentsSubjectInfo(schoolId, classId, subject);
    console.log(data);

    setBreadCrumbs([
      {
        name: "Szkoły",
        href: ".?page=schools",
      },
      {
        name: data.school.name,
        href: `.?page=classes&schoolId=${schoolId}`,
      },
      {
        name: data.class.name,
      },
    ]);

    // * RENDER * //
    const gradesTableContainer = renderGradesTable(
      classId,
      data.students,
      subject,
    );

    body.innerHTML = `
      <div class="journal-heading">
        <p>Dziennik klasy</p>
        <div class="semester-select">
          <select name="journal-semester-select" id="journal-semester-select">
            <option value="3">Dwa semestry</option>
            <option value="1">Semestr I</option>
            <option value="2">Semestr II</option>
          </select>
        </div>
      </div>`;

    body.appendChild(gradesTableContainer);

    const semesterSelect = body.querySelector("#journal-semester-select");
    semesterSelect.value = selectedSemester;
    semesterSelect.addEventListener("change", (e) => {
      selectedSemester = e.target.value;
      renderDashboard(0);
    });
  } catch (error) {
    console.error(error);
  }
}

function renderGradesTable(classId, students, subject) {
  const container = document.createElement("div");
  const table = document.createElement("table");

  let html = `<thead>`;

  html += `   
      <tr>
        <th>Nr</th>
        <th>Nazwisko i imię</th>`;

  if (selectedSemester == 1 || selectedSemester == 3)
    html += `
        <th title="Dodaj oceny seryjnie - okres 1">
          <button type="button" class="add-grade-btn" data-grade-add-type="multiple" data-semester="1" data-class-id="${classId}">+</button>
        </th>
        <th>Okres 1</th>
        <th>Śr.I</th>
        <th colspan="2">Podsumowanie</th>`;
  if (selectedSemester == 2 || selectedSemester == 3)
    html += `
        <th title="Dodaj oceny seryjnie - okres 2">
          <button type="button" class="add-grade-btn" data-grade-add-type="multiple" data-semester="2" data-class-id="${classId}">+</button>
        </th>
        <th>Okres 2</th>
        <th>Śr.2</th>
        <th>Śr.k.</th>
        <th colspan="2">Podsumowanie</th>
      </tr>
  `;

  html += `</thead>`;

  table.innerHTML = html;

  const tableBody = document.createElement("tbody");

  students.forEach((student, index) => {
    tableBody.appendChild(
      renderStudentRow(student, index, subject, selectedSemester),
    );
  });

  table.appendChild(tableBody);
  container.appendChild(table);

  container.addEventListener("click", (event) => {
    const gradeElement = event.target.closest(".single-grade");
    if (gradeElement && container.contains(gradeElement)) {
      const gradeId = gradeElement.dataset.gradeId;
      const improvementId = gradeElement.dataset.improvementId;

      editGrade(gradeId, improvementId);
    }

    const finalGradeElement = event.target.closest(".final-grade");
    if (finalGradeElement && container.contains(finalGradeElement)) {
      const gradeId = parseNonNegativeInteger(
        finalGradeElement.dataset.gradeId,
      );
      const gradeType = finalGradeElement.dataset.finalGradeType;
      console.log(finalGradeElement.dataset);

      if (gradeId === null) {
        Toast.error("Błąd danych", 5000);
        console.error({ gradeId });
        return;
      }

      openModal("finalGradeModal");
      // edit final grade
      editFinalGrade(gradeId, gradeType);
    }

    const finalGradeButton = event.target.closest(".add-final-grade");
    if (finalGradeButton && container.contains(finalGradeButton)) {
      const studentId = parseNonNegativeInteger(
        finalGradeButton.dataset.studentId,
      );
      const semester = parseNonNegativeInteger(
        finalGradeButton.dataset.semester,
      );
      const gradeId = parseNonNegativeInteger(finalGradeButton.dataset.gradeId);
      const subject = finalGradeButton.dataset.subject;
      const type = finalGradeButton.dataset.finalGradeType;

      if (studentId === null || semester === null) {
        Toast.error("Błąd danych", 5000);
        console.error({ studentId, semester, gradeId });
        return;
      }

      openFinalGradeModal(studentId, subject, semester, type, gradeId);
    }

    ///

    const addGradeBtn = event.target.closest(".add-grade-btn");
    if (addGradeBtn && container.contains(addGradeBtn)) {
      const addType = addGradeBtn.dataset.gradeAddType; // "multiple" | "single"
      const semester = parseNonNegativeInteger(addGradeBtn.dataset.semester);
      const studentId = parseNonNegativeInteger(addGradeBtn.dataset.studentId);
      const classId = parseNonNegativeInteger(addGradeBtn.dataset.classId);

      if (
        (addType === "single" && studentId === null) ||
        (addType === "multiple" && classId === null) ||
        semester === null
      ) {
        Toast.error("Błąd danych", 5000);
        return;
      }

      if (addType === "single") {
        openGradeModal(subject, studentId, semester);
      } else if (addType === "multiple") {
        openMultGradingModal(subject, classId, semester);
      }
    }

    ///

    const addFinalGradeBtn = event.target.closest(".add-final-grade-btn");
    if (addFinalGradeBtn && container.contains(addFinalGradeBtn)) {
      const addType = addGradeBtn.dataset.gradeAddType; // "final" | "predicted"
      const semester = parseNonNegativeInteger(addGradeBtn.dataset.semester);
      const studentId = parseNonNegativeInteger(addGradeBtn.dataset.studentId);
      const subject = addGradeBtn.dataset.subject;

      if (
        semester === null ||
        addType !== "final" ||
        addType !== predicted ||
        subject === null
      ) {
        Toast.error("Błąd danych", 5000);
        return;
      }
    }
  });

  return container;
}

function getFinalGradeElement(grade, gradeId, finalGradeType) {
  console.log("getFinalGradeElement", { grade });
  if (grade === null || grade === undefined) return "buba";
  return `<div 
        class="final-grade grade-item"
        style="
          --grade-background-color: ${"#B0C4DE"};
          --grade-color: ${getContrastYIQ("#B0C4DE")}
          "
        data-toolbox
        data-date="${grade.createdAt}"
        data-weight="-"
        data-assignment="-"
        data-type="Klasyfikacyjna"
        data-final-grade-type="${finalGradeType}"
        data-grade-id="${gradeId}"
        data-comment="${grade.comment}">${grade.value}
      </div>`;
}

function getFinalGradeButton(
  finalGradeType,
  semester,
  studentId,
  subject,
  gradeId = null,
) {
  return `<button
    class="add-final-grade"
    data-final-grade-type="${finalGradeType}"
    data-semester="${semester}"
    data-student-id="${studentId}"
    data-subject="${subject}"
    data-grade-id="${gradeId}"
  >+</button>`;
}

function renderStudentRow(student, index, subject, semester = 3) {
  const row = document.createElement("tr");

  const semester1Grades = getSemesterGrades(student.grades, 1);
  const semester2Grades = getSemesterGrades(student.grades, 2);

  const semester1Average = calculateAverage(semester1Grades);
  const semester2Average = calculateAverage(semester2Grades);

  const yearAverage = calculateAverage([
    ...semester1Grades,
    ...semester2Grades,
  ]);

  console.log({ finalGrades: student.finalGrades });

  //* SEMESTR 1
  const semester1FinalGrade =
    student.finalGrades.find((grade) => grade.semester === 1) ?? null;

  const semester1PredictedElement = semester1FinalGrade?.predicted
    ? getFinalGradeElement(
        semester1FinalGrade.predicted,
        semester1FinalGrade.id,
        "predicted",
      )
    : getFinalGradeButton(
        "predicted",
        1,
        student.id,
        subject,
        semester1FinalGrade?.id,
      );

  let semester1FinalElement = `<div title="Najpierw dodaj ocenę proponowaną">-</div>`;

  if (semester1FinalGrade?.predicted?.value) {
    semester1FinalElement = semester1FinalGrade?.final?.value
      ? getFinalGradeElement(
          semester1FinalGrade.final,
          semester1FinalGrade.id,
          "final",
        )
      : getFinalGradeButton(
          "final",
          1,
          student.id,
          subject,
          semester1FinalGrade?.id,
        );
  }

  //* SEMESTR 2
  const semester2FinalGrade =
    student.finalGrades.find((grade) => grade.semester === 2) || null;

  const semester2PredictedElement = semester2FinalGrade?.predicted
    ? getFinalGradeElement(
        semester2FinalGrade.predicted,
        semester2FinalGrade.id,
        "predicted",
      )
    : getFinalGradeButton(
        "predicted",
        2,
        student.id,
        subject,
        semester2FinalGrade?.id,
      );

  let semester2FinalElement = `<div title="Najpierw dodaj ocenę proponowaną">-</div>`;

  if (semester2FinalGrade?.predicted?.value) {
    semester2FinalElement = semester2FinalGrade?.final?.value
      ? getFinalGradeElement(
          semester2FinalGrade.final,
          semester2FinalGrade.id,
          "final",
        )
      : getFinalGradeButton(
          "final",
          2,
          student.id,
          subject,
          semester2FinalGrade?.id,
        );
  }

  //* RENDER CAŁOŚCI

  let html = ``;

  html += `
    <td>${index + 1}</td>
    <td>${student.lastName} ${student.firstName}</td>`;

  if (semester == 1 || semester == 3)
    html += `
    <td title="Dodaj pojedynczą ocenę - okres 1">
      <button
        type="button"
        class="add-grade-btn"
        data-grade-add-type="single"
        data-semester="1"
        data-student-id="${student.id}"
        data-final-grade-id="${semester1FinalGrade?.id ?? ""}"
      >+</button>
    </td>

    <td>${renderGrades(semester1Grades)}</td>
    <td>${formatAverage(semester1Average)}</td>

    <td>( ${semester1PredictedElement} )</td>

    <td>${semester1FinalElement}</td>`;

  if (semester == 2 || semester == 3)
    html += `<td title="Dodaj pojedynczą ocenę - okres 2">
      <button
        type="button"
        class="add-grade-btn"
        data-grade-add-type="single"
        data-semester="2"
        data-student-id="${student.id}"
        data-final-grade-id="${semester2FinalGrade?.id ?? ""}"
      >+</button>
    </td>

    <td>${renderGrades(semester2Grades)}</td>
    <td>${formatAverage(semester2Average)}</td>
    <td>${formatAverage(yearAverage)}</td>

    <td>( ${semester2PredictedElement} )</td>

    <td>${semester2FinalElement}</td>
  `;

  row.innerHTML = html;

  return row;
}

function getSemesterGrades(grades, semester) {
  return grades.filter((grade) => grade.assignment?.semester === semester);
}

function calculateAverage(grades) {
  let weightedSum = 0;
  let totalWeight = 0;

  for (const grade of grades) {
    const value = gradesDict.get(String(grade.value));
    const weight = Number(grade.assignment?.weight);

    if (
      !Number.isFinite(value) ||
      !Number.isFinite(weight) ||
      weight < 0 ||
      value === 0
    ) {
      continue;
    }

    weightedSum += value * weight;
    totalWeight += weight;

    for (const improvement of grade.improvements ?? []) {
      const improvementValue = gradesDict.get(String(improvement.value));
      const improvementWeight = Number(improvement.weight);

      if (
        !Number.isFinite(improvementValue) ||
        !Number.isFinite(improvementWeight) ||
        improvementWeight < 0
      ) {
        continue;
      }

      weightedSum += improvementValue * improvementWeight;
      totalWeight += improvementWeight;
    }
  }

  return totalWeight > 0 ? weightedSum / totalWeight : null;
}

function renderGrades(grades) {
  return grades
    .map((grade) => {
      if (!grade.improvements?.length) {
        return renderSingleGrade(grade);
      }
      ``;
      const improvementsHtml = grade.improvements
        .map((improvement, index) =>
          renderSingleGrade(
            { ...improvement, id: grade.id, assignment: grade.assignment },
            index,
          ),
        )
        .join("");

      return ` [ ` + renderSingleGrade(grade) + `${improvementsHtml} ] `;
    })
    .join("");
}

function renderSingleGrade(grade, improvementId = null) {
  return (
    `<div 
      class="single-grade grade-item"
      style="
        --grade-background-color: ${grade.assignment.color || "#ffffff"};
        --grade-color: ${getContrastYIQ(grade.assignment.color || "#ffffff")}
      "
      data-grade-id="${grade.id}"
      data-toolbox
      data-date="${grade.createdAt}"
      data-weight="${grade?.assignment?.weight || grade?.weight || "-"}"
      data-assignment="${grade?.assignment?.title || "-"}"
      data-type="${grade?.assignment?.type || "-"}"
      data-comment="${grade.comment}"` +
    (improvementId !== null ? ` data-improvement-id="${improvementId}" ` : ``) +
    `>${grade.value}</div>`
  );
}

function formatAverage(average) {
  if (average === null) return "—";

  return average.toFixed(2);
}

async function getClassStudentsSubjectInfo(schoolId, classId, subject) {
  const data = await apiRequest(
    `/api/schools/${schoolId}/classes/${classId}/subjects/${subject}/full`,
  );

  return data.result;
}

/* * GRADING * */

async function openGradeModal(subject, studentId, semester) {
  const studentResult = await apiRequest(`/api/students/${studentId}`);
  const student = studentResult.result;

  ///

  const form = document.getElementById("gradeForm");
  form.reset();

  form.elements["subjectInput"].value = subject;
  form.elements["studentIdInput"].value = student.id;
  form.elements["semesterInput"].value = semester;

  form.elements["isEditingGrade"].value = "false";
  document
    .querySelector("#btn-delete-grade")
    ?.style.setProperty("display", "none");
  document
    .querySelector("#btn-improve-grade")
    ?.style.setProperty("display", "none");

  await renderAssignmentsSelect(student.classId, semester);

  document.querySelector("#gradeModal").querySelector("#modalTitle").innerHTML =
    `Nowa ocena -
          <p id="grade-receiver" style="display: inline">${student.lastName} ${student.firstName}</p>`;
  openModal("gradeModal");
}

async function openMultGradingModal(subject, classId, semester) {
  const classResult = await apiRequest(`/api/classes/${classId}/students`);
  const students = classResult.result;

  console.log({ students });

  ///

  const form = document.getElementById("multGradingForm");
  form.reset();

  form.elements["semesterInput"].value = semester;

  await renderAssignmentsSelect(classId, semester);

  ///

  const multGradingTable = document.querySelector("#mult-grading-table tbody");
  if (!multGradingTable) {
    Toast.error("Błąd wczytywania", 5000);
    console.error({ multGradingTable });
    return;
  }

  multGradingTable.innerHTML = ``;

  students.forEach((student, index) => {
    multGradingTable.insertAdjacentHTML(
      "beforeend",
      `<tr>
        <td>${index + 1}</td>
        <td>${student.lastName} ${student.firstName}</td>
        <td>
          <select 
            class="grade-input-select" 
            name="student-${student.id}-grade-input" 
            data-student-id="${student.id}">
          </select>
        </td>
        <td>
          <input type="text"
            name="student-${student.id}-comment-input" 
            data-student-id="${student.id}"
          />
        </td>
      </tr>`,
    );
  });

  renderGradeInputSelects();

  openModal("multGradingModal");
}

async function openFinalGradeModal(
  studentId,
  subject,
  semester,
  gradeType,
  gradeId = null,
) {
  const studentResult = await apiRequest(`/api/students/${studentId}`);
  const student = studentResult.result;

  ///

  const subjectsResult = await apiRequest(`/api/subjects`);
  const subjects = subjectsResult.result;

  ///

  const form = document.getElementById("finalGradeForm");
  form.reset();

  const modal = document.querySelector("#finalGradeModal");
  modal.querySelector("#grade-receiver").innerHTML =
    `${student.lastName} ${student.firstName}`;
  modal
    .querySelector("#btn-delete-final-grade")
    .style.setProperty("display", "none");

  form.elements["subjectInput"].value = subject;
  form.elements["subjectDisplay"].value = subjects[subject];
  form.elements["studentIdInput"].value = student.id;
  form.elements["semesterInput"].value = semester;
  form.elements["gradeIdInput"].value = gradeId;
  form.elements["isEditingGrade"].value =
    gradeType === "final" ? "true" : "false";
  form.elements["typeDisplay"].value =
    "Klasyfikacyjna " +
    (semester === 1 ? "śródroczna " : semester === 2 ? "roczna " : "błąd ") +
    (gradeType === "final"
      ? "końcowa "
      : gradeType === "predicted"
        ? "przewidywana "
        : "błąd ");
  form.elements["typeInput"].value = gradeType;

  document
    .querySelector("#btn-delete-grade")
    ?.style.setProperty("display", "none");
  document
    .querySelector("#btn-improve-grade")
    ?.style.setProperty("display", "none");

  await renderAssignmentsSelect(student.classId, semester);

  document.querySelector("#gradeModal").querySelector("#modalTitle").innerHTML =
    `Nowa ocena -
          <p id="grade-receiver" style="display: inline">${student.lastName} ${student.firstName}</p>`;
  openModal("finalGradeModal");
}

document
  .getElementById("multGradingForm")
  .addEventListener("submit", async (e) => {
    e.preventDefault();

    const formData = new FormData(e.target);

    const assignmentId = parseNonNegativeInteger(
      formData.get("assignmentInput2"),
    );
    if (assignmentId === null) {
      Toast.error("Nieprawidłowe dane");
      console.error({ assignmentId });
      return;
    }

    const gradesObject = {
      grades: [],
    };

    for (const [name, value] of formData.entries()) {
      const match = name.match(/^student-(\d+)-(grade|comment)-input$/);

      if (!match) continue;

      const [, studentId, field] = match;

      let studentGrade = gradesObject.grades.find(
        (grade) => grade.studentId === Number(studentId),
      );

      if (!studentGrade) {
        studentGrade = {
          studentId: Number(studentId),
          value: "",
          comment: "",
        };

        gradesObject.grades.push(studentGrade);
      }

      if (field === "grade") {
        studentGrade.value = value;
      }

      if (field === "comment") {
        studentGrade.comment = value;
      }
    }

    gradesObject.grades = gradesObject.grades.filter((grade) =>
      validGrades.includes(grade.value),
    );

    console.log(gradesObject);

    await apiRequest(`/api/assignments/${assignmentId}/grades`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(gradesObject),
    });

    Toast.success(`Pomyślnie dodano ${gradesObject.grades.length} ocen`, 5000);

    closeModal("multGradingModal");

    renderDashboard(0);
  });

window.openModal = (modalId) => {
  document.getElementById(modalId).style.display = "flex";
};
window.closeModal = (modalId) => {
  document.getElementById(modalId).style.display = "none";
};

document.querySelector("#btn-cancel-grade").addEventListener("click", () => {
  closeModal("gradeModal");
});
document
  .querySelector("#btn-cancel-improvement")
  .addEventListener("click", () => {
    closeModal("improvementModal");
  });
document
  .querySelector("#btn-cancel-final-grade")
  .addEventListener("click", () => {
    closeModal("finalGradeModal");
  });

document
  .querySelector("#btn-delete-grade")
  .addEventListener("click", async function () {
    const gradeId = parseNonNegativeInteger(this.dataset.gradeId);
    if (gradeId === null) {
      Toast.error("Błąd danych", 5000);
      console.error({ gradeId });
      return;
    }

    if (
      confirm("Czy jesteś pewien, że chcesz usunąć daną ocenę i jej poprawy?")
    )
      if (await deleteGrade(gradeId)) {
        closeModal("gradeModal");
        renderDashboard(0);
      } else {
        Toast.error("Nie udało się usunąć oceny", 5000);
        return;
      }
    else return;
  });
document
  .querySelector("#btn-improve-grade")
  .addEventListener("click", async function () {
    closeModal("gradeModal");

    const gradeId = parseNonNegativeInteger(this.dataset.gradeId);
    if (gradeId === null) {
      Toast.error("Błąd danych", 5000);
      console.error({ gradeId });
      return;
    }

    try {
      const gradeDataResult = await apiRequest(`/api/grades/${gradeId}`, {
        method: "GET",
      });
      const gradeData = gradeDataResult.result;

      ///

      const form = document.getElementById("improvementForm");
      form.reset();

      form.elements["gradeIdInput"].value = gradeId;
      form.elements["oldGradeInput"].value = gradeData.value;
      form.elements["assignmentInput"].value = gradeData.assignment.title;
      form.elements["weightInput"].value = gradeData.assignment.weight;
      form.querySelector("#original-grade-weight").innerHTML =
        gradeData.assignment.weight;
      form.elements["subjectInput"].value = gradeData.assignment.subjectName;
    } catch (error) {
      Toast.error("Nie udało się pobrać informacji o ocenie", 5000);
      console.error("Wystąpił błąd:", error);
    }

    document
      .querySelector("#btn-delete-improvement")
      ?.style.setProperty("display", "none");
    openModal("improvementModal");
  });
document
  .querySelector("#btn-delete-improvement")
  .addEventListener("click", async function () {
    const gradeId = parseNonNegativeInteger(this.dataset.gradeId);

    const improvementIndex = parseNonNegativeInteger(
      this.dataset.improvementId,
    );

    if (gradeId === null || improvementIndex === null) {
      Toast.error("Błąd danych", 5000);
      console.error({ gradeId, improvementIndex });
      return;
    }

    if (confirm("Czy jesteś pewien, że chcesz usunąć daną poprawę oceny?"))
      if (await deleteImprovement(gradeId, improvementIndex)) {
        closeModal("improvementModal");
        renderDashboard(0);
      } else {
        Toast.error("Nie udało się usunąć poprawy", 5000);
        return;
      }
    else return;
  });

document
  .querySelector("#improvementForm")
  .addEventListener("submit", async (e) => {
    e.preventDefault();

    const gradeId = parseNonNegativeInteger(
      e.target["gradeIdInput"].value.trim(),
    );

    const newGradeInput = e.target["newGradeInput"].value.trim();
    const isGradeCorrect = validGrades.includes(newGradeInput);

    const weight = parseNonNegativeInteger(
      e.target["weightInput"].value.trim(),
    );

    if (!isGradeCorrect || gradeId === null || weight === null) {
      Toast.error("Nieprawidłowe dane", 5000);
      console.error({ isGradeCorrect, gradeId, weight });
      return;
    }

    const isEditingGrade = e.target["isEditingGrade"].value;

    const improvementObject = {
      value: newGradeInput,
      comment: e.target["commentInput"].value.trim(),
      weight: weight,
    };

    if (isEditingGrade === "false") {
      try {
        await apiRequest(`/api/grades/${gradeId}/improvements`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(improvementObject),
        });

        Toast.success("Pomyślnie dodano poprawę", 5000);

        closeModal("improvementModal");

        //TODO: (teacherId)
        renderDashboard(0);
      } catch (error) {
        Toast.error("Wystąpił błąd", 5000);
        console.error("Wystąpił błąd:", error);
        return false;
      }
    } else if (isEditingGrade === "true") {
      const improvementId = parseNonNegativeInteger(
        e.target["improvementIdInput"].value.trim(),
      );

      if (improvementId === null) {
        Toast.error("Nieprawidłowe dane", 5000);
        console.error({ improvementId });
        return;
      }

      try {
        await apiRequest(
          `/api/grades/${gradeId}/improvements/${improvementId}`,
          {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify(improvementObject),
          },
        );

        Toast.success("Pomyślnie zmieniono poprawę", 5000);

        closeModal("improvementModal");

        //TODO: (teacherId)
        renderDashboard(0);
      } catch (error) {
        Toast.error("Wystąpił błąd", 5000);
        console.error("Wystąpił błąd:", error);
        return false;
      }
    }
  });

async function deleteGrade(gradeId) {
  try {
    await apiRequest(`/api/grades/${gradeId}`, {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
      },
    });

    Toast.success("Pomyślnie usunięto ocenę", 5000);

    return true;
  } catch (error) {
    Toast.error("Nie udało się usunąć oceny", 5000);
    console.error("Wystąpił błąd:", error);
    return false;
  }
}

async function deleteImprovement(gradeId, improvementIndex) {
  try {
    await apiRequest(
      `/api/grades/${gradeId}/improvements/${improvementIndex}`,
      {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
      },
    );

    Toast.success("Pomyślnie usunięto poprawę oceny", 5000);

    return true;
  } catch (error) {
    Toast.error("Nie udało się usunąć poprawy oceny", 5000);
    console.error("Wystąpił błąd:", error);
    return false;
  }
}

document.querySelector("#gradeForm").addEventListener("submit", async (e) => {
  e.preventDefault();

  const studentId = parseNonNegativeInteger(
    e.target["studentIdInput"].value.trim(),
  );

  const isGradeCorrect = validGrades.includes(
    e.target["gradeInput"].value.trim(),
  );

  const assignmentId = parseNonNegativeInteger(
    e.target["assignmentInput"].value.trim(),
  );

  const verification =
    studentId !== null && isGradeCorrect && assignmentId !== null;

  if (!verification) {
    Toast.error("Nieprawidłowe dane", 5000);
    console.error({ verification });
    return;
  }

  try {
    // NEW GRADE
    if (e.target["isEditingGrade"].value.trim() === "false") {
      const gradeObject = {
        grades: [
          {
            studentId,
            value: e.target["gradeInput"].value.trim(),
            comment: e.target["commentInput"].value.trim(),
          },
        ],
      };

      await apiRequest(`/api/assignments/${assignmentId}/grades`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(gradeObject),
      });

      Toast.success("Pomyślnie dodano ocenę", 5000);
    } //EDIT GRADE
    else if (e.target["isEditingGrade"].value.trim() === "true") {
      const gradeId = parseNonNegativeInteger(
        e.target["gradeIdInput"].value.trim(),
      );

      const assignmentId = parseNonNegativeInteger(
        e.target["assignmentInput"].value.trim(),
      );

      const gradeObject = {
        value: e.target["gradeInput"].value.trim(),
        comment: e.target["commentInput"].value.trim(),
        assignmentId,
      };

      if (gradeId === null || assignmentId === null) {
        Toast.error("Nieprawidłowe dane", 5000);
        console.error({ gradeId, assignmentId });
        return;
      }

      await apiRequest(`/api/grades/${gradeId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(gradeObject),
      });

      Toast.success("Pomyślnie zaktualizowano ocenę", 5000);
    }
    closeModal("gradeModal");

    e.target.reset();

    //TODO: (teacherId)
    renderDashboard(0);
  } catch (error) {
    Toast.error("Nie udało się dodać oceny", 5000);
    console.error("Wystąpił błąd:", error);
  }
});

document
  .querySelector("#finalGradeForm")
  .addEventListener("submit", async (e) => {
    e.preventDefault();

    const studentId = parseNonNegativeInteger(
      e.target["studentIdInput"].value.trim(),
    );

    const grade = e.target["gradeInput"].value.trim();
    const isGradeCorrect = validGrades.includes(grade);

    const comment = e.target["commentInput"].value.trim();

    const semester = parseNonNegativeInteger(
      e.target["semesterInput"].value.trim(),
    );

    const verification = isGradeCorrect && semester !== null;

    if (!verification) {
      Toast.error("Nieprawidłowe dane", 5000);
      console.error({ verification });
      return;
    }

    try {
      // NEW PREDICTED GRADE
      if (
        e.target["isEditingGrade"].value.trim() === "false" &&
        e.target["typeInput"].value.trim() === "predicted"
      ) {
        console.log("Form submit - new predicted final grade");

        if (studentId === null) {
          Toast.error("Nieprawidłowe dane", 5000);
          console.error({ studentId });
          return;
        }

        const gradeObject = {
          subject: e.target["subjectInput"].value.trim(),
          semester: semester,
          predicted: grade,
          final: null,
          predictedComment: comment,
          finalComment: null,
        };

        await apiRequest(`/api/students/${studentId}/final-grades`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(gradeObject),
        });

        Toast.success("Pomyślnie dodano ocenę", 5000);
      } //EDIT GRADE OR ADD FINAL
      else if (e.target["isEditingGrade"].value.trim() === "true") {
        console.log(
          "Form submit - new final final grade or edited final grade (final or predicted)",
        );

        const gradeId = parseNonNegativeInteger(
          e.target["gradeIdInput"].value.trim(),
        );

        const gradeObject = {};
        const gradeType = e.target["typeInput"].value.trim();
        if (gradeType === "predicted") {
          gradeObject.predicted = e.target["gradeInput"].value.trim();
          gradeObject.predictedComment = e.target["commentInput"].value.trim();
        }
        if (gradeType === "final") {
          gradeObject.final = e.target["gradeInput"].value.trim();
          gradeObject.finalComment = e.target["commentInput"].value.trim();
        }
        console.log(gradeObject);

        if (gradeId === null) {
          Toast.error("Nieprawidłowe dane", 5000);
          console.error({ gradeId });
          return;
        }

        await apiRequest(`/api/final-grades/${gradeId}`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(gradeObject),
        });

        Toast.success("Pomyślnie zaktualizowano ocenę klasyfikacyjną", 5000);
      } else {
        console.error("Final grade form error");
        Toast.error("Błąd danych", 5000);

        return;
      }
      closeModal("finalGradeModal");

      e.target.reset();

      //TODO: (teacherId)
      renderDashboard(0);
    } catch (error) {
      Toast.error("Nie udało się dodać oceny", 5000);
      console.error("Wystąpił błąd:", error);
    }
  });

window.editGrade = async (gradeId, improvementIndex = null) => {
  /// get grade info

  const gradeRes = await fetch(`${API_URL}/api/grades/${gradeId}`);

  if (!gradeRes.ok) {
    const errorData = await gradeRes.json();
    throw new Error(errorData.message || `API Error: ${gradeRes.status}`);
  }

  const gradeDataResult = await gradeRes.json();
  const gradeData = gradeDataResult.result;

  /// get grade + student

  if (improvementIndex === null) {
    // GRADE EDIT
    const form = document.getElementById("gradeForm");
    form.reset();

    await renderAssignmentsSelect(
      gradeData.assignment.classId,
      gradeData.assignment.semester,
    );

    form.elements["subjectInput"].value = gradeData.assignment.subjectName;
    form.elements["weightInput"].value = gradeData.assignment.weight;
    form.elements["studentIdInput"].value = gradeData.studentId;
    form.elements["gradeInput"].value = gradeData.value;
    form.elements["assignmentInput"].value = gradeData.assignment.id;
    form.elements["commentInput"].value = gradeData.comment;
    form.elements["isEditingGrade"].value = "true";
    document
      .querySelector("#btn-delete-grade")
      ?.style.setProperty("display", "inline-block");
    document
      .querySelector("#btn-improve-grade")
      ?.style.setProperty("display", "inline-block");
    form.elements["gradeIdInput"].value = gradeData.id;
    document.querySelector("#btn-delete-grade").dataset.gradeId = gradeData.id;
    document.querySelector("#btn-improve-grade").dataset.gradeId = gradeData.id;

    document
      .querySelector("#gradeModal")
      .querySelector("#modalTitle").innerHTML = `Edycja oceny -
          <p id="grade-receiver" style="display: inline">${gradeData.student.lastName} ${gradeData.student.firstName}</p>`;
    openModal("gradeModal");
  } // IMPROVEMENT EDIT
  else {
    const form = document.getElementById("improvementForm");
    form.reset();

    form.elements["subjectInput"].value = gradeData.assignment.subjectName;
    form.elements["weightInput"].value = gradeData.assignment.weight;
    form.elements["weightInput"].removeAttribute("disabled");

    form.elements["gradeIdInput"].value = gradeId;
    form.elements["improvementIdInput"].value = improvementIndex;

    form.elements["oldGradeInput"].value = gradeData.value;
    form.elements["newGradeInput"].value =
      gradeData.improvements[improvementIndex].value;

    form.elements["assignmentInput"].value =
      `${gradeData.assignment.typeName} - ${gradeData.assignment.title}`;
    form.elements["commentInput"].value =
      gradeData.improvements[improvementIndex].comment;
    form.elements["isEditingGrade"].value = "true";
    form.elements["gradeIdInput"].value = gradeData.id;

    const deleteBtn = document.querySelector("#btn-delete-improvement");
    if (deleteBtn) {
      deleteBtn.style.setProperty("display", "inline-block");
      deleteBtn.dataset.gradeId = gradeId;
      deleteBtn.dataset.improvementId = improvementIndex;
    }

    document
      .querySelector("#gradeModal")
      .querySelector("#modalTitle").innerHTML = `Edycja oceny -
          <p id="grade-receiver" style="display: inline">${gradeData.student.lastName} ${gradeData.student.firstName}</p>`;
    openModal("improvementModal");
  }
};

async function editFinalGrade(gradeId, gradeType = null) {
  if (gradeType !== "predicted" && gradeType !== "final") {
    Toast.error("Błąd danych", 5000);
    console.error({ gradeType });
    return;
  }

  /// get grade info

  const gradeDataResult = await apiRequest(`/api/final-grades/${gradeId}`);
  const gradeData = gradeDataResult.result;

  console.log(gradeData);

  /// get student info

  const studentDataResult = await apiRequest(
    `/api/students/${gradeData.studentId}`,
  );
  const studentData = studentDataResult.result;

  /// get subjects info

  const subjectsResult = await apiRequest(`/api/subjects`);
  const subjects = subjectsResult.result;

  ///

  const form = document.getElementById("finalGradeForm");
  form.reset();

  form.elements["subjectDisplay"].value = subjects[gradeData.subject];
  form.elements["gradeIdInput"].value = gradeId;
  form.elements["commentInput"].value =
    gradeType === "predicted"
      ? gradeData.predicted.comment
      : gradeType === "final"
        ? gradeData.final.comment
        : "błąd";
  form.elements["typeDisplay"].value =
    `Klasyfikacyjna ${gradeData.semester === 1 ? "śródroczna" : gradeData.semester === 2 ? "roczna" : "błąd"} ${gradeType === "predicted" ? "przewidywana" : gradeType === "final" ? "końcowa" : "błąd"}`;
  form.elements["typeInput"].value = gradeType;
  form.elements["semesterInput"].value = gradeData.semester;
  form.elements["gradeInput"].value =
    gradeType === "predicted"
      ? gradeData.predicted.value
      : gradeType === "final"
        ? gradeData.final.value
        : "błąd";
  form.elements["isEditingGrade"].value = "true";
  /*document
    .querySelector("#btn-delete-grade")
    ?.style.setProperty("display", "inline-block");
  document
    .querySelector("#btn-improve-grade")
    ?.style.setProperty("display", "inline-block");*/

  //document.querySelector("#btn-delete-grade").dataset.gradeId = gradeData.id;
  //document.querySelector("#btn-improve-grade").dataset.gradeId = gradeData.id;

  document.querySelector("#gradeModal").querySelector("#modalTitle").innerHTML =
    `Edycja oceny -
          <p id="grade-receiver" style="display: inline">${studentData.lastName} ${studentData.firstName}</p>`;

  openModal("finalGradeModal");
}

/* * ASSIGNMENTS * */

async function renderAssignmentsSelect(classId, semester) {
  const assignments = await apiRequest(
    `/api/classes/${classId}/assignments/${semester}`,
  );

  const form = document.getElementById("gradeForm");
  const form2 = document.getElementById("multGradingForm");

  const assignmentSelect = form?.elements["assignmentInput"];
  const assignmentSelect2 = form2?.elements["assignmentInput2"];

  if (!assignmentSelect && !assignmentSelect2) return;

  const defaultOptionHTML = '<option value="">Wybierz temat</option>';
  if (assignmentSelect) assignmentSelect.innerHTML = defaultOptionHTML;
  if (assignmentSelect2) assignmentSelect2.innerHTML = defaultOptionHTML;

  assignments.result?.forEach((assignment) => {
    const option = new Option(
      `${assignment.type}: ${assignment.title} - okres ${assignment.semester}`,
      assignment.id,
    );

    const bgColor = assignment.color || "#ffffff";
    option.dataset.weight = assignment.weight;
    option.style.backgroundColor = bgColor;
    option.style.color = getContrastYIQ(bgColor);

    if (assignmentSelect) {
      assignmentSelect.add(option);
    }
    if (assignmentSelect2) {
      assignmentSelect2.add(option.cloneNode(true));
    }
  });

  if (assignmentSelect) assignmentSelect.value = "";
  if (assignmentSelect2) assignmentSelect2.value = "";
}

function renderGradeInputSelects() {
  document.querySelectorAll(".grade-input-select").forEach((select) => {
    select.innerHTML = '<option value="">Wybierz ocenę</option>';

    gradesDict.forEach((value, grade) => {
      const option = new Option(`${grade}`, grade);

      select.add(option);
    });

    select.value = "";
  });
}

const assignmentSelect =
  document.getElementById("gradeForm").elements["assignmentInput"];
const assignmentSelect2 =
  document.getElementById("multGradingForm").elements["assignmentInput2"];

assignmentSelect.addEventListener("change", function () {
  if (this.value === "") return;

  const weight = parseNonNegativeInteger(
    this.selectedOptions[0].dataset.weight,
  );

  const form = this.form;

  if (weight === null) {
    Toast.error("Nieprawidłowe dane", 5000);
    form.elements["weightInput"].value = "";
    console.error({ weight });
    return;
  }

  form.elements["weightInput"].value = weight;
});

assignmentSelect2.addEventListener("change", function () {
  if (this.value === "") return;

  const weight = parseNonNegativeInteger(
    this.selectedOptions[0].dataset.weight,
  );

  const form = this.form;

  if (weight === null) {
    Toast.error("Nieprawidłowe dane", 5000);
    console.error({ weight });
    form.elements["weightInput"].value = "";
    return;
  }

  form.elements["weightInput"].value = weight;
});

window.addAssignment = async (subject) => {
  const form = document.getElementById("assignmentForm");
  form.reset();
  form.elements["subjectInput"].value = subject;

  const gradeTypes = await apiRequest(`/api/grade-types`);

  const categories = Object.entries(gradeTypes.result);

  const gradeTypeSelect = form.elements["categoryInput"];

  gradeTypeSelect.innerHTML = '<option value="">Wybierz kategorię</option>';

  categories?.forEach((gradeType) => {
    gradeTypeSelect.add(new Option(gradeType[1], gradeType[0]));
  });

  openModal("assignmentModal");
};

document
  .querySelector("#assignmentForm")
  .addEventListener("submit", async (e) => {
    e.preventDefault();

    const weight = parseNonNegativeInteger(
      e.target["weightInput"].value.trim(),
    );

    const classId = parseNonNegativeInteger(
      e.target["classIdInput"].value.trim(),
    );

    const verification = weight !== null && classId !== null;

    if (!verification) {
      console.error({ verification });
      Toast.error("Nieprawidłowe dane", 5000);
      return;
    }

    try {
      const data = await apiRequest(`/api/subjects`);
      const subjects = data.result;

      // NEW ASSIGNMENT
      if (e.target["isEditingAssignment"].value.trim() === "false") {
        const subjectRaw = e.target["subjectInput"].value.trim();
        const subject = Object.entries(subjects).find(
          ([, label]) =>
            label.toLowerCase() === subjectRaw.trim().toLowerCase(),
        );

        const semester = parseNonNegativeInteger(
          e.target["semesterInput"].value.trim(),
        );

        if (semester === null) {
          Toast.error("Nieprawidłowe dane", 5000);
          console.error({ semester });
          return;
        }

        const assignmentObject = {
          weight,
          title: e.target["titleInput"].value.trim(),
          subject: subject[0],
          type: e.target["categoryInput"].value.trim(),
          short: e.target["aliasInput"].value.trim(),
          color: e.target["colorInput"].value.trim(),
          semester,
        };

        // cannot use apiResponse because of 409

        const response = await fetch(
          `${API_URL}/api/classes/${classId}/assignments`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify(assignmentObject),
          },
        );

        if (!response.ok) {
          if (response.status === 409) {
            Toast.info("Skrócona nazwa już jest zajęta", 5000);
          } else Toast.error("Działanie nie powiodło się", 5000);
          const errorData = await response.json();
          throw new Error(errorData.message || `API Error: ${response.status}`);
        }

        Toast.success("Pomyślnie dodano temat oceny", 5000);

        await renderAssignmentsSelect(classId, semester);
      } //EDIT ASSIGNMENT
      else if (e.target["isEditingAssignment"].value.trim() === "true") {
        //TODO edit assignment
      }
      closeModal("assignmentModal");

      e.target.reset();

      //TODO: (teacherId)
      //renderDashboard(0);
    } catch (error) {
      Toast.error("Wystąpił błąd", 5000);
      console.error("Wystąpił błąd:", error);
    }
  });
