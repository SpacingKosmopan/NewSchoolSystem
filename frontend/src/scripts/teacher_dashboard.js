/**
 * Ten skrypt odpowiada za panel nauczyciela - szkoły > klasy > dziennik zajęć (materiał + przebieg zajęć + oceny seryjne)
 */
export function renderDashboard(teacherId) {
  const params = new URLSearchParams(window.location.search);

  const page = params.get("page");

  switch (page) {
    case "schools":
      console.log("Viewing schools");
      renderSchools(teacherId);
      break;
    default:
      return;
  }
}

const API_URL = "http://localhost:3000";

async function renderSchools(teacherId) {
  try {
    const schools = await getTeacherSchools(teacherId);

    console.log("Schools:", schools);

    const container = document.createElement("div");
    container.className = "journal-container";

    const header = document.createElement("div");
    header.className = "journal-header";
    header.innerHTML = `<h2>Wybierz szkołę</h2>`;
    container.appendChild(header);

    const body = document.createElement("div");
    body.className = "journal-body";

    schools.forEach((school) => {
      const schoolContainer = document.createElement("div");
      schoolContainer.className = "schools-list-element";
      schoolContainer.innerHTML = `
        <h3>Szkoła: ${school.result.name || "-"}</h3>
        <p>${school.result.address.city || "-"}, ${school.result.address.street || "-"}</p>
        <div><a class="go-to-icon-link" href=".?page=classes"><i class="bi bi-arrow-right-square-fill"></i></a></div>
      `;
      body.appendChild(schoolContainer);
    });

    container.appendChild(body);

    document.body.appendChild(container);
  } catch (error) {
    console.error(error);
  }
}

async function getTeacherSchools(teacherId) {
  const response = await fetch(`${API_URL}/api/teachers/${teacherId}`);

  if (!response.ok) {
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
