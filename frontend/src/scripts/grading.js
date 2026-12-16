import {
  apiRequest,
  parseNonNegativeInteger,
  validGrades,
  renderDashboard,
  API_URL,
} from "./teacher_dashboard.js";
import {
  renderAssignmentsSelect,
  renderGradeInputSelects,
} from "./assignments.js";
import { Toast } from "./toast_notification.js";

/* * GRADING * */

export async function openGradeModal(subject, studentId, semester) {
  const studentResult = await apiRequest(`/api/students/${studentId}`);
  const student = studentResult.result;

  ///

  const subjectsResult = await apiRequest(`/api/subjects`);
  const subjects = subjectsResult.result;

  ///

  const form = document.getElementById("gradeForm");
  form.reset();

  form.elements["subjectInput"].value = subjects[subject];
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

  await renderGradeInputSelects();
  openModal("gradeModal");
}

export async function openMultGradingModal(subject, classId, semester) {
  const classResult = await apiRequest(`/api/classes/${classId}/students`);
  const students = classResult.result;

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

  await renderGradeInputSelects();

  openModal("multGradingModal");
}

export async function openFinalGradeModal(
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
  .querySelector("#btn-cancel-mult-grading")
  .addEventListener("click", () => {
    closeModal("multGradingModal");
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

    await renderGradeInputSelects();

    form.elements["gradeInput"].value = gradeData.value;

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

export async function editFinalGrade(gradeId, gradeType = null) {
  if (gradeType !== "predicted" && gradeType !== "final") {
    Toast.error("Błąd danych", 5000);
    console.error({ gradeType });
    return;
  }

  /// get grade info

  const gradeDataResult = await apiRequest(`/api/final-grades/${gradeId}`);
  const gradeData = gradeDataResult.result;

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
