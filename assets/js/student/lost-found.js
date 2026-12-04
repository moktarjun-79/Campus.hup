
let student = requireRole("student");

// ---------- 1. DISPLAY ----------

function authorOf(item) {
    // If the account was deleted, the logged student still sees his own name.
    return getUserName(item.userId, item.userId === student.id ? getFullName(student) : "Student");
}

function renderAnnouncements() {
    let items = getData(KEYS.LOST_FOUND);
    let searchText = getValue("studentLostSearch").toLowerCase();
    let selectedType = document.getElementById("studentLostFilter").value;
    let html = "";
    let displayedCount = 0;
    let lostCount = 0;
    let foundCount = 0;

    for (let i = 0; i < items.length; i++) {
        let item = items[i];
        let itemStatus = item.status || "Open";

        if (item.type === "Lost") {
            lostCount++;
        }
        if (item.type === "Found") {
            foundCount++;
        }

        let values = [item.title, item.category, item.location, item.description, authorOf(item)];
        if (!matchesSearch(searchText, values) || (selectedType !== "" && item.type !== selectedType)) {
            continue;
        }
        displayedCount++;

        // Only the owner can change his announcement.
        let ownerActions = "";
        if (item.userId === student.id) {
            let statusButton = '<button type="button" class="btn btn-sm btn-outline-secondary" data-lost-reopen="' + escapeHTML(item.id) + '">Reopen</button>';
            if (itemStatus === "Open") {
                statusButton = '<button type="button" class="btn btn-sm btn-outline-success" data-lost-resolve="' + escapeHTML(item.id) + '">Mark Resolved</button>';
            }
            ownerActions = '<div class="lost-student-actions">' + statusButton +
                '<button type="button" class="btn btn-sm btn-outline-primary" data-lost-edit="' + escapeHTML(item.id) + '">Edit</button>' +
                '<button type="button" class="btn btn-sm btn-outline-danger" data-lost-delete="' + escapeHTML(item.id) + '">Delete</button></div>';
        }

        html += '<div class="col-md-6 col-xl-4"><article class="service-item lost-student-card">' +
            '<div class="d-flex justify-content-between align-items-center gap-2 mb-3">' +
            '<span class="lost-type-badge ' + (item.type === "Found" ? "found" : "lost") + '">' + escapeHTML(item.type || "Unknown") + "</span>" +
            '<span class="lost-status-badge ' + (itemStatus === "Resolved" ? "resolved" : "open") + '">' + escapeHTML(itemStatus) + "</span></div>" +
            "<h5>" + escapeHTML(item.title || "Untitled") + "</h5>" +
            '<p class="lost-student-description">' + escapeHTML(item.description || "No description provided.") + "</p>" +
            '<div class="lost-student-details">' +
            '<p><i class="bi bi-tag"></i> ' + escapeHTML(item.category || "Not specified") + "</p>" +
            '<p><i class="bi bi-geo-alt"></i> ' + escapeHTML(item.location || "Not specified") + "</p>" +
            '<p><i class="bi bi-person"></i> ' + escapeHTML(authorOf(item)) + "</p>" +
            '<p><i class="bi bi-calendar3"></i> ' + escapeHTML(formatDate(item.createdAt, false, "Date not specified")) + "</p></div>" +
            ownerActions + "</article></div>";
    }

    if (displayedCount === 0) {
        html = '<div class="col-12"><div class="empty-state">No announcements found.</div></div>';
    }

    document.getElementById("studentLostList").innerHTML = html;
    setText("studentLostDisplayed", displayedCount + " Announcements");
    setText("studentLostTotal", items.length);
    setText("studentLostCount", lostCount);
    setText("studentFoundCount", foundCount);
}

// ---------- 2. FORM ----------

function resetAnnouncementForm() {
    document.getElementById("studentLostForm").reset();
    document.getElementById("studentLostEditId").value = "";
    setText("lostFormHeading", "Publish an Announcement");
    document.getElementById("studentLostSubmit").innerHTML = '<i class="bi bi-plus-circle me-1"></i> Publish Announcement';
    document.getElementById("studentLostCancel").hidden = true;
}

