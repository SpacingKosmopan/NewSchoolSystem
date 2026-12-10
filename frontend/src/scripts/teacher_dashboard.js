import { Toast } from "./toast_notification.js";

const gradesDict = {
  1: 1,
  "1+": 1.25,
  "2=": 1.5,
  "2-": 1.75,
  2: 2,
  "2+": 2.25,
  "3=": 2.5,
  "3-": 2.75,
  3: 3,
  "3+": 3.25,
  "4=": 3.5,
  "4-": 3.75,
  4: 4,
  "4+": 4.25,
  "5=": 4.5,
  "5-": 4.75,
  5: 5,
  "5+": 5.25,
  "6=": 5.5,
  "6-": 5.75,
  6: 6,
};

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
      if (subject === "")
        renderJournal(body, teacherId, schoolId, classId, subject);
      else renderJournal(body, teacherId, schoolId, classId, subject);
      break;
    default:
      renderDashboardPanel(body);
      return;
  }
}

const API_URL = "http://localhost:3000";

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
  const response = await fetch(`${API_URL}/api/teachers/${teacherId}`);

  if (!response.ok) {
    Toast.error("Działanie nie powiodło się", 5000);
    throw new Error("Nie udało się pobrać danych nauczyciela.");
  }

  const teacher = await response.json();

  const schools = await Promise.all(
    teacher.result.schoolId.map(async (schoolId) => {
      const schoolResponse = await fetch(`${API_URL}/api/schools/${schoolId}`);

      if (!schoolResponse.ok) {
        throw new Error(`Nie udało się pobrać szkoły o ID ${schoolId}.`);
      }

      return schoolResponse.json();
    }),
  );

  return schools;
}

async function renderClasses(body, teacherId, schoolId) {
  try {
    const response = await fetch(`${API_URL}/api/schools/${schoolId}`);

    if (!response.ok) {
      Toast.error("Działanie nie powiodło się", 5000);
      throw new Error("Nie udało się pobrać szkoły.");
    }

    const school = await response.json();

    const subjectsResponse = await fetch(`${API_URL}/api/subjects`);

    if (!subjectsResponse.ok) {
      throw new Error("Nie udało się pobrać informacji o przedmiotach.");
    }

    const subjectsJson = await subjectsResponse.json();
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
    console.error(error);
  }
}

async function getTeacherSchoolClasses(teacherId, schoolId) {
  const response = await fetch(`${API_URL}/api/teachers/${teacherId}/classes`);

  if (!response.ok) {
    Toast.error("Działanie nie powiodło się", 5000);
    throw new Error("Nie udało się pobrać danych.");
  }

  const result = await response.json();

  return result.result;
}

async function renderJournal(body, teacherId, schoolId, classId, subject) {
  const form = document.getElementById("assignmentForm");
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
    const gradesTableContainer = renderGradesTable(data.students);

    body.innerHTML = "Dziennik klasy";

    body.appendChild(gradesTableContainer);
  } catch (error) {
    console.error(error);
  }
}

function renderGradesTable(students) {
  const container = document.createElement("div");
  const table = document.createElement("table");

  table.innerHTML = `
    <thead>
      <tr>
        <th>Nr</th>
        <th>Nazwisko i imię</th>
        <th title="Dodaj oceny seryjnie - okres 1">
          <button type="button" class="add-grade-btn" data-grade-add-type="multiple" data-semester="1">+</button>
        </th>
        <th>Okres 1</th>
        <th>Podsumowanie</th>
        <th title="Dodaj oceny seryjnie - okres 2">
          <button type="button" class="add-grade-btn" data-grade-add-type="multiple" data-semester="2">+</button>
        </th>
        <th>Okres 2</th>
        <th>Podsumowanie</th>
        <th>Średnia roczna</th>
      </tr>
    </thead>
  `;

  const tableBody = document.createElement("tbody");

  students.forEach((student, index) => {
    tableBody.appendChild(renderStudentRow(student, index));
  });

  table.appendChild(tableBody);
  container.appendChild(table);

  container.addEventListener("click", (event) => {
    const gradeElement = event.target.closest(".single-grade");

    if (gradeElement && container.contains(gradeElement)) {
      const gradeId = gradeElement.dataset.gradeId;
      const improvementId = gradeElement.dataset.improvementId;

      editGrade(gradeId, improvementId);

      console.log(
        `Kliknięto ocenę: ${gradeElement.textContent} - #${gradeId} - improvement #${improvementId || "none"}`,
      );
    }

    ///

    const addGradeBtn = event.target.closest(".add-grade-btn");
    if (addGradeBtn && container.contains(addGradeBtn)) {
      const addType = addGradeBtn.dataset.gradeAddType; // "multiple" | "single"
      const semester = addGradeBtn.dataset.semester;
    }
  });

  return container;
}

