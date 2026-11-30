/**
 * Ten skrypt odpowiada za panel nauczyciela - szkoły > klasy > dziennik zajęć (materiał + przebieg zajęć + oceny seryjne)
 */
export function renderDashboard(teacherId) {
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
      renderJournal(body, teacherId, schoolId, classId);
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

    console.log("Schools:", schools);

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
      throw new Error("Nie udało się pobrać szkoły.");
    }

    const school = await response.json();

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

    console.log("Classes:", classes);

    classes.forEach((c) => {
      const schoolContainer = document.createElement("div");
      schoolContainer.className = "schools-list-element";
      schoolContainer.innerHTML = `
        <h3>Klasa: ${c.name || "-"}</h3>
        <p>profil ${c.profile || "-"}</p>
        <div>
          <a 
            class="go-to-icon-link" 
            href=".?page=journal&schoolId=${schoolId}&classId=${c.id}">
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

async function getTeacherSchoolClasses(teacherId, schoolId) {
  const response = await fetch(`${API_URL}/api/teachers/${teacherId}/classes`);

  if (!response.ok) {
    throw new Error("Nie udało się pobrać danych.");
  }

  const result = await response.json();

  return result.result;
}

async function renderJournal(body, teacherId, schoolId, classId) {
  try {
    const [schoolResponse, classes] = await Promise.all([
      fetch(`${API_URL}/api/schools/${schoolId}`),
      getTeacherSchoolClasses(teacherId, schoolId),
    ]);

    if (!schoolResponse.ok) {
      throw new Error("Nie udało się pobrać szkoły.");
    }

    const school = await schoolResponse.json();

    const selectedClass = classes.find((c) => String(c.id) === String(classId));

    if (!selectedClass) {
      throw new Error("Nie znaleziono klasy.");
    }

    setBreadCrumbs([
      {
        name: "Szkoły",
        href: ".?page=schools",
      },
      {
        name: school.result.name,
        href: `.?page=classes&schoolId=${schoolId}`,
      },
      {
        name: selectedClass.name,
      },
    ]);

    body.innerHTML = "Dziennik klasy";
  } catch (error) {
    console.error(error);
  }
}