function saveAnnouncement(event) {
    event.preventDefault();

    let items = getData(KEYS.LOST_FOUND);
    let editId = document.getElementById("studentLostEditId").value;
    let title = getValue("studentLostTitle");
    let type = document.getElementById("studentLostType").value;
    let category = getValue("studentLostCategory");
    let location = getValue("studentLostLocation");
    let description = getValue("studentLostDescription");

    if (title === "" || category === "" || location === "") {
        showMessage("lostStudentMessage", "Please complete the required fields.", "warning", true);
        return;
    }

    if (editId !== "") {
        // UPDATE (only your own announcement)
        let item = findById(items, editId);
        if (item === null || item.userId !== student.id) {
            return;
        }
        item.title = title;
        item.type = type;
        item.category = category;
        item.location = location;
        item.description = description;
        item.updatedAt = new Date().toISOString();
    } else {
        // CREATE
        items.unshift({
            id: makeId(),
            title: title,
            type: type,
            category: category,
            location: location,
            description: description,
            userId: student.id,
            status: "Open",
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        });
    }

    if (saveData(KEYS.LOST_FOUND, items) === false) {
        showMessage("lostStudentMessage", "Could not save your announcement. Please try again.", "danger", true);
        return;
    }

    // The admin dashboard reads this log to show the announcement details.
    addLog("Lost & Found Announcement",
        "Item: " + title + " | Type: " + type + " | Student: " + getFullName(student) +
        " | Matricule: " + student.matricule + " | Category: " + category +
        " | Location: " + location + " | Description: " + description);
    showMessage("lostStudentMessage",
        editId ? "Announcement updated successfully." : "Announcement published successfully.", "success", true);
    resetAnnouncementForm();
    renderAnnouncements();
}

// ---------- 3. EDIT, DELETE AND CHANGE STATUS ----------

function handleAnnouncementClick(event) {
    let buttons = {
        edit: event.target.closest("[data-lost-edit]"),
        delete: event.target.closest("[data-lost-delete]"),
        resolve: event.target.closest("[data-lost-resolve]"),
        reopen: event.target.closest("[data-lost-reopen]")
    };

    // Which button was clicked? Its id is in the data attribute.
    let action = "";
    let selectedId = null;
    for (let name in buttons) {
        if (buttons[name] !== null) {
            action = name;
            selectedId = buttons[name].getAttribute("data-lost-" + name);
        }
    }
    if (selectedId === null) {
        return;
    }

    let items = getData(KEYS.LOST_FOUND);
    let item = findById(items, selectedId);
    if (item === null || item.userId !== student.id) {
        return;
    }

    if (action === "edit") {
        setValues({
            studentLostEditId: item.id,
            studentLostTitle: item.title || "",
            studentLostType: item.type || "Lost",
            studentLostCategory: item.category || "",
            studentLostLocation: item.location || "",
            studentLostDescription: item.description || ""
        });
        setText("lostFormHeading", "Edit Your Announcement");
        document.getElementById("studentLostSubmit").innerHTML = '<i class="bi bi-check-circle me-1"></i> Save Changes';
        document.getElementById("studentLostCancel").hidden = false;
        document.getElementById("studentLostForm").scrollIntoView({ behavior: "smooth", block: "start" });
        return;
    }

    if (action === "delete") {
        if (!confirm("Are you sure you want to delete this announcement?")) {
            return;
        }
        items = removeById(items, selectedId);
    } else if (action === "resolve") {
        item.status = "Resolved";
    } else {
        item.status = "Open";
    }

    if (saveData(KEYS.LOST_FOUND, items) === false) {
        showMessage("lostStudentMessage", "Could not update the announcement.", "danger", true);
        return;
    }

    addLog("Lost & Found Announcement Updated", item.title || "Announcement");
    showMessage("lostStudentMessage", action === "delete" ? "Announcement deleted." : "Announcement updated.", "success", true);
    renderAnnouncements();
}

// ---------- 4. START THE PAGE ----------

if (student !== null) {
    setText("studentName", getFullName(student));
    setupLogout("logoutBtn", "Logout", "Student logged out: " + student.matricule);

    document.getElementById("studentLostForm").addEventListener("submit", saveAnnouncement);
    document.getElementById("studentLostCancel").addEventListener("click", resetAnnouncementForm);
    document.getElementById("studentLostList").addEventListener("click", handleAnnouncementClick);
    document.getElementById("studentLostSearch").addEventListener("input", renderAnnouncements);
    document.getElementById("studentLostFilter").addEventListener("change", renderAnnouncements);

    renderAnnouncements();
}
