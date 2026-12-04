
let admin = requireRole("admin");

const PUBLISH_LABEL = '<i class="bi bi-plus-circle me-2"></i> Publish Event';

// ---------- 1. DISPLAY ----------

function updateAdminEventStatistics() {
    let events = getData(KEYS.EVENTS);
    setText("totalAdminEvents", events.length);
    setText("totalEventRegistrations", getData(KEYS.REGISTRATIONS).length);
    setText("totalUpcomingEvents", countUpcomingEvents(events));
}

function renderAdminEvents() {
    let events = getData(KEYS.EVENTS);
    let registrations = getData(KEYS.REGISTRATIONS);
    let searchText = getValue("adminEventSearch").toLowerCase();
    let html = "";

    for (let i = 0; i < events.length; i++) {
        let item = events[i];

        if (matchesSearch(searchText, [item.title, item.location, item.description])) {
            // How many students registered for this event?
            let registrationCount = 0;
            for (let j = 0; j < registrations.length; j++) {
                if (registrations[j].eventId === item.id) {
                    registrationCount++;
                }
            }

            html += "<tr>" +
                "<td><strong>" + escapeHTML(item.title || "Untitled Event") + "</strong></td>" +
                "<td>" + escapeHTML(getEventDate(item) || "Not specified") + "</td>" +
                "<td>" + escapeHTML(item.location || "Not specified") + "</td>" +
                "<td>" + registrationCount + "</td>" +
                "<td>" +
                '<button class="btn btn-sm btn-outline-primary me-1" data-edit-admin-event="' + escapeHTML(item.id) + '">' +
                '<i class="bi bi-pencil"></i> Edit</button>' +
                '<button class="btn btn-sm btn-outline-danger" data-delete-admin-event="' + escapeHTML(item.id) + '">' +
                '<i class="bi bi-trash"></i> Delete</button>' +
                "</td></tr>";
        }
    }

    if (html === "") {
        html = '<tr><td colspan="5" class="text-center text-secondary py-4">No events found.</td></tr>';
    }
    document.getElementById("adminEventsTable").innerHTML = html;
}

// ---------- 2. CREATE OR UPDATE ----------

function saveEvent(event) {
    event.preventDefault();

    let events = getData(KEYS.EVENTS);
    let editId = document.getElementById("adminEventEditId").value;
    let title = getValue("adminEventTitle");
    let date = document.getElementById("adminEventDate").value;
    let location = getValue("adminEventLocation");
    let description = getValue("adminEventDescription");

    if (title === "" || date === "" || location === "" || description === "") {
        showMessage("adminEventMessage", "Please complete all required fields.", "danger");
        return;
    }

    if (editId !== "") {
        // UPDATE
        let found = findById(events, editId);
        if (found === null) {
            showMessage("adminEventMessage", "Event not found.", "danger");
            return;
        }
        found.title = title;
        found.description = description;
        found.date = date;
        found.location = location;
        found.updatedAt = new Date().toISOString();

        if (!saveData(KEYS.EVENTS, events)) {
            showMessage("adminEventMessage", "Could not save event changes.", "danger");
            return;
        }
        addLog("Event Updated", title);
        showMessage("adminEventMessage", "Event updated successfully.", "success");
    } else {
        // CREATE
        events.unshift({
            id: makeId(),
            title: title,
            description: description,
            date: date,
            location: location,
            createdBy: admin.id,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        });

        if (!saveData(KEYS.EVENTS, events)) {
            showMessage("adminEventMessage", "Could not publish the event.", "danger");
            return;
        }
        addLog("Event Published", title);
        showMessage("adminEventMessage", "Event published successfully.", "success");
    }

    document.getElementById("adminEventForm").reset();
    document.getElementById("adminEventEditId").value = "";
    document.getElementById("adminEventSubmit").innerHTML = PUBLISH_LABEL;
    document.getElementById("eventFormTitle").innerHTML =
        '<i class="bi bi-calendar-plus me-2 text-primary"></i> Create New Event';

    renderAdminEvents();
    updateAdminEventStatistics();
}

// ---------- 3. EDIT AND DELETE ----------

function deleteEvent(eventId) {
    if (!confirm("Delete this event and all its registrations?")) {
        return;
    }

    // Delete the event and every registration made for it.
    let registrations = getData(KEYS.REGISTRATIONS);
    let remaining = [];
    for (let i = 0; i < registrations.length; i++) {
        if (registrations[i].eventId !== eventId) {
            remaining.push(registrations[i]);
        }
    }

    let eventsSaved = saveData(KEYS.EVENTS, removeById(getData(KEYS.EVENTS), eventId));
    let registrationsSaved = saveData(KEYS.REGISTRATIONS, remaining);

    if (!eventsSaved || !registrationsSaved) {
        showMessage("adminEventMessage", "An error occurred while deleting the event.", "danger");
        return;
    }

    addLog("Event Deleted", eventId);
    showMessage("adminEventMessage", "Event and its registrations deleted successfully.", "success");
    renderAdminEvents();
    updateAdminEventStatistics();
}

function editEvent(eventId) {
    let selected = findById(getData(KEYS.EVENTS), eventId);
    if (selected === null) {
        return;
    }

    setValues({
        adminEventEditId: selected.id,
        adminEventTitle: selected.title || "",
        adminEventDate: getEventDate(selected),
        adminEventLocation: selected.location || "",
        adminEventDescription: selected.description || ""
    });
    document.getElementById("adminEventSubmit").innerHTML = '<i class="bi bi-check-circle me-2"></i> Save Changes';
    document.getElementById("eventFormTitle").textContent = "Edit Event";
    document.getElementById("adminEventForm").scrollIntoView({ behavior: "smooth" });
}

// ---------- 4. START THE PAGE ----------

if (admin !== null) {
    setText("adminName", getFullName(admin));
    setupLogout("logoutBtn", "Admin Logout", "Administrator logged out.");

    document.getElementById("adminEventForm").addEventListener("submit", saveEvent);
    document.getElementById("adminEventSearch").addEventListener("input", renderAdminEvents);

    document.getElementById("adminEventsTable").addEventListener("click", function (event) {
        let editButton = event.target.closest("[data-edit-admin-event]");
        let deleteButton = event.target.closest("[data-delete-admin-event]");

        if (editButton !== null) {
            editEvent(editButton.dataset.editAdminEvent);
        }
        if (deleteButton !== null) {
            deleteEvent(deleteButton.dataset.deleteAdminEvent);
        }
    });

    // The Clear button resets the fields by itself; here we reset the labels.
    document.getElementById("adminEventReset").addEventListener("click", function () {
        document.getElementById("adminEventEditId").value = "";
        document.getElementById("adminEventSubmit").innerHTML = PUBLISH_LABEL;
        document.getElementById("eventFormTitle").textContent = "Create New Event";
    });

    renderAdminEvents();
    updateAdminEventStatistics();
}
