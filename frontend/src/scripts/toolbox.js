const card = document.querySelector("#hover-card");
let activeTarget = null;
let pendingTarget = null;
let hideTimer = null;
let showTimer = null;

const HOVER_DELAY = 200;

const fields = {
  date: card.querySelector('[data-field="date"]'),
  weight: card.querySelector('[data-field="weight"]'),
  comment: card.querySelector('[data-field="comment"]'),
  assignment: card.querySelector('[data-field="assignment"]'),
  type: card.querySelector('[data-field="type"]'),
};

function formatDate(isoString, useUTC = false) {
  const date = new Date(isoString);
  if (isNaN(date.getTime())) {
    return "Nieprawidłowa data";
  }
  const day = String(useUTC ? date.getUTCDate() : date.getDate()).padStart(
    2,
    "0",
  );
  const month = String(
    (useUTC ? date.getUTCMonth() : date.getMonth()) + 1,
  ).padStart(2, "0");
  const year = useUTC ? date.getUTCFullYear() : date.getFullYear();

  const weekdayOptions = { weekday: "long" };
  if (useUTC) {
    weekdayOptions.timeZone = "UTC";
  }

  const weekday = new Intl.DateTimeFormat("pl-PL", weekdayOptions).format(date);
  return `${day}-${month}-${year} (${weekday})`;
}

const category = card.querySelector(".hover-card__category");

function updateCard(target) {
  fields.date.textContent = formatDate(target.dataset.date) || "—";
  fields.weight.textContent = target.dataset.weight || "—";
  fields.comment.textContent = target.dataset.comment || "Brak komentarza";
  fields.type.textContent = target.dataset.type || "Brak typu";
  fields.assignment.textContent = target.dataset.assignment || "Brak tematu";
}

function positionCard(target) {
  const rect = target.getBoundingClientRect();
  const cardRect = card.getBoundingClientRect();
  const gap = 10;
  const margin = 10;

  let left = rect.left + rect.width / 2 - cardRect.width / 2;
  let top = rect.top - cardRect.height - gap;

  if (top < margin) {
    top = rect.bottom + gap;
  }

  left = Math.max(
    margin,
    Math.min(left, window.innerWidth - cardRect.width - margin),
  );
  top = Math.max(
    margin,
    Math.min(top, window.innerHeight - cardRect.height - margin),
  );

  card.style.left = `${left}px`;
  card.style.top = `${top}px`;
}

function scheduleShow(target) {
  clearTimeout(hideTimer);

  if (target === activeTarget) return;
  if (target === pendingTarget) return;

  clearTimeout(showTimer);
  pendingTarget = target;

  showTimer = setTimeout(() => {
    pendingTarget = null;
    showCard(target);
  }, HOVER_DELAY);
}

function showCard(target) {
  clearTimeout(hideTimer);
  activeTarget = target;
  updateCard(target);
  card.classList.add("visible");

  requestAnimationFrame(() => {
    if (activeTarget === target) {
      positionCard(target);
    }
  });
}

function hideCard() {
  clearTimeout(showTimer);
  pendingTarget = null;

  clearTimeout(hideTimer);
  hideTimer = setTimeout(() => {
    card.classList.remove("visible");
    activeTarget = null;
  }, 150);
}

function cancelHide() {
  clearTimeout(hideTimer);
}

document.addEventListener("pointerover", (event) => {
  const target = event.target.closest("[data-toolbox]");
  if (!target) return;

  scheduleShow(target);
});

document.addEventListener("pointerout", (event) => {
  const target = event.target.closest("[data-toolbox]");
  if (!target) return;

  if (
    target.contains(event.relatedTarget) ||
    card.contains(event.relatedTarget)
  ) {
    return;
  }

  if (target === pendingTarget) {
    clearTimeout(showTimer);
    pendingTarget = null;
  }

  if (target === activeTarget) {
    hideCard();
  }
});

card.addEventListener("pointerenter", cancelHide);
card.addEventListener("pointerleave", (event) => {
  const nextTarget = event.relatedTarget;
  if (activeTarget?.contains(nextTarget)) return;
  hideCard();
});

window.addEventListener(
  "scroll",
  () => {
    if (activeTarget) positionCard(activeTarget);
  },
  true,
);

window.addEventListener("resize", () => {
  if (activeTarget) positionCard(activeTarget);
});
