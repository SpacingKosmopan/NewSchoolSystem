export const Toast = (() => {
  const container = document.querySelector("#toast-container");

  const config = {
    success: {
      icon: "✓",
      title: "Sukces",
    },
    error: {
      icon: "✕",
      title: "Błąd",
    },
    warning: {
      icon: "⚠",
      title: "Ostrzeżenie",
    },
    info: {
      icon: "ⓘ",
      title: "Informacja",
    },
  };

  function show(message, type = "info", duration = 4000) {
    const settings = config[type] || config.info;

    const toast = document.createElement("div");
    toast.className = `toast toast--${type}`;

    const icon = document.createElement("div");
    icon.className = "toast__icon";
    icon.textContent = settings.icon;

    const content = document.createElement("div");
    content.className = "toast__content";

    const title = document.createElement("div");
    title.className = "toast__title";
    title.textContent = settings.title;

    const text = document.createElement("div");
    text.className = "toast__message";
    text.textContent = message;

    const close = document.createElement("button");
    close.className = "toast__close";
    close.textContent = "×";
    close.setAttribute("aria-label", "Zamknij powiadomienie");

    const progress = document.createElement("div");
    progress.className = "toast__progress";
    progress.style.animationDuration = `${duration}ms`;

    content.append(title, text);
    toast.append(icon, content, close, progress);
    container.appendChild(toast);

    let timeout;

    function remove() {
      clearTimeout(timeout);

      if (!toast.isConnected) return;

      toast.classList.remove("show");
      toast.classList.add("hide");

      toast.addEventListener("transitionend", () => toast.remove(), {
        once: true,
      });

      // Zabezpieczenie na wypadek braku transitionend
      setTimeout(() => toast.remove(), 400);
    }

    close.addEventListener("click", remove);

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        toast.classList.add("show");
      });
    });

    timeout = setTimeout(remove, duration);

    return {
      close: remove,
    };
  }

  return {
    show,

    success(message, duration) {
      return show(message, "success", duration);
    },

    error(message, duration) {
      return show(message, "error", duration);
    },

    warning(message, duration) {
      return show(message, "warning", duration);
    },

    info(message, duration) {
      return show(message, "info", duration);
    },
  };
})();

/*
Toast.success("Dane zostały zapisane!", 1000);

Toast.error("Nie udało się zapisać danych.", 3000);

Toast.warning("Nie wszystkie pola zostały uzupełnione.", 2000);

Toast.info("Nowa aktualizacja jest dostępna.", 500);
*/
