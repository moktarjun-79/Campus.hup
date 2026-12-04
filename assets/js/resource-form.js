// ---------- 2. FORM ----------

function resetResourceForm() {
    document.getElementById(getFormId()).reset();
    document.getElementById("resourceEditId").value = "";
    document.getElementById("resourceSubmit").innerHTML = publishLabel;
    if (formTitleBox !== null) {
        formTitleBox.innerHTML = addTitle;
    }
}

function saveResource(event) {
    event.preventDefault();

    let resources = getData(KEYS.RESOURCES);
    let editId = document.getElementById("resourceEditId").value;
    let title = getValue("resourceTitle");
    let subject = getValue("resourceSubject");
    let category = document.getElementById("resourceCategory").value;
    let url = getValue("resourceUrl");
    let logPrefix = isAdminPage ? "Admin " : "";

    if (title === "" || subject === "" || category === "" || url === "") {
        showMessage("resourceMessage", "Please complete all required fields.", "danger", true);
        return;
    }

    if (!url.startsWith("https://") && !url.startsWith("http://")) {
        showMessage("resourceMessage", "Please enter a valid HTTP or HTTPS link.", "danger", true);
        return;
    }

    if (editId !== "") {
        // UPDATE
        let item = findById(resources, editId);
        if (item === null || !canChange(item)) {
            showMessage("resourceMessage", "Resource not found or you cannot edit it.", "danger", true);
            return;
        }
        item.title = title;
        item.subject = subject;
        item.category = category;
        item.year = getValue("resourceYear");
        item.url = url;
        item.description = getValue("resourceDescription");
        item.updatedAt = new Date().toISOString();

        if (!saveData(KEYS.RESOURCES, resources)) {
            showMessage("resourceMessage", "Could not save the changes.", "danger", true);
            return;
        }
        addLog(logPrefix + "Resource Updated", title);
        showMessage("resourceMessage", "Resource updated successfully.", "success", true);
    } else {
        // ADD
        resources.unshift({
            id: makeId(),
            title: title,
            subject: subject,
            category: category,
            year: getValue("resourceYear"),
            url: url,
            description: getValue("resourceDescription"),
            userId: user.id,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        });

        if (!saveData(KEYS.RESOURCES, resources)) {
            showMessage("resourceMessage", "Could not publish the resource.", "danger", true);
            return;
        }
        addLog(logPrefix + "Resource Published", title);
        showMessage("resourceMessage", "Resource published successfully.", "success", true);
    }

    resetResourceForm();
    renderResources();
}

function editResource(id) {
    let item = findById(getData(KEYS.RESOURCES), id);
    if (item === null || !canChange(item)) {
        return;
    }

    setValues({
        resourceEditId: item.id,
        resourceTitle: item.title || "",
        resourceSubject: item.subject || "",
        resourceCategory: item.category || "",
        resourceYear: item.year || "",
        resourceUrl: item.url || "",
        resourceDescription: item.description || ""
    });
    document.getElementById("resourceSubmit").innerHTML = '<i class="bi bi-check-circle me-2"></i> Save Changes';
    if (formTitleBox !== null) {
        formTitleBox.innerHTML = '<i class="bi bi-pencil-square me-2"></i>Edit Resource';
    }
    document.getElementById(getFormId()).scrollIntoView({ behavior: "smooth" });
}

function deleteResource(id) {
    if (!confirm("Are you sure you want to delete this resource?")) {
        return;
    }

    let resources = getData(KEYS.RESOURCES);
    let item = findById(resources, id);
    if (item === null || !canChange(item)) {
        return;
    }

    if (!saveData(KEYS.RESOURCES, removeById(resources, id))) {
        showMessage("resourceMessage", "Could not delete the resource.", "danger", true);
        return;
    }

    // The student log keeps the id, the admin log keeps the title (as before).
    addLog(isAdminPage ? "Admin Resource Deleted" : "Resource Deleted", isAdminPage ? item.title : id);
    renderResources();
    showMessage("resourceMessage", "Resource deleted successfully.", "success", true);
}

// ---------- 3. START THE PAGE ----------

if (user !== null) {
    setText(isAdminPage ? "adminName" : "studentName", getFullName(user));

    // The admin Logout button calls logoutUser() directly from the HTML.
    if (!isAdminPage) {
        setupLogout("logoutBtn", "Logout", "Student logged out: " + user.matricule);
    }

    document.getElementById(getFormId()).addEventListener("submit", saveResource);
    document.getElementById("resourceSearch").addEventListener("input", renderResources);
    document.getElementById("resourceFilter").addEventListener("change", renderResources);

    document.getElementById(isAdminPage ? "resourcesTableBody" : "resourcesList").addEventListener("click", function (event) {
        let editButton = event.target.closest("[data-edit-resource]");
        let deleteButton = event.target.closest("[data-delete-resource]");

        if (editButton !== null) {
            editResource(editButton.dataset.editResource);
        }
        if (deleteButton !== null) {
            deleteResource(deleteButton.dataset.deleteResource);
        }
    });

    document.getElementById("resourceReset").addEventListener("click", resetResourceForm);

    renderResources();
}
