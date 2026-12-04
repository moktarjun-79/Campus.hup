
let student = requireRole("student");

// ---------- 1. REGISTRATIONS ----------

function isRegistered(eventId) {
    let registrations = getData(KEYS.REGISTRATIONS);

    for (let i = 0; i < registrations.length; i++) {
        if (registrations[i].eventId === eventId && registrations[i].userId === student.id) {
            return true;
        }
    }
    return false;
}

function registerForEvent(eventId) {
    let selectedEvent = findById(getData(KEYS.EVENTS), eventId);

    if (selectedEvent === null) {
        return;
    }

    if (getEventDate(selectedEvent) < today()) {
        showMessage("eventMessage", "Registration is closed for this event.", "warning");
        return;
    }

    if (isRegistered(eventId)) {
        showMessage("eventMessage", "You are already registered for this event.", "warning");
        return;
    }

    let registrations = getData(KEYS.REGISTRATIONS);
    registrations.push({
        id: makeId(),
        eventId: eventId,
        userId: student.id,
        date: new Date().toISOString()
    });
    saveData(KEYS.REGISTRATIONS, registrations);

    addLog("Event Registration", "Registered for: " + selectedEvent.title);
    showMessage("eventMessage", "Registration completed successfully.", "success");
}

function cancelRegistration(eventId) {
    if (!confirm("Are you sure you want to cancel your registration?")) {
        return;
    }

    // Keep every registration except this student's registration for this event.
    let registrations = getData(KEYS.REGISTRATIONS);
    let remaining = [];

    for (let i = 0; i < registrations.length; i++) {
        if (registrations[i].eventId !== eventId || registrations[i].userId !== student.id) {
            remaining.push(registrations[i]);
        }
    }
    saveData(KEYS.REGISTRATIONS, remaining);

    addLog("Registration Cancelled", "Cancelled event registration: " + eventId);
    showMessage("eventMessage", "Your registration has been cancelled.", "success");
}

// ---------- 2. DISPLAY ----------

function updateEventStatistics() {
    let events = getData(KEYS.EVENTS);
    let registrations = getData(KEYS.REGISTRATIONS);
    let myCount = 0;

    for (let i = 0; i < registrations.length; i++) {
        if (registrations[i].userId === student.id) {
            myCount++;
        }
    }

    setText("availableEventsCount", events.length);
    setText("myEventsCount", myCount);
    setText("upcomingEventsCount", countUpcomingEvents(events));
}

function renderEvents() {
    let events = getData(KEYS.EVENTS);
    let searchText = getValue("eventSearch").toLowerCase();
    let filterValue = document.getElementById("eventFilter").value;
    let html = "";

    for (let i = 0; i < events.length; i++) {
        let item = events[i];
        let eventDate = getEventDate(item);
        let registered = isRegistered(item.id);

        let matchesFilter = true;
        if (filterValue === "upcoming") {
            matchesFilter = eventDate >= today();
        } else if (filterValue === "past") {
            matchesFilter = eventDate < today();
        } else if (filterValue === "registered") {
            matchesFilter = registered;
        }

        if (!matchesFilter || !matchesSearch(searchText, [item.title, item.description, item.location])) {
            continue;
        }

        let button = "";
        if (registered) {
            button = '<button class="btn btn-outline-danger btn-sm" data-cancel-event="' + escapeHTML(item.id) + '">Cancel Registration</button>';
        } else {
            // A past event cannot be registered.
            button = '<button class="btn btn-primary btn-sm" data-register-event="' + escapeHTML(item.id) + '"' +
                (eventDate < today() ? " disabled" : "") + ">Register Now</button>";
        }

        html += '<div class="col-md-6 col-xl-4"><div class="service-item">' +
            '<div class="mb-3 text-primary fs-2"><i class="bi bi-calendar2-event"></i></div>' +
            "<h5>" + escapeHTML(item.title || "Untitled Event") + "</h5>" +
            "<p>" + escapeHTML(item.description || "No description available.") + "</p>" +
            '<p><i class="bi bi-calendar me-2"></i>' + escapeHTML(eventDate || "Date not specified") + "</p>" +
            '<p><i class="bi bi-geo-alt me-2"></i>' + escapeHTML(item.location || "Location not specified") + "</p>" +
            '<div class="service-item-actions">' + button + "</div></div></div>";
    }

    if (html === "") {
        html = '<div class="col-12"><div class="empty-state">No events found.</div></div>';
    }
    document.getElementById("eventsList").innerHTML = html;
}

// ---------- 3. START THE PAGE ----------

if (student !== null) {
    setText("studentName", getFullName(student));
    setupLogout("logoutBtn", "Logout", "Student logged out: " + student.matricule);

    document.getElementById("eventsList").addEventListener("click", function (event) {
        let registerButton = event.target.closest("[data-register-event]");
        let cancelButton = event.target.closest("[data-cancel-event]");

        if (registerButton !== null) {
            registerForEvent(registerButton.dataset.registerEvent);
        } else if (cancelButton !== null) {
            cancelRegistration(cancelButton.dataset.cancelEvent);
        }

        renderEvents();
        updateEventStatistics();
    });

    document.getElementById("eventSearch").addEventListener("input", renderEvents);
    document.getElementById("eventFilter").addEventListener("change", renderEvents);

    renderEvents();
    updateEventStatistics();
}
