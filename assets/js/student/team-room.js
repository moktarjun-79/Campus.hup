
const TASK_STATUSES = ["To Do", "In Progress", "Completed"];

// Finds the open project. onlyOwner = true means the logged student must be the owner,
// otherwise he must be a team member.
function findOpenProject(projects, onlyOwner) {
    let project = findById(projects, openedProjectId);
    if (project === null) {
        return null;
    }
    if (onlyOwner ? project.userId !== student.id : !getMembers(project).includes(student.id)) {
        return null;
    }
    return project;
}

function hideRoom() {
    openedProjectId = null;
    document.getElementById("projectRoom").hidden = true;
    document.getElementById("projectRoomContent").innerHTML = "";
}

// ---------- 1. DISPLAY THE WORKSPACE ----------

// The assigned student changes the status with a list; the others only read it.
function getTaskHTML(task) {
    let status = task.status || "To Do";
    let control = '<span class="team-task-status">' + escapeHTML(status) + "</span>";

    if (task.assignedTo === student.id) {
        control = '<select class="form-select form-select-sm project-task-status" data-room-task-status="' + escapeHTML(task.id) + '">';
        for (let i = 0; i < TASK_STATUSES.length; i++) {
            control += '<option value="' + TASK_STATUSES[i] + '"' + (status === TASK_STATUSES[i] ? " selected" : "") + ">" + TASK_STATUSES[i] + "</option>";
        }
        control += "</select>";
    }

    return '<div class="team-task-item"><div class="team-task-details"><strong>' + escapeHTML(task.title || "Untitled task") + "</strong>" +
        (task.description ? "<small>" + escapeHTML(task.description) + "</small>" : "") +
        "<small>Assigned to: " + escapeHTML(getUserName(task.assignedTo, "Student")) + "</small></div>" +
        '<div class="team-task-state">' + control + "</div></div>";
}

function renderProjectRoom() {
    let project = findOpenProject(getData(KEYS.PROJECTS), false);
    if (project === null) {
        hideRoom();
        return;
    }

    let members = getMembers(project);
    let tasks = Array.isArray(project.tasks) ? project.tasks : [];
    let messages = Array.isArray(project.discussion) ? project.discussion : [];
    let memberHTML = "";
    let options = "";
    let taskHTML = "";
    let discussionHTML = "";
    
    for (let i = 0; i < members.length; i++) {
        let name = escapeHTML(getUserName(members[i], "Student"));
        memberHTML += '<span class="project-room-member"><i class="bi bi-person-circle me-1"></i>' + name + "</span>";
        options += '<option value="' + escapeHTML(members[i]) + '">' + name + "</option>";
    }
    for (let i = 0; i < tasks.length; i++) {
        taskHTML += getTaskHTML(tasks[i]);
    }
    for (let i = 0; i < messages.length; i++) {
        discussionHTML += '<article class="project-discussion-message"><div class="project-discussion-message-head"><strong>' +
            escapeHTML(getUserName(messages[i].userId, "Student")) + "</strong><small>" +
            escapeHTML(new Date(messages[i].createdAt).toLocaleString()) + "</small></div><p>" + escapeHTML(messages[i].text) + "</p></article>";
    }

    // Only the owner can create tasks.
    let taskForm = "";
    if (project.userId === student.id) {
        taskForm = '<form class="team-task-form project-room-task-form" id="projectRoomTaskForm">' +
            '<input type="text" class="form-control" name="taskTitle" maxlength="100" required placeholder="Task title">' +
            '<input type="text" class="form-control" name="taskDescription" maxlength="240" placeholder="Short description (optional)">' +
            '<select class="form-select" name="assignedTo" required>' + options + "</select>" +
            '<button type="submit" class="btn btn-primary">Assign Task</button></form>';
    }

    document.getElementById("projectRoomContent").innerHTML =
        '<div class="project-room-header"><div><p class="section-label mb-1">TEAM WORKSPACE</p>' +
        "<h3>" + escapeHTML(project.title) + "</h3><p>" + escapeHTML(project.description || "") + "</p></div>" +
        '<button type="button" class="btn btn-outline-secondary btn-sm" id="closeProjectRoom"><i class="bi bi-arrow-left me-1"></i>Back to projects</button></div>' +
        '<div class="project-room-members"><strong>Team members:</strong>' + memberHTML + "</div>" +
        '<div class="project-room-grid"><section class="project-room-panel"><div class="project-room-panel-heading"><h5><i class="bi bi-list-check me-2"></i>Team Tasks</h5><span>' + tasks.length + " task(s)</span></div>" +
        (taskHTML || '<p class="team-task-empty">No tasks yet. The project owner can create the first task.</p>') + taskForm +
        '</section><section class="project-room-panel"><div class="project-room-panel-heading"><h5><i class="bi bi-chat-dots me-2"></i>Discussion</h5><span>' + messages.length + " message(s)</span></div>" +
        '<div class="project-discussion-list">' + (discussionHTML || '<p class="team-task-empty">No messages yet. Start the team discussion.</p>') + "</div>" +
        '<form id="projectDiscussionForm" class="project-discussion-form"><label for="projectDiscussionText" class="form-label">Write a message</label>' +
        '<textarea id="projectDiscussionText" class="form-control" rows="3" maxlength="1000" required placeholder="Share an idea, ask a question, or update your team..."></textarea>' +
        '<button type="submit" class="btn btn-primary mt-2"><i class="bi bi-send me-1"></i>Send message</button></form></section></div>';

    document.getElementById("projectRoom").hidden = false;
}

