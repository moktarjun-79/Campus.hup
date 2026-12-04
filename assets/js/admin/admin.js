let admin = requireRole("admin");

if (admin !== null) {
    setText("adminName", getFullName(admin));

    if (document.getElementById("adminRecentActivity") !== null) {
        showAdminDashboard();
    } else {
        showStudentsPage();
    }
}

// ---------- 1. ADMIN DASHBOARD ----------

function showAdminDashboard() {
    let users = getData(KEYS.USERS);
    let logs = getData(KEYS.ACTIVITY_LOGS);
    let lostFound = getData(KEYS.LOST_FOUND);

    // Statistics. Total Accounts includes the admin; Registered Students counts students only.
    let studentCount = 0;
    for (let i = 0; i < users.length; i++) {
        if (users[i].role === "student") {
            studentCount++;
        }
    }

    setText("adminUsersCount", users.length);
    setText("approvedCount", studentCount);
    setText("adminRegistrationsCount", getData(KEYS.REGISTRATIONS).length);
    setText("adminLogsCount", logs.length);
    setText("adminResourcesCount", getData(KEYS.RESOURCES).length);
    setText("adminEventsCount", getData(KEYS.EVENTS).length);
    setText("adminLostCount", lostFound.length);
    setText("adminProjectsCount", getData(KEYS.PROJECTS).length);
    setText("adminPostsCount", getData(KEYS.POSTS).length);

    // Recent activity = activity logs + Lost & Found announcements with their details.
    // Each activity keeps its date (to sort) and its finished HTML (to show).
    let activities = [];

    for (let i = 0; i < logs.length; i++) {
        if (String(logs[i].action || "").indexOf("Lost & Found Announcement") !== -1) {
            continue;
        }
        let dateText = formatDate(logs[i].date, true, "Date not available");
        activities.push({
            date: logs[i].date,
            html: listItem(logs[i].action || "Activity", [logs[i].details || "", dateText])
        });
    }

    for (let i = 0; i < lostFound.length; i++) {
        let item = lostFound[i];
        let date = item.createdAt || item.updatedAt;
        let title = item.type === "Found" ? "Item Found Announcement" : "Lost Item Announcement";

        activities.push({
            date: date,
            html: '<div class="dashboard-list-item"><h4>' + title + "</h4>" +
                "<p><strong>Item:</strong> " + escapeHTML(item.title || "Untitled announcement") + "</p>" +
                "<p><strong>Student:</strong> " + escapeHTML(getUserName(item.userId, "Unknown student")) + "</p>" +
                "<p><strong>Category:</strong> " + escapeHTML(item.category || "Not specified") +
                " &nbsp; | &nbsp; <strong>Location:</strong> " + escapeHTML(item.location || "Not specified") + "</p>" +
                "<p><strong>Description:</strong> " + escapeHTML(item.description || "No description provided") + "</p>" +
                "<p><strong>Status:</strong> " + escapeHTML(item.status || "Open") + "</p>" +
                '<p><a href="lost-found.html">View Lost & Found management</a></p>' +
                "<p>" + escapeHTML(formatDate(date, true, "Date not available")) + "</p></div>"
        });
    }

    // Newest first, 10 at most.
    activities.sort(function (a, b) {
        return new Date(b.date || 0) - new Date(a.date || 0);
    });

    let html = "";
    for (let i = 0; i < activities.length && i < 10; i++) {
        html += activities[i].html;
    }
    fillList("adminRecentActivity", html, "No activity recorded.");
}

// ---------- 2. ADMIN STUDENTS ----------

// Only created accounts are shown. APPROVED_STUDENTS stays private.
function getStudentAccounts() {
    let users = getData(KEYS.USERS);
    let students = [];
    for (let i = 0; i < users.length; i++) {
        if (users[i].role === "student") {
            students.push(users[i]);
        }
    }
    return students;
}

function displayStudents() {
    let students = getStudentAccounts();
    let searchText = getValue("studentSearch").toLowerCase();
    let statusValue = document.getElementById("statusFilter").value;
    let activeCount = 0;
    let html = "";

    for (let i = 0; i < students.length; i++) {
        let student = students[i];
        let isActive = student.active !== false;
        let fullName = (student.firstName || "") + " " + (student.lastName || "");

        if (isActive) {
            activeCount++;
        }

        let matchesStatus = statusValue === "all" ||
            (statusValue === "active" && isActive) ||
            (statusValue === "inactive" && !isActive);

        if (matchesStatus && matchesSearch(searchText, [fullName, student.matricule, student.email])) {
            html += "<tr>" +
                '<td><span class="student-name">' + escapeHTML(fullName.trim() || "Student") + "</span></td>" +
                "<td>" + escapeHTML(student.matricule || "") + "</td>" +
                "<td>" + escapeHTML(student.email || "—") + "</td>" +
                '<td><span class="student-status ' + (isActive ? "status-active" : "status-inactive") + '">' +
                (isActive ? "Active" : "Inactive") + "</span></td>" +
                "<td>Account created</td>" +
                '<td><button type="button" class="btn btn-sm ' + (isActive ? "btn-outline-danger" : "btn-outline-success") +
                ' student-status-button" data-matricule="' + escapeHTML(student.matricule || "") + '">' +
                (isActive ? "Deactivate" : "Activate") + "</button></td></tr>";
        }
    }

    if (html === "") {
        html = '<tr><td colspan="6" class="students-empty">No registered student accounts found.</td></tr>';
    }

    document.getElementById("studentsTableBody").innerHTML = html;
    setText("totalStudents", students.length);
    setText("activeStudents", activeCount);
    setText("inactiveStudents", students.length - activeCount);
}

function changeStudentStatus(matricule) {
    // " mt-3" adds a top margin to the alert (same look as before).
    let users = getData(KEYS.USERS);
    let student = findByMatricule(users, matricule, "student");

    if (student === null) {
        showMessage("studentsMessage", "Registered student account was not found.", "danger mt-3");
        return;
    }

    // Active becomes inactive, inactive becomes active.
    let newStatus = student.active === false;
    student.active = newStatus;

    if (saveData(KEYS.USERS, users) === false) {
        showMessage("studentsMessage", "Could not save the student status.", "danger mt-3");
        return;
    }

    addLog(newStatus ? "Student Activated" : "Student Deactivated", "Student account status changed: " + matricule);
    showMessage("studentsMessage", newStatus ? "Student activated successfully." : "Student deactivated successfully.", "success mt-3");
    displayStudents();
}

function showStudentsPage() {
    document.getElementById("studentSearch").addEventListener("input", displayStudents);
    document.getElementById("statusFilter").addEventListener("change", displayStudents);
    document.getElementById("studentsTableBody").addEventListener("click", function (event) {
        let button = event.target.closest(".student-status-button");
        if (button !== null) {
            changeStudentStatus(button.getAttribute("data-matricule"));
        }
    });

    displayStudents();
}
