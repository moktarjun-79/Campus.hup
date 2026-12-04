// ---------- 1. READ AND WRITE THE PAGE ----------

//escapeHTML protects text before it is shown with innerHTML.
function escapeHTML(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function getValue(id) {
  return document.getElementById(id).value.trim();
}

function setText(id, text) {
  document.getElementById(id).textContent = text;
}

// Example: setValues({ title: "A", city: "B" }) fills the inputs with these ids.
function setValues(values) {
  for (let id in values) {
    document.getElementById(id).value = values[id];
  }
}

// Shows a Bootstrap alert inside the box. Dismissible = true adds a close button.
function showMessage(boxId, message, type, dismissible) {
  let alertClass = "alert alert-" + (type || "success");
  let closeButton = "";

  if (dismissible === true) {
    alertClass += " alert-dismissible fade show";
    closeButton =
      '<button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>';
  }

  document.getElementById(boxId).innerHTML =
    '<div class="' +
    alertClass +
    '" role="alert">' +
    escapeHTML(message) +
    closeButton +
    "</div>";
}

// One box of a dashboard list: a title and some lines of text.
function listItem(title, lines) {
  let html =
    '<div class="dashboard-list-item"><h4>' + escapeHTML(title) + "</h4>";
  for (let i = 0; i < lines.length; i++) {
    html += "<p>" + escapeHTML(lines[i]) + "</p>";
  }
  return html + "</div>";
}

// Puts the list items in a dashboard box, or an "empty" text if there is no item.
function fillList(boxId, html, emptyText) {
  document.getElementById(boxId).innerHTML =
    html || '<p class="dashboard-empty">' + emptyText + "</p>";
}

// searchText must already be lower case. True if one of the values contains it.
function matchesSearch(searchText, values) {
  for (let i = 0; i < values.length; i++) {
    if (
      String(values[i] || "")
        .toLowerCase()
        .includes(searchText)
    ) {
      return true;
    }
  }
  return false;
}

function formatDate(value, withTime, fallback) {
  let date = new Date(value);
  if (!value || isNaN(date.getTime())) {
    return fallback;
  }
  return withTime ? date.toLocaleString() : date.toLocaleDateString();
}

// ---------- 2. NAMES ----------

function getFullName(user) {
  let name = ((user.firstName || "") + " " + (user.lastName || "")).trim();
  return name || user.matricule || "";
}

// Name of the user with this id. notFoundText is used if the account no longer exists.
function getUserName(userId, notFoundText) {
  let user = findById(getData(KEYS.USERS), userId);
  if (user === null) {
    return notFoundText;
  }
  return getFullName(user) || "Student";
}

// ---------- 3. EVENTS AND TEAM UP PROJECTS (used by several pages) ----------

function getEventDate(event) {
  return event.date || event.eventDate || "";
}

function countUpcomingEvents(events) {
  let count = 0;
  for (let i = 0; i < events.length; i++) {
    if (getEventDate(events[i]) >= today()) {
      count++;
    }
  }
  return count;
}

function getMembers(project) {
  return Array.isArray(project.members) ? project.members : [];
}

function migrateProjectPlaces(projects) {
  let changed = false;

  for (let i = 0; i < projects.length; i++) {
    let project = projects[i];
    if (project.placesCounted === true) {
      continue;
    }
    let oldPlaces = Number(project.positions);
    if (!Number.isFinite(oldPlaces)) {
      oldPlaces = 0;
    }
    let acceptedMembers = Math.max(0, getMembers(project).length - 1);
    project.positions = Math.max(0, oldPlaces - acceptedMembers);
    project.status = project.positions > 0 ? "Open" : "Full";
    project.placesCounted = true;
    changed = true;
  }

  if (changed) {
    saveData(KEYS.PROJECTS, projects);
  }
}