function renderStudentRow(student, index) {
  const row = document.createElement("tr");

  const semester1Grades = getSemesterGrades(student.grades, 1);
  const semester2Grades = getSemesterGrades(student.grades, 2);

  const semester1Average = calculateAverage(semester1Grades);
  const semester2Average = calculateAverage(semester2Grades);

  const yearAverage = calculateAverage([
    ...semester1Grades,
    ...semester2Grades,
  ]);

  row.innerHTML = `
    <td>${index + 1}</td>
    <td>${student.lastName} ${student.firstName}</td>
    <td 
      title="Dodaj pojedynczą ocenę - okres 1">
        <button type="button" class="open-grade-modal-btn" data-semester="1">+</button>
    </td>
    <td>${renderGrades(semester1Grades)}</td>
    <td>${formatAverage(semester1Average)}</td>
    <td 
      title="Dodaj pojedynczą ocenę - okres 2">
        <button type="button" class="open-grade-modal-btn" data-semester="2">+</button>
    </td>
    <td>${renderGrades(semester2Grades)}</td>
    <td>${formatAverage(semester2Average)}</td>
    <td>${formatAverage(yearAverage)}</td>
  `;

  row.querySelectorAll(".open-grade-modal-btn")?.forEach((btn) => {
    btn.addEventListener("click", (e) =>
      openGradeModal("Astronomia", student, e.target.dataset.semester),
    );
  });

  return row;
}

function getSemesterGrades(grades, semester) {
  return grades.filter((grade) => grade.assignment?.semester === semester);
}

function calculateAverage(grades) {
  if (grades.length === 0) return null;

  let totalWeight = 0;
  let weightedSum = 0;

  grades.forEach((grade) => {
    const value = gradesDict[grade.value];
    const weight = grade.assignment.weight;

    weightedSum += value * weight;
    totalWeight += weight;

    grade.improvements.forEach((improvement) => {
      const improvementValue = gradesDict[improvement.value];
      const improvementWeight = improvement.weight;

      weightedSum += improvementValue * improvementWeight;
      totalWeight += improvementWeight;
    });
  });

  if (totalWeight === 0) return null;

  return weightedSum / totalWeight;
}

