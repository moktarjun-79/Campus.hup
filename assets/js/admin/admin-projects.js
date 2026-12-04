let admin = requireRole("admin");

// A project is "Full" when it is Full / Closed or has no free place.
function getProjectStatus(project) {
    if (project.status === "Full" || project.status === "Closed" || Number(project.positions) <= 0) {
        return "Full";
    }
    return "Open";
}

function updateProjectStatistics(projects, requests) {
    let openCount = 0;
    let pendingCount = 0;
    let memberCount = 0;

    for (let i = 0; i < projects.length; i++) {
        if (projects[i].status !== "Full" && Number(projects[i].positions) > 0) {
            openCount++;
        }
        memberCount += getMembers(projects[i]).length;
    }
    for (let i = 0; i < requests.length; i++) {
        if (requests[i].status === "Pending") {
            pendingCount++;
        }
    }

    setText("totalProjects", projects.length);
    setText("openProjects", openCount);
    setText("pendingProjectRequests", pendingCount);
    setText("totalProjectMembers", memberCount);
}

// Rebuilds the category list from the projects and keeps the selected value.
function populateProjectCategories(projects) {
    let select = document.getElementById("projectCategoryFilter");
    let selected = select.value;
    let categories = [];

    for (let i = 0; i < projects.length; i++) {
        let category = projects[i].category || "Other";
        if (!categories.includes(category)) {
            categories.push(category);
        }
    }
    categories.sort();

    select.innerHTML = '<option value="">All Categories</option>';
    for (let i = 0; i < categories.length; i++) {
        let option = document.createElement("option");
        option.value = categories[i];
        option.textContent = categories[i];
        select.appendChild(option);
    }
    select.value = selected;
}

function renderAdminProjects() {
    let projects = getData(KEYS.PROJECTS);
    migrateProjectPlaces(projects);
    let requests = getData(KEYS.PROJECT_REQUESTS);
    let search = getValue("projectSearch").toLowerCase();
    let category = document.getElementById("projectCategoryFilter").value;
    let status = document.getElementById("projectStatusFilter").value;
    let rows = "";
    let shown = 0;

    updateProjectStatistics(projects, requests);
    populateProjectCategories(projects);

    for (let i = 0; i < projects.length; i++) {
        let project = projects[i];
        let projectCategory = project.category || "Other";
        let projectStatus = getProjectStatus(project);
        let ownerName = getUserName(project.userId, "Unknown student");
        let members = getMembers(project);

        // Same text as before: the description is added even when it is missing.
        if (!matchesSearch(search, [(project.title || "") + " " + project.description + " " + projectCategory + " " + ownerName]) ||
            (category !== "" && projectCategory !== category) ||
            (status !== "" && projectStatus !== status)) {
            continue;
        }
        shown++;

        let memberHTML = "";
        for (let j = 0; j < members.length; j++) {
            memberHTML += '<small class="d-block">' + escapeHTML(getUserName(members[j], "Unknown student")) + "</small>";
        }

        let requestCount = 0;
        let requestHTML = "";
        for (let j = 0; j < requests.length; j++) {
            if (requests[j].projectId === project.id) {
                requestCount++;
                requestHTML += '<div class="project-request-item"><strong>' + escapeHTML(getUserName(requests[j].userId, "Unknown student")) +
                    "</strong><small>" + escapeHTML(requests[j].status || "Pending") + "</small></div>";
            }
        }

        rows += "<tr>" +
            '<td><div class="project-admin-title">' + escapeHTML(project.title || "Untitled project") + "</div>" +
            '<div class="project-admin-description">' + escapeHTML(project.description || "") + "</div></td>" +
            "<td>" + escapeHTML(projectCategory) + "</td>" +
            "<td>" + escapeHTML(ownerName) + "</td>" +
            "<td><details><summary>" + members.length + ' member(s)</summary><div class="mt-2">' + (memberHTML || "<small>No members</small>") + "</div></details></td>" +
            "<td>" + Number(project.positions || 0) + " available</td>" +
            '<td><details class="project-requests-details"><summary>' + requestCount + " request(s)</summary>" + (requestHTML || "<small>No requests</small>") + "</details></td>" +
            '<td><span class="project-status-badge ' + (projectStatus === "Open" ? "open" : "closed") + '">' + escapeHTML(projectStatus) + "</span></td>" +
            '<td class="project-admin-actions"><button class="btn btn-sm btn-outline-danger" data-admin-delete-project="' + escapeHTML(project.id) + '">Delete</button></td></tr>';
    }

    document.getElementById("projectsAdminTable").innerHTML = rows ||
        '<tr><td colspan="8" class="text-center py-4 text-muted">No projects found.</td></tr>';
    setText("displayedProjects", shown + " Projects");
}

function deleteProject(projectId) {
    if (!confirm("Delete this project and all related join requests?")) {
        return;
    }

    let requests = getData(KEYS.PROJECT_REQUESTS);
    let remaining = [];
    for (let i = 0; i < requests.length; i++) {
        if (requests[i].projectId !== projectId) {
            remaining.push(requests[i]);
        }
    }

    saveData(KEYS.PROJECTS, removeById(getData(KEYS.PROJECTS), projectId));
    saveData(KEYS.PROJECT_REQUESTS, remaining);
    addLog("Team Up", "An administrator deleted a project");
    showMessage("adminProjectMessage", "Project and related requests deleted.", "success", true);
    renderAdminProjects();
}

// ---------- START THE PAGE ----------

if (admin !== null) {
    setText("adminName", getFullName(admin));
    setupLogout("logoutBtn", "", ""); // confirmation only, as before

    document.getElementById("projectSearch").addEventListener("input", renderAdminProjects);
    document.getElementById("projectCategoryFilter").addEventListener("change", renderAdminProjects);
    document.getElementById("projectStatusFilter").addEventListener("change", renderAdminProjects);

    document.getElementById("projectsAdminTable").addEventListener("click", function (event) {
        let button = event.target.closest("[data-admin-delete-project]");
        if (button !== null) {
            deleteProject(button.dataset.adminDeleteProject);
        }
    });

    renderAdminProjects();
}
