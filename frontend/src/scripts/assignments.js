import {
  apiRequest,
  getContrastYIQ,
  gradesDict,
  parseNonNegativeInteger,
  API_URL,
} from "./teacher_dashboard.js";
import { Toast } from "./toast_notification.js";

/* * ASSIGNMENTS * */

export async function renderAssignmentsSelect(classId, semester) {
  const assignments = await apiRequest(
    `/api/classes/${classId}/assignments/${semester}`,
  );

  const gradeTypes = await apiRequest(`/api/grade-types`);

  const form = document.getElementById("gradeForm");
  const form2 = document.getElementById("multGradingForm");

  const assignmentSelect = form?.elements["assignmentInput"];
  const assignmentSelect2 = form2?.elements["assignmentInput2"];

  if (!assignmentSelect && !assignmentSelect2) return;

  const defaultOptionHTML = `<option value="">Wybierz temat (okres ${semester})</option>`;
  if (assignmentSelect) assignmentSelect.innerHTML = defaultOptionHTML;
  if (assignmentSelect2) assignmentSelect2.innerHTML = defaultOptionHTML;

  assignments.result?.forEach((assignment) => {
    const option = new Option(
      `${gradeTypes.result[assignment.type]}: ${assignment.title}`,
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

export function renderGradeInputSelects() {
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