function renderGrades(grades) {
  return grades
    .map((grade) => {
      if (!grade.improvements || grade.improvements.length === 0) {
        return renderSingleGrade(grade);
      }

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

function getContrastYIQ(hexColor) {
  const hex = hexColor.replace("#", "");

  const r = parseInt(hex.substring(0, 2), 16);
  const g = parseInt(hex.substring(2, 4), 16);
  const b = parseInt(hex.substring(4, 6), 16);

  // Obliczenie postrzeganej jasności (wagi uwzględniają czułość ludzkiego oka)
  const yiq = (r * 299 + g * 587 + b * 114) / 1000;

  return yiq >= 128 ? "#000000" : "#FFFFFF";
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
  const response = await fetch(
    `http://localhost:3000/api/schools/${schoolId}/classes/${classId}/subjects/${subject}/full`,
  );

  if (!response.ok) {
    Toast.error("Działanie nie powiodło się", 5000);
    throw new Error(`API Error: ${response.status}`);
  }

  const data = await response.json();

  return data.result;
}

/* * GRADING * */

window.openGradeModal = async (subject, student, rawSemesterString) => {
  const semester = Number(rawSemesterString);
  const isSemesterValid =
    rawSemesterString !== "" &&
    Number.isInteger(semester) &&
    (semester === 1 || semester === 2);

  if (!isSemesterValid) {
    Toast.error("Nieprawidłowe dane", 5000);
    console.error(`Semester value:`, semester);
    return;
  }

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
};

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
  .querySelector("#btn-delete-grade")
  .addEventListener("click", async function () {
    const rawGradeId = this.dataset.gradeId;
    const gradeId = Number(rawGradeId);
    const isGradeIdValid =
      rawGradeId !== "" && Number.isInteger(gradeId) && gradeId >= 0;
    if (!isGradeIdValid) {
      Toast.error("Błąd danych", 5000);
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

    const rawGradeId = this.dataset.gradeId;
    const gradeId = Number(rawGradeId);
    const isGradeIdValid =
      rawGradeId !== "" && Number.isInteger(gradeId) && gradeId >= 0;
    if (!isGradeIdValid) {
      Toast.error("Błąd danych", 5000);
      return;
    }

    try {
      const response = await fetch(
        `http://localhost:3000/api/grades/${gradeId}`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
          },
        },
      );

      if (!response.ok) {
        const errorData = await response.json();
        Toast.error("Działanie nie powiodło się", 5000);
        throw new Error(errorData.message || `API Error: ${response.status}`);
      }

      const gradeDataResult = await response.json();
      const gradeData = gradeDataResult.result;

      ///

      /*const subjectsRes = await fetch(`http://localhost:3000/api/subjects`);

      if (!subjectsRes.ok) {
        const errorData = await subjectsRes.json();
        throw new Error(
          errorData.message || `API Error: ${subjectsRes.status}`,
        );
      }

      const subjectsResult = await subjectsRes.json();
      const subjects = subjectsResult.result;*/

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
      //subjects[gradeData.assignment.subject];
    } catch (error) {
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
    const rawGradeId = this.dataset.gradeId;
    const gradeId = Number(rawGradeId);
    const isGradeIdValid =
      rawGradeId !== "" && Number.isInteger(gradeId) && gradeId >= 0;

    const rawImprovementIndex = this.dataset.improvementId;
    const improvementIndex = Number(rawImprovementIndex);
    const isImprovementIndexValid =
      rawImprovementIndex !== "" &&
      Number.isInteger(improvementIndex) &&
      improvementIndex >= 0;

    if (!isGradeIdValid || !isImprovementIndexValid) {
      Toast.error("Błąd danych", 5000);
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

    const rawGradeId = e.target["gradeIdInput"].value.trim();
    const gradeId = Number(rawGradeId);
    const isGradeIdValid =
      rawGradeId !== "" && Number.isInteger(gradeId) && gradeId >= 0;

    const validGrades = [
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

    const newGradeInput = e.target["newGradeInput"].value.trim();
    const isGradeCorrect = validGrades.includes(newGradeInput);

    const rawWeight = e.target["weightInput"].value.trim();
    const weight = Number(rawWeight);
    const isWeightValid =
      rawWeight !== "" && Number.isInteger(weight) && weight >= 0;

    if (!isGradeCorrect || !isGradeIdValid || !isWeightValid) {
      console.log(gradeId, isGradeIdValid);
      Toast.error("Nieprawidłowe dane", 5000);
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
        const response = await fetch(
          `http://localhost:3000/api/grades/${gradeId}/improvements`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify(improvementObject),
          },
        );

        if (!response.ok) {
          const errorData = await response.json();
          Toast.error("Działanie nie powiodło się", 5000);
          throw new Error(errorData.message || `API Error: ${response.status}`);
        }

        Toast.success("Pomyślnie dodano poprawę", 5000);

        closeModal("improvementModal");

        //TODO: (teacherId)
        renderDashboard(0);
      } catch (error) {
        console.error("Wystąpił błąd:", error);
        return false;
      }
    } else if (isEditingGrade === "true") {
      const rawImprovementId = e.target["improvementIdInput"].value.trim();
      const improvementId = Number(rawImprovementId);
      const isImprovementValid =
        rawImprovementId !== "" &&
        Number.isInteger(improvementId) &&
        improvementId >= 0;

      if (!isImprovementValid) {
        Toast.error("Nieprawidłowe dane", 5000);
        return;
      }

      try {
        const response = await fetch(
          `http://localhost:3000/api/grades/${gradeId}/improvements/${improvementId}`,
          {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify(improvementObject),
          },
        );

        if (!response.ok) {
          const errorData = await response.json();
          Toast.error("Działanie nie powiodło się", 5000);
          throw new Error(errorData.message || `API Error: ${response.status}`);
        }

        Toast.success("Pomyślnie zmieniono poprawę", 5000);

        closeModal("improvementModal");

        //TODO: (teacherId)
        renderDashboard(0);
      } catch (error) {
        console.error("Wystąpił błąd:", error);
        return false;
      }
    }
  });

async function deleteGrade(gradeId) {
  try {
    const response = await fetch(
      `http://localhost:3000/api/grades/${gradeId}`,
      {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
      },
    );

    if (!response.ok) {
      const errorData = await response.json();
      Toast.error("Działanie nie powiodło się", 5000);
      throw new Error(errorData.message || `API Error: ${response.status}`);
    }

    Toast.success("Pomyślnie usunięto ocenę", 5000);

    return true;
  } catch (error) {
    console.error("Wystąpił błąd:", error);
    return false;
  }
}

async function deleteImprovement(gradeId, improvementIndex) {
  try {
    const response = await fetch(
      `http://localhost:3000/api/grades/${gradeId}/improvements/${improvementIndex}`,
      {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
      },
    );

    if (!response.ok) {
      const errorData = await response.json();
      Toast.error("Działanie nie powiodło się", 5000);
      throw new Error(errorData.message || `API Error: ${response.status}`);
    }

    Toast.success("Pomyślnie usunięto poprawę oceny", 5000);

    return true;
  } catch (error) {
    console.error("Wystąpił błąd:", error);
    return false;
  }
}

document.querySelector("#gradeForm").addEventListener("submit", async (e) => {
  e.preventDefault();

  const rawStudentId = e.target["studentIdInput"].value.trim();
  const studentId = Number(rawStudentId);
  const isStudentValid =
    rawStudentId !== "" && Number.isInteger(studentId) && studentId >= 0;

  const validGrades = [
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
  const isGradeCorrect = validGrades.includes(
    e.target["gradeInput"].value.trim(),
  );

  const rawAssignmentId = e.target["assignmentInput"].value.trim();
  const assignmentId = Number(rawAssignmentId);
  const isAssignmentValid =
    rawAssignmentId !== "" &&
    Number.isInteger(assignmentId) &&
    assignmentId >= 0;

  const verification = isStudentValid && isGradeCorrect && isAssignmentValid;

  if (!verification) {
    Toast.error("Nieprawidłowe dane", 5000);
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

      const response = await fetch(
        `http://localhost:3000/api/assignments/${assignmentId}/grades`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(gradeObject),
        },
      );

      if (!response.ok) {
        const errorData = await response.json();
        Toast.error("Działanie nie powiodło się", 5000);
        throw new Error(errorData.message || `API Error: ${response.status}`);
      }

      Toast.success("Pomyślnie dodano ocenę", 5000);
    } //EDIT GRADE
    else if (e.target["isEditingGrade"].value.trim() === "true") {
      const rawGradeId = e.target["gradeIdInput"].value.trim();
      const gradeId = Number(rawGradeId);
      if (rawGradeId === "" || !Number.isInteger(gradeId) || gradeId < 0) {
        Toast.error("Nieprawidłowe dane", 5000);
        return;
      }

      const rawAssignmentId = e.target["assignmentInput"].value.trim();
      const assignmentId = Number(rawAssignmentId);
      if (
        assignmentId === "" ||
        !Number.isInteger(assignmentId) ||
        assignmentId < 0
      ) {
        Toast.error("Nieprawidłowe dane", 5000);
        return;
      }

      const gradeObject = {
        value: e.target["gradeInput"].value.trim(),
        comment: e.target["commentInput"].value.trim(),
        assignmentId,
      };

      if (!verification) {
        Toast.error("Nieprawidłowe dane", 5000);
        return;
      }

      const response = await fetch(
        `http://localhost:3000/api/grades/${gradeId}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(gradeObject),
        },
      );

      if (!response.ok) {
        const errorData = await response.json();
        Toast.error("Działanie nie powiodło się", 5000);
        throw new Error(errorData.message || `API Error: ${response.status}`);
      }

      Toast.success("Pomyślnie zaktualizowano ocenę", 5000);
    }
    closeModal("gradeModal");

    e.target.reset();

    //TODO: (teacherId)
    renderDashboard(0);
  } catch (error) {
    console.error("Wystąpił błąd:", error);
  }
});

window.editGrade = async (gradeId, improvementIndex = null) => {
  /// get grade info

  const gradeRes = await fetch(`http://localhost:3000/api/grades/${gradeId}`);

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

/* * ASSIGNMENTS * */

async function renderAssignmentsSelect(classId, semester) {
  const assignmentsRes = await fetch(
    `http://localhost:3000/api/classes/${classId}/assignments/${semester}`,
  );

  if (!assignmentsRes.ok) {
    const errorData = await assignmentsRes.json();
    throw new Error(errorData.message || `API Error: ${assignmentsRes.status}`);
  }

  const assignments = await assignmentsRes.json();

  ///

  const form = document.getElementById("gradeForm");

  const assignmentSelect = form.elements["assignmentInput"];

  assignmentSelect.innerHTML = '<option value="">Wybierz temat</option>';

  assignments.result?.forEach((assignment) => {
    const option = new Option(
      `${assignment.type}: ${assignment.title} - okres ${assignment.semester}`,
      assignment.id,
    );

    option.dataset.weight = assignment.weight;

    option.style.backgroundColor = assignment.color || "#ffffff";
    option.style.color = getContrastYIQ(assignment.color || "#ffffff");

    assignmentSelect.add(option);
  });

  assignmentSelect.value = "";

  assignmentSelect.addEventListener("change", function (e) {
    if (e.target.value === "") return;

    const rawWeight = e.target.selectedOptions[0].dataset.weight;
    const weight = Number(rawWeight);
    const isWeightValid =
      rawWeight !== "" && Number.isInteger(weight) && weight >= 0;
    if (!isWeightValid) {
      Toast.error("Incorrect data", 5000);

      form.elements["weightInput"].value = "-";
      return;
    }

    form.elements["weightInput"].value = weight;
  });
}

window.addAssignment = async (subject) => {
  const form = document.getElementById("assignmentForm");
  form.reset();
  form.elements["subjectInput"].value = subject;

  const response = await fetch(`http://localhost:3000/api/grade-types`);

  if (!response.ok) {
    Toast.error("Działanie nie powiodło się", 5000);
    throw new Error(`API Error: ${response.status}`);
  }

  const gradeTypes = await response.json();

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

    const rawWeight = e.target["weightInput"].value.trim();
    const weight = Number(rawWeight);
    const isWeightValid =
      rawWeight !== "" && Number.isInteger(weight) && weight >= 0;

    const rawclassId = e.target["classIdInput"].value.trim();
    const classId = Number(rawclassId);
    const isClassIdValid =
      rawclassId !== "" && Number.isInteger(classId) && classId >= 0;

    const verification = isWeightValid && isClassIdValid;

    if (!verification) {
      Toast.error("Nieprawidłowe dane", 5000);
      return;
    }

    try {
      const response = await fetch("http://localhost:3000/api/subjects");
      if (!response.ok) {
        Toast.error("Działanie nie powiodło się", 5000);
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      const subjects = data.result;

      // NEW ASSIGNMENT
      if (e.target["isEditingAssignment"].value.trim() === "false") {
        const subjectRaw = e.target["subjectInput"].value.trim();
        const subject = Object.entries(subjects).find(
          ([, label]) =>
            label.toLowerCase() === subjectRaw.trim().toLowerCase(),
        );

        const semesterRaw = e.target["semesterInput"].value.trim();
        const semester = Number(semesterRaw);
        const isSemesterValid =
          semesterRaw !== "" && Number.isInteger(semester) && semester >= 0;

        if (!isSemesterValid) {
          Toast.error("Nieprawidłowe dane", 5000);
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

        const response = await fetch(
          `http://localhost:3000/api/classes/${classId}/assignments`,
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
      console.error("Wystąpił błąd:", error);
    }
  });
