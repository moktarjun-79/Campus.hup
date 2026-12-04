// ---------- 3. CREATE, EDIT AND DELETE A PROJECT ----------

function resetProjectForm() {
    document.getElementById("projectEditId").value = "";
    document.getElementById("projectSubmit").innerHTML = '<i class="bi bi-plus-lg me-1"></i> Publish Project';
}

function saveProject(event) {
    event.preventDefault();

    let projects = getData(KEYS.PROJECTS);
    let editId = document.getElementById("projectEditId").value;
    let places = Number(document.getElementById("projectPositions").value);
    let title = getValue("projectTitle");
    let category = document.getElementById("projectCategory").value;
    let description = getValue("projectDescription");

    if (!Number.isInteger(places) || places < 1 || places > 30) {
        projectMessage("Enter a number of teammates between 1 and 30.", "danger");
        return;
    }

    if (title === "" || category === "" || description === "") {
        projectMessage("Please complete all required fields.", "danger");
        return;
    }

    if (editId !== "") {
        let project = findById(projects, editId);
        if (project === null || project.userId !== student.id) {
            return;
        }
        project.title = title;
        project.category = category;
        project.description = description;
        project.skills = getValue("projectSkills");
        project.positions = places;
        project.updatedAt = new Date().toISOString();
        project.status = "Open";
        project.placesCounted = true;
        projectMessage("Project updated.");
    } else {
        projects.unshift({
            id: makeId(),
            title: title,
            category: category,
            description: description,
            skills: getValue("projectSkills"),
            positions: places,
            userId: student.id,
            members: [student.id],
            status: "Open",
            placesCounted: true,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        });
        projectMessage("Your project has been published.");
    }

    saveData(KEYS.PROJECTS, projects);
    addLog("Team Up", "Project created or updated");
    document.getElementById("projectForm").reset();
    resetProjectForm();
    renderTeamProjects();
}

function editProject(id) {
    let project = findById(getData(KEYS.PROJECTS), id);
    if (project === null || project.userId !== student.id) {
        return;
    }

    setValues({
        projectEditId: project.id,
        projectTitle: project.title || "",
        projectCategory: project.category || "",
        projectDescription: project.description || "",
        projectSkills: project.skills || "",
        projectPositions: getPlaces(project)
    });
    document.getElementById("projectSubmit").textContent = "Save Changes";
    document.getElementById("createProject").scrollIntoView({ behavior: "smooth" });
}

function deleteProject(id) {
    if (!confirm("Delete this project and its join requests?")) {
        return;
    }

    let projects = getData(KEYS.PROJECTS);
    let project = findById(projects, id);
    if (project !== null && project.userId === student.id) {
        projects = removeById(projects, id);
    }

    // The join requests of this project are deleted too.
    let requests = getData(KEYS.PROJECT_REQUESTS);
    let remaining = [];
    for (let i = 0; i < requests.length; i++) {
        if (requests[i].projectId !== id) {
            remaining.push(requests[i]);
        }
    }

    saveData(KEYS.PROJECTS, projects);
    saveData(KEYS.PROJECT_REQUESTS, remaining);
    projectMessage("Project deleted.");
    renderTeamProjects();
}

// ---------- 4. JOIN REQUESTS ----------

function joinProject(id) {
    let project = findById(getData(KEYS.PROJECTS), id);
    if (project === null || project.userId === student.id || getPlaces(project) < 1 || project.status === "Full") {
        projectMessage("This project is no longer accepting requests.", "warning");
        renderTeamProjects();
        return;
    }

    let requests = getData(KEYS.PROJECT_REQUESTS);
    for (let i = 0; i < requests.length; i++) {
        let sameStudent = requests[i].projectId === id && requests[i].userId === student.id;
        if (sameStudent && (requests[i].status === "Pending" || requests[i].status === "Accepted")) {
            projectMessage("You already have an active request for this project.", "warning");
            return;
        }
    }

    requests.push({
        id: makeId(),
        projectId: id,
        userId: student.id,
        status: "Pending",
        createdAt: new Date().toISOString()
    });
    saveData(KEYS.PROJECT_REQUESTS, requests);
    projectMessage("Your join request has been sent to the project owner.");
    renderTeamProjects();
}

// The owner accepts (accept = true) or rejects a pending request.
function answerRequest(requestId, accept) {
    let projects = getData(KEYS.PROJECTS);
    let requests = getData(KEYS.PROJECT_REQUESTS);
    let request = findById(requests, requestId);
    if (request === null || request.status !== "Pending") {
        return;
    }
    let project = findById(projects, request.projectId);
    if (project === null || project.userId !== student.id) {
        return;
    }

    if (accept) {
        let members = getMembers(project);
        if (members.includes(request.userId)) {
            request.status = "Accepted";
        } else if (getPlaces(project) > 0 && project.status !== "Full") {
            members.push(request.userId);
            project.members = members;
            project.positions = getPlaces(project) - 1;
            project.status = project.positions > 0 ? "Open" : "Full";
            request.status = "Accepted";
            projectMessage("Student accepted. One available place has been used.");
        } else {
            projectMessage("The project is full. This request cannot be accepted.", "danger");
            return;
        }
    } else {
        request.status = "Rejected";
        projectMessage("Join request rejected.");
    }

    saveData(KEYS.PROJECTS, projects);
    saveData(KEYS.PROJECT_REQUESTS, requests);
    renderTeamProjects();
}

// ---------- 5. START THE PAGE ----------

if (student !== null) {
    setText("studentName", getFullName(student));
    setupLogout("logoutBtn", "", ""); // confirmation only: this page never wrote a logout log

    document.getElementById("projectForm").addEventListener("submit", saveProject);
    document.getElementById("cancelProjectEdit").addEventListener("click", resetProjectForm);
    document.getElementById("projectSearch").addEventListener("input", renderTeamProjects);

    document.getElementById("projectsList").addEventListener("click", function (event) {
        let buttons = {
            open: event.target.closest("[data-open-project]"),
            edit: event.target.closest("[data-edit-project]"),
            remove: event.target.closest("[data-delete-project]"),
            join: event.target.closest("[data-join-project]"),
            accept: event.target.closest("[data-accept-request]"),
            reject: event.target.closest("[data-reject-request]")
        };

        if (buttons.open !== null) {
            openProjectRoom(buttons.open.dataset.openProject); // in team-room.js
        } else if (buttons.edit !== null) {
            editProject(buttons.edit.dataset.editProject);
        } else if (buttons.remove !== null) {
            deleteProject(buttons.remove.dataset.deleteProject);
        } else if (buttons.join !== null) {
            joinProject(buttons.join.dataset.joinProject);
        } else if (buttons.accept !== null) {
            answerRequest(buttons.accept.dataset.acceptRequest, true);
        } else if (buttons.reject !== null) {
            answerRequest(buttons.reject.dataset.rejectRequest, false);
        }
    });

    renderTeamProjects();
}
