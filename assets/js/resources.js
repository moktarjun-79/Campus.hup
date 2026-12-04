let isAdminPage = document.getElementById("adminResourceForm") !== null;
let user = requireRole(isAdminPage ? "admin" : "student");

// The texts written in the HTML are remembered to restore them after editing.
let publishLabel = document.getElementById("resourceSubmit").innerHTML;
let formTitleBox = document.getElementById("formTitle");
let addTitle = formTitleBox === null ? "" : formTitleBox.innerHTML;

// A student changes only his own resources. The admin changes all of them.
function canChange(item) {
    return isAdminPage || item.userId === user.id;
}

function getFormId() {
    return isAdminPage ? "adminResourceForm" : "resourceForm";
}

// ---------- 1. DISPLAY ----------

function renderStudentCards(items) {
    let html = "";

    for (let i = 0; i < items.length; i++) {
        let item = items[i];
        let buttons = "";

        if (canChange(item)) {
            buttons = '<button class="btn btn-sm btn-outline-primary" data-edit-resource="' + escapeHTML(item.id) + '">Edit</button>' +
                '<button class="btn btn-sm btn-outline-danger" data-delete-resource="' + escapeHTML(item.id) + '">Delete</button>';
        }

        html += '<div class="col-md-6 col-xl-4 mb-3"><div class="resource-item">' +
            '<div class="resource-item-icon"><i class="bi bi-file-earmark-text"></i></div>' +
            '<span class="resource-category">' + escapeHTML(item.category || "Resource") + "</span>" +
            "<h5>" + escapeHTML(item.title || "Untitled Resource") + "</h5>" +
            "<p>" + escapeHTML(item.subject || "") + "</p>" +
            '<p class="resource-description">' + escapeHTML(item.description || "No description provided.") + "</p>" +
            '<div class="resource-meta">Academic Year: ' + escapeHTML(item.year || "Not specified") + "</div>" +
            '<div class="resource-meta">By: ' + escapeHTML(getUserName(item.userId, "Student")) + "</div>" +
            '<div class="resource-actions">' +
            '<a href="' + escapeHTML(item.url) + '" target="_blank" rel="noopener noreferrer" class="btn btn-sm btn-primary">' +
            '<i class="bi bi-box-arrow-up-right me-1"></i>Open Resource</a>' + buttons +
            "</div></div></div>";
    }

    if (html === "") {
        html = '<div class="col-12"><div class="empty-state">No resources found.</div></div>';
    }
    document.getElementById("resourcesList").innerHTML = html;
    setText("resourceTotal", items.length + " Resources");
}

function renderAdminRows(items) {
    let html = "";

    for (let i = 0; i < items.length; i++) {
        let item = items[i];
        let author = getUserName(item.userId, item.userId === user.id ? "Administrator" : "Student");

        html += "<tr><td>" +
            '<div class="resource-title">' + escapeHTML(item.title || "Untitled Resource") + "</div>" +
            '<small class="text-muted">' + escapeHTML(item.description || "No description") + "</small></td>" +
            "<td>" + escapeHTML(item.subject || "Not specified") + "</td>" +
            '<td><span class="resource-category-badge">' + escapeHTML(item.category || "Other") + "</span></td>" +
            "<td>" + escapeHTML(item.year || "Not specified") + "</td>" +
            "<td>" + escapeHTML(author) + "</td>" +
            '<td><div class="resource-action-buttons">' +
            '<a href="' + escapeHTML(item.url || "#") + '" target="_blank" rel="noopener noreferrer" class="btn btn-sm btn-outline-success">' +
            '<i class="bi bi-eye"></i></a>' +
            '<button type="button" class="btn btn-sm btn-outline-primary" data-edit-resource="' + escapeHTML(item.id) + '">' +
            '<i class="bi bi-pencil"></i></button>' +
            '<button type="button" class="btn btn-sm btn-outline-danger" data-delete-resource="' + escapeHTML(item.id) + '">' +
            '<i class="bi bi-trash"></i></button></div></td></tr>';
    }

    if (html === "") {
        html = '<tr><td colspan="6" class="resources-empty">No resources found.</td></tr>';
    }
    document.getElementById("resourcesTableBody").innerHTML = html;

    // Statistics of ALL resources: how many, how many different subjects and categories.
    let all = getData(KEYS.RESOURCES);
    let subjects = [];
    let categories = [];
    for (let i = 0; i < all.length; i++) {
        if (all[i].subject && !subjects.includes(all[i].subject)) {
            subjects.push(all[i].subject);
        }
        if (all[i].category && !categories.includes(all[i].category)) {
            categories.push(all[i].category);
        }
    }
    setText("totalResources", all.length);
    setText("subjectsCount", subjects.length);
    setText("categoriesCount", categories.length);
}

function renderResources() {
    let resources = getData(KEYS.RESOURCES);
    let searchText = getValue("resourceSearch").toLowerCase();
    let category = document.getElementById("resourceFilter").value;
    let filtered = [];

    for (let i = 0; i < resources.length; i++) {
        let item = resources[i];
        if (matchesSearch(searchText, [item.title, item.subject, item.description]) && (category === "" || item.category === category)) {
            filtered.push(item);
        }
    }

    if (isAdminPage) {
        renderAdminRows(filtered);
    } else {
        renderStudentCards(filtered);
    }
}
