// ---------- 1. STORAGE KEYS (unchanged: saved data keeps working) ----------

const KEYS = {
    USERS: "campushub_users",
    APPROVED_STUDENTS: "campushub_approved_students",
    RESOURCES: "campushub_resources",
    EVENTS: "campushub_events",
    REGISTRATIONS: "campushub_registrations",
    LOST_FOUND: "campushub_lost_found",
    PROJECTS: "campushub_projects",
    PROJECT_REQUESTS: "campushub_project_requests",
    POSTS: "campushub_posts",
    COMMENTS: "campushub_comments",
    LIKES: "campushub_likes",
    REPORTS: "campushub_reports",
    NOTIFICATIONS: "campushub_notifications",
    ACTIVITY_LOGS: "campushub_activity_logs",
    SESSION: "campushub_current_session"
};

// ---------- 2. READ AND SAVE DATA ----------


function getData(key) {
    try {
        let result = JSON.parse(localStorage.getItem(key));
        return Array.isArray(result) ? result : [];
    } catch (error) {
        console.log("Storage error:", error);
        return [];
    }
}

function saveData(key, data) {
    try {
        if (!Array.isArray(data)) {
            console.log("Save error: data must be an array.");
            return false;
        }
        localStorage.setItem(key, JSON.stringify(data));
        return true;
    } catch (error) {
        console.log("Save error:", error);
        return false;
    }
}

function makeId() {
    return Date.now().toString() + Math.floor(Math.random() * 100000).toString();
}

function today() {
    let date = new Date();
    let month = String(date.getMonth() + 1).padStart(2, "0");
    let day = String(date.getDate()).padStart(2, "0");
    return date.getFullYear() + "-" + month + "-" + day;
}

// Find or remove one item of a list by its id.
function findById(list, id) {
    for (let i = 0; i < list.length; i++) {
        if (list[i].id === id) {
            return list[i];
        }
    }
    return null;
}

function removeById(list, id) {
    let result = [];
    for (let i = 0; i < list.length; i++) {
        if (list[i].id !== id) {
            result.push(list[i]);
        }
    }
    return result;
}

// Finds an account or a student record by Matricule (role is optional).
function findByMatricule(list, matricule, role) {
    for (let i = 0; i < list.length; i++) {
        let sameMatricule = String(list[i].matricule || "").trim() === matricule;
        if (sameMatricule && (role === undefined || list[i].role === role)) {
            return list[i];
        }
    }
    return null;
}

// ---------- 3. SESSION, LOGOUT AND ACTIVITY LOG ----------

function currentUser() {
    try {
        let user = JSON.parse(localStorage.getItem(KEYS.SESSION));
        if (user !== null && typeof user === "object") {
            return user;
        }
    } catch (error) {
        console.log("Session error:", error);
    }
    return null;
}

function setSession(user) {
    try {
        localStorage.setItem(KEYS.SESSION, JSON.stringify(user));
        return true;
    } catch (error) {
        console.log("Session error:", error);
        return false;
    }
}

function logoutUser() {
    localStorage.removeItem(KEYS.SESSION);
    // Every page that calls this one is inside student/ or admin/.
    window.location.href = "../login.html";
}

function addLog(action, details) {
    let logs = getData(KEYS.ACTIVITY_LOGS);
    let user = currentUser();

    logs.unshift({
        id: makeId(),
        action: action,
        details: details,
        userId: user === null ? null : user.id,
        matricule: user === null ? null : user.matricule,
        date: new Date().toISOString()
    });


    saveData(KEYS.ACTIVITY_LOGS, logs.slice(0, 100));
}


function requireRole(role) {
    let user = currentUser();
    if (user === null || user.role !== role) {
        window.location.href = "../login.html";
        return null;
    }
    return user;
}

// Logout button with a confirmation. If logAction is "", nothing is written in the log.
function setupLogout(buttonId, logAction, logDetails) {
    document.getElementById(buttonId).addEventListener("click", function () {
        if (confirm("Are you sure you want to logout?")) {
            if (logAction !== "") {
                addLog(logAction, logDetails);
            }
            logoutUser();
        }
    });
}

// ---------- 4. FIRST START ----------


const DEMO_STUDENTS = [
    { matricule: "2026001", code: "ABC123", firstName: "Oussama", lastName: "tnk", email: "wess.tnk@gmail.com" },
    { matricule: "2026002", code: "SAM123", firstName: "Yacine", lastName: "gsm", email: "yg@gmail.com" },
    { matricule: "2026003", code: "ham123", firstName: "hamza", lastName: "8asas", email: "hamza.8assass@gmail.com" },
    { matricule: "2026004", code: "Ray123", firstName: "rayen", lastName: "lafi", email: "rayen.lafi@gmail.com" },
    { matricule: "2026005", code: "ycn123", firstName: "mohamed", lastName: "yacine", email: "mohmdyacine@gmail.com" },
    { matricule: "2026006", code: "ily123", firstName: "ilyes", lastName: "8arsallhi", email: "ilyes@gmail.com" },
    { matricule: "2026007", code: "cr123", firstName: "Moktar", lastName: "mogtaa", email: "cr7@gmail.com" }
];

function initializeStorage() {
    for (let key in KEYS) {
        if (key !== "SESSION" && localStorage.getItem(KEYS[key]) === null) {
            saveData(KEYS[key], []);
        }
    }

    let users = getData(KEYS.USERS);
    let approved = getData(KEYS.APPROVED_STUDENTS);

    for (let i = 0; i < DEMO_STUDENTS.length; i++) {
        let demo = DEMO_STUDENTS[i];
        let account = findByMatricule(users, demo.matricule, "student");
        let oldRecord = findByMatricule(approved, demo.matricule);

        let record = {
            id: oldRecord && oldRecord.id ? oldRecord.id : makeId(),
            matricule: demo.matricule,
            code: account ? "" : demo.code,
            firstName: account ? (account.firstName || demo.firstName) : demo.firstName,
            lastName: account ? (account.lastName || demo.lastName) : demo.lastName,
            email: account ? (account.email || demo.email) : demo.email,
            used: account !== null,
            active: account ? account.active !== false : (oldRecord ? oldRecord.active !== false : true),
            createdAt: oldRecord && oldRecord.createdAt ? oldRecord.createdAt : new Date().toISOString()
        };
        let cleaned = [];
        let placed = false;
        for (let j = 0; j < approved.length; j++) {
            if (String(approved[j].matricule || "").trim() !== demo.matricule) {
                cleaned.push(approved[j]);
            } else if (!placed) {
                cleaned.push(record);
                placed = true;
            }
        }
        if (!placed) {
            cleaned.push(record);
        }
        approved = cleaned;
    }

    saveData(KEYS.APPROVED_STUDENTS, approved);
}

initializeStorage();
