
let admin = requireRole("admin");

// ---------- 1. DISPLAY ----------

function renderLostAnnouncements() {
    let items = getData(KEYS.LOST_FOUND);
    let searchText = getValue("lostAdminSearch").toLowerCase();
    let selectedType = document.getElementById("lostAdminType").value;
    let selectedStatus = document.getElementById("lostAdminStatus").value;
    let html = "";
    let displayedCount = 0;
    let lostCount = 0;
    let foundCount = 0;
    let openCount = 0;

    for (let i = 0; i < items.length; i++) {
        let item = items[i];
        let itemStatus = item.status || "Open";
        let studentName = getUserName(item.userId, "Unknown Student");

        // Statistics count ALL announcements, the table shows the filtered ones.
        if (item.type === "Lost") {
            lostCount++;
        }
        if (item.type === "Found") {
            foundCount++;
        }
        if (itemStatus === "Open") {
            openCount++;
        }

        let values = [item.title, item.category, item.location, item.description, studentName];
        if (!matchesSearch(searchText, values) ||
            (selectedType !== "" && item.type !== selectedType) ||
            (selectedStatus !== "" && itemStatus !== selectedStatus)) {
            continue;
        }
        displayedCount++;

        let statusButton = '<i class="bi bi-arrow-counterclockwise"></i> Reopen';
        if (itemStatus === "Open") {
            statusButton = '<i class="bi bi-check-circle"></i> Resolve';
        }

        html += "<tr><td>" +
            '<div class="lost-item-title">' + escapeHTML(item.title || "Untitled") + "</div>" +
            '<div class="lost-item-description">' + escapeHTML(item.description || "No description") + "</div></td>" +
            '<td><span class="lost-type-badge ' + (item.type === "Found" ? "found" : "lost") + '">' + escapeHTML(item.type || "Unknown") + "</span></td>" +
            "<td>" + escapeHTML(item.category || "Not specified") + "</td>" +
            "<td>" + escapeHTML(item.location || "Not specified") + "</td>" +
            "<td>" + escapeHTML(studentName) + "</td>" +
            "<td>" + escapeHTML(formatDate(item.createdAt, false, "Not specified")) + "</td>" +
            '<td><span class="lost-status-badge ' + (itemStatus === "Resolved" ? "resolved" : "open") + '">' + escapeHTML(itemStatus) + "</span></td>" +
            '<td><div class="lost-admin-actions">' +
            '<button type="button" class="btn btn-sm btn-outline-secondary" data-view-lost="' + escapeHTML(item.id) + '">' +
            '<i class="bi bi-eye"></i> View Details</button>' +
            '<button type="button" class="btn btn-sm btn-outline-primary" data-toggle-lost-status="' + escapeHTML(item.id) + '">' +
            statusButton + "</button>" +
            '<button type="button" class="btn btn-sm btn-outline-danger" data-delete-lost="' + escapeHTML(item.id) + '">' +
            '<i class="bi bi-trash"></i></button></div></td></tr>';
    }

    if (displayedCount === 0) {
        html = '<tr><td colspan="8" class="lost-admin-empty">' +
            '<i class="bi bi-search fs-3 d-block mb-2"></i>No announcements found.</td></tr>';
    }

    document.getElementById("lostAdminTable").innerHTML = html;
    setText("displayedLostCount", displayedCount + " Announcements");
    setText("totalLostItems", items.length);
    setText("totalLostOnly", lostCount);
    setText("totalFoundOnly", foundCount);
    setText("totalOpenLost", openCount);
}

// ---------- 2. ACTIONS ----------

function showDetails(item) {
    let student = findById(getData(KEYS.USERS), item.userId);

    setText("detailTitle", item.title || "Untitled");
    setText("detailType", item.type || "Unknown");
    setText("detailStatus", item.status || "Open");
    setText("detailStudent", student ? getUserName(item.userId, "") : "Unknown Student");
    setText("detailMatricule", student ? student.matricule || "Not specified" : "Not found");
    setText("detailCategory", item.category || "Not specified");
    setText("detailLocation", item.location || "Not specified");
    setText("detailDescription", item.description || "No description");
    setText("detailDate", formatDate(item.createdAt, true, "Not specified"));
    setText("detailUpdated", formatDate(item.updatedAt, true, "Not specified"));

    bootstrap.Modal.getOrCreateInstance(document.getElementById("lostDetailsModal")).show();
}

function changeStatus(item, items) {
    item.status = (item.status || "Open") === "Open" ? "Resolved" : "Open";
    item.updatedAt = new Date().toISOString();

    if (saveData(KEYS.LOST_FOUND, items) === false) {
        showMessage("lostAdminMessage", "Could not update announcement status.", "danger", true);
        return;
    }
    addLog("Lost & Found Status Updated", item.title + " - " + item.status);
    showMessage("lostAdminMessage", "Announcement status updated successfully.", "success", true);
    renderLostAnnouncements();
}

function deleteAnnouncement(item, items) {
    if (!confirm("Are you sure you want to delete this announcement?")) {
        return;
    }
    if (saveData(KEYS.LOST_FOUND, removeById(items, item.id)) === false) {
        showMessage("lostAdminMessage", "Could not delete announcement.", "danger", true);
        return;
    }
    addLog("Lost & Found Announcement Deleted", item.title);
    showMessage("lostAdminMessage", "Announcement deleted successfully.", "success", true);
    renderLostAnnouncements();
}

// ---------- 3. START THE PAGE ----------

if (admin !== null) {
    setText("adminName", getFullName(admin));
    setupLogout("logoutBtn", "Admin Logout", "Administrator logged out.");

    document.getElementById("lostAdminTable").addEventListener("click", function (event) {
        let viewButton = event.target.closest("[data-view-lost]");
        let statusButton = event.target.closest("[data-toggle-lost-status]");
        let deleteButton = event.target.closest("[data-delete-lost]");
        let items = getData(KEYS.LOST_FOUND);

        if (viewButton !== null) {
            let item = findById(items, viewButton.getAttribute("data-view-lost"));
            if (item !== null) {
                showDetails(item);
            }
        } else if (statusButton !== null) {
            let item = findById(items, statusButton.getAttribute("data-toggle-lost-status"));
            if (item !== null) {
                changeStatus(item, items);
            }
        } else if (deleteButton !== null) {
            let item = findById(items, deleteButton.getAttribute("data-delete-lost"));
            if (item !== null) {
                deleteAnnouncement(item, items);
            }
        }
    });

    document.getElementById("lostAdminSearch").addEventListener("input", renderLostAnnouncements);
    document.getElementById("lostAdminType").addEventListener("change", renderLostAnnouncements);
    document.getElementById("lostAdminStatus").addEventListener("change", renderLostAnnouncements);

    // When the details window starts closing, remove the focus from its button.
    // This avoids an aria-hidden warning in the browser console.
    document.getElementById("lostDetailsModal").addEventListener("hide.bs.modal", function () {
        if (document.activeElement !== null) {
            document.activeElement.blur();
        }
    });

    renderLostAnnouncements();
}
