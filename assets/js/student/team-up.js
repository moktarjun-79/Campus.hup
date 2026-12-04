let student = requireRole("student");
let openedProjectId = null; // the project open in the workspace (used by team-room.js)

function projectMessage(message, type) {
    showMessage("serviceMessage", message, type, true);
}

// Number of free places (never negative).
function getPlaces(project) {
    let places = Number(project.positions);
    return Number.isFinite(places) && places > 0 ? places : 0;
}

// ---------- 1. DISPLAY THE PROJECT CARDS ----------

function getActionHTML(project, places, myRequest) {
    let id = escapeHTML(project.id);
    let openButton = '<button class="btn btn-primary btn-sm" data-open-project="' + id + '"><i class="bi bi-folder2-open me-1"></i>Open Project</button>';

    if (project.userId === student.id) {
        return '<span class="badge text-bg-primary">Your project</span><div class="d-flex flex-wrap gap-2 mt-3">' +
            openButton +
            '<button class="btn btn-sm btn-outline-primary" data-edit-project="' + id + '">Edit</button>' +
            '<button class="btn btn-sm btn-outline-danger" data-delete-project="' + id + '">Delete</button></div>';
    }
    if (getMembers(project).includes(student.id)) {
        return '<p class="mt-3 mb-2">You are a team member.</p>' + openButton;
    }
    if (myRequest !== null) {
        return '<p class="mt-3 mb-0">Your request: <strong>' + escapeHTML(myRequest.status) + "</strong></p>";
    }
    if (places > 0 && project.status !== "Full") {
        return '<button class="btn btn-primary btn-sm mt-2" data-join-project="' + id + '">Request to Join</button>';
    }
    return '<span class="badge text-bg-secondary mt-2">No places available</span>';
}

// The owner sees the pending requests of his project with Accept / Reject buttons.
function getPendingHTML(pending) {
    let html = '<div class="border-top mt-3 pt-3"><h6 class="mb-2">Pending requests (' + pending.length + ")</h6>";

    if (pending.length === 0) {
        html += '<small class="text-muted">No pending requests.</small>';
    }
    for (let i = 0; i < pending.length; i++) {
        html += '<div class="d-flex flex-wrap justify-content-between align-items-center gap-2 border rounded p-2 mb-2">' +
            '<span class="small">' + escapeHTML(getUserName(pending[i].userId, "Student")) + "</span>" +
            '<span class="d-flex gap-1"><button class="btn btn-sm btn-success" data-accept-request="' + escapeHTML(pending[i].id) + '">Accept</button>' +
            '<button class="btn btn-sm btn-outline-danger" data-reject-request="' + escapeHTML(pending[i].id) + '">Reject</button></span></div>';
    }
    return html + "</div>";
}

function renderTeamProjects() {
    let projects = getData(KEYS.PROJECTS);
    migrateProjectPlaces(projects);
    let requests = getData(KEYS.PROJECT_REQUESTS);
    let search = getValue("projectSearch").toLowerCase();
    let html = "";

    for (let i = 0; i < projects.length; i++) {
        let project = projects[i];
        let skills = String(project.skills || "");
        let category = String(project.category || "");
        let description = String(project.description || "");
        let places = getPlaces(project);

        if (!matchesSearch(search, [(project.title || "") + " " + category + " " + description + " " + skills])) {
            continue;
        }

        // My last request for this project, and the pending requests of everybody.
        let myRequest = null;
        let pending = [];
        for (let j = 0; j < requests.length; j++) {
            if (requests[j].projectId !== project.id) {
                continue;
            }
            if (requests[j].userId === student.id) {
                myRequest = requests[j];
            }
            if (requests[j].status === "Pending") {
                pending.push(requests[j]);
            }
        }

        html += '<div class="col-md-6 col-xl-4"><article class="team-up-card">' +
            '<span class="badge text-bg-light">' + escapeHTML(category || "Project") + "</span>" +
            "<h5>" + escapeHTML(project.title || "") + "</h5>" +
            '<p class="team-up-card-description">' + escapeHTML(description) + "</p>" +
            '<div class="team-up-card-meta"><span class="team-up-meta-chip"><i class="bi bi-person"></i>' + escapeHTML(getUserName(project.userId, "Student")) + "</span>" +
            '<span class="team-up-meta-chip"><i class="bi bi-people"></i>' + getMembers(project).length + " member(s)</span>" +
            '<span class="team-up-meta-chip"><i class="bi bi-person-plus"></i>' + places + " place(s) left</span></div>" +
            (skills ? '<p class="small text-muted mb-2"><strong>Skills:</strong> ' + escapeHTML(skills) + "</p>" : "") +
            getActionHTML(project, places, myRequest) +
            (project.userId === student.id ? getPendingHTML(pending) : "") + "</article></div>";
    }

    if (html === "") {
        html = '<div class="col-12"><div class="team-up-empty"><i class="bi bi-people fs-2 d-block mb-2"></i>No projects match your search.</div></div>';
    }
    document.getElementById("projectsList").innerHTML = html;

    renderMyProjects(projects, requests);
    renderMyRequests(projects, requests);
}

// ---------- 2. MY PROJECTS AND MY JOIN REQUESTS (tables) ----------

function renderMyProjects(projects, requests) {
    let html = "";

    for (let i = 0; i < projects.length; i++) {
        let project = projects[i];
        if (project.userId !== student.id) {
            continue;
        }

        let pendingCount = 0;
        for (let j = 0; j < requests.length; j++) {
            if (requests[j].projectId === project.id && requests[j].status === "Pending") {
                pendingCount++;
            }
        }

        let status = project.status || "Open";
        html += "<tr><td><strong>" + escapeHTML(project.title) + "</strong></td>" +
            "<td>" + escapeHTML(project.category || "Project") + "</td>" +
            '<td><span class="badge ' + (status === "Open" ? "text-bg-success" : "text-bg-secondary") + '">' + escapeHTML(status) + "</span></td>" +
            "<td>" + getMembers(project).length + "</td><td>" + getPlaces(project) + "</td><td>" + pendingCount + "</td></tr>";
    }

    if (html === "") {
        html = '<tr><td colspan="6" class="text-center text-muted py-4">You have not created any project yet.</td></tr>';
    }
    document.getElementById("myProjectsList").innerHTML = html;
}

function renderMyRequests(projects, requests) {
    let html = "";

    for (let i = 0; i < requests.length; i++) {
        let request = requests[i];
        if (request.userId !== student.id) {
            continue;
        }

        let project = findById(projects, request.projectId);
        let title = project === null ? "Deleted project" : project.title;
        let owner = project === null ? "-" : getUserName(project.userId, "Student");

        let badgeClass = "text-bg-warning";
        if (request.status === "Accepted") {
            badgeClass = "text-bg-success";
        } else if (request.status === "Rejected") {
            badgeClass = "text-bg-danger";
        }

        html += "<tr><td><strong>" + escapeHTML(title) + "</strong></td>" +
            "<td>" + escapeHTML(owner) + "</td>" +
            "<td>" + escapeHTML(new Date(request.createdAt).toLocaleDateString()) + "</td>" +
            '<td><span class="badge ' + badgeClass + '">' + escapeHTML(request.status) + "</span></td></tr>";
    }

    if (html === "") {
        html = '<tr><td colspan="4" class="text-center text-muted py-4">You have not sent any join request yet.</td></tr>';
    }
    document.getElementById("myRequestsList").innerHTML = html;
}