// Called by the "Open Project" button in team-up.js
function openProjectRoom(projectId) {
    openedProjectId = projectId;
    if (findOpenProject(getData(KEYS.PROJECTS), false) === null) {
        openedProjectId = null;
        return;
    }
    renderProjectRoom();
    document.getElementById("projectRoom").scrollIntoView({ behavior: "smooth", block: "start" });
}

// ---------- 2. DISCUSSION AND TASKS ----------

function addDiscussionMessage() {
    let text = getValue("projectDiscussionText");
    let projects = getData(KEYS.PROJECTS);
    let project = findOpenProject(projects, false);
    if (text === "" || project === null) {
        return;
    }

    if (!Array.isArray(project.discussion)) {
        project.discussion = [];
    }
    project.discussion.push({
        id: makeId(),
        userId: student.id,
        text: text,
        createdAt: new Date().toISOString()
    });
    saveData(KEYS.PROJECTS, projects);
    renderProjectRoom();
}

function addTask(form) {
    let projects = getData(KEYS.PROJECTS);
    let project = findOpenProject(projects, true);
    let title = form.elements.taskTitle.value.trim();
    let assignedTo = form.elements.assignedTo.value;
    if (project === null || title === "" || !getMembers(project).includes(assignedTo)) {
        return;
    }

    if (!Array.isArray(project.tasks)) {
        project.tasks = [];
    }
    project.tasks.push({
        id: makeId(),
        title: title,
        description: form.elements.taskDescription.value.trim(),
        assignedTo: assignedTo,
        status: "To Do",
        createdBy: student.id,
        createdAt: new Date().toISOString()
    });
    saveData(KEYS.PROJECTS, projects);
    renderProjectRoom();
}

// A student can change the status only of a task assigned to him.
function changeTaskStatus(taskId, newStatus) {
    let projects = getData(KEYS.PROJECTS);
    let project = findOpenProject(projects, false);
    if (project === null || !TASK_STATUSES.includes(newStatus) || !Array.isArray(project.tasks)) {
        return;
    }

    let task = findById(project.tasks, taskId);
    if (task === null || task.assignedTo !== student.id) {
        return;
    }
    task.status = newStatus;
    task.updatedAt = new Date().toISOString();
    saveData(KEYS.PROJECTS, projects);
    renderProjectRoom();
}

// ---------- 3. START ----------

if (student !== null) {
    let room = document.getElementById("projectRoom");

    room.addEventListener("click", function (event) {
        if (event.target.closest("#closeProjectRoom") !== null) {
            hideRoom();
        }
    });

    room.addEventListener("submit", function (event) {
        if (event.target.id === "projectDiscussionForm") {
            event.preventDefault();
            addDiscussionMessage();
        } else if (event.target.id === "projectRoomTaskForm") {
            event.preventDefault();
            addTask(event.target);
        }
    });

    room.addEventListener("change", function (event) {
        let select = event.target.closest("[data-room-task-status]");
        if (select !== null) {
            changeTaskStatus(select.dataset.roomTaskStatus, select.value);
        }
    });
}
