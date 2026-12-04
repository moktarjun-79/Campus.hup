// ---------- 1. PASSWORD HASHING ----------
function toHex(bytes) {
    let text = "";
    for (let i = 0; i < bytes.length; i++) {
        text += bytes[i].toString(16).padStart(2, "0");
    }
    return text;
}

async function hashPassword(password, salt) {
    let data = new TextEncoder().encode(salt + password);
    let hash = await crypto.subtle.digest("SHA-256", data);
    return toHex(new Uint8Array(hash));
}

function makeSalt() {
    let randomValues = new Uint8Array(16);
    crypto.getRandomValues(randomValues);
    return toHex(randomValues);
}

// ---------- 2. DEMO ADMIN ACCOUNT ----------

// These identifiers are public in the local code. Never use this on a real website.
async function ensureDemoAdmin() {
    let users = getData(KEYS.USERS);
    let admin = null;
    let isNew = false;

    let cleaned = [];
    for (let i = 0; i < users.length; i++) {
        let isDemoAdmin = String(users[i].matricule || "").trim().toUpperCase() === "ADMIN01";
        if (!isDemoAdmin) {
            cleaned.push(users[i]);
        } else if (admin === null) {
            admin = users[i];
            cleaned.push(users[i]);
        }
    }
    users = cleaned;

    if (admin === null) {
        admin = {
            id: makeId(),
            firstName: "CampusHub",
            lastName: "Administrator",
            email: "admin@campushub.local",
            createdAt: new Date().toISOString()
        };
        users.push(admin);
        isNew = true;
    }

    // A new or an existing demo admin always gets a fresh salt and hash (repairs old data).
    admin.matricule = "ADMIN01";
    admin.role = "admin";
    admin.salt = makeSalt();
    admin.passwordHash = await hashPassword("admin1", admin.salt);
    admin.active = true;

    if (saveData(KEYS.USERS, users) === true && isNew) {
        addLog("Admin Initialization", "Demo administrator account initialized.");
    }
}

// ---------- 5. LOGIN (STUDENT AND ADMIN) ----------

let loginForm = document.getElementById("loginForm");

if (loginForm !== null) {
    loginForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        let accountType = getValue("accountType");
        let matricule = getValue("matricule");
        let password = document.getElementById("password").value;

        if (accountType === "") {
            showMessage("loginMessage", "Please select your account type.", "danger");
            return;
        }

        if (matricule === "" || password === "") {
            showMessage("loginMessage", "Please enter your Matricule and Password.", "danger");
            return;
        }

        if (!window.crypto || !crypto.subtle) {
            showMessage("loginMessage", "Password security is unavailable. Open the project through localhost.", "danger");
            return;
        }

        await ensureDemoAdmin();

        let user = findByMatricule(getData(KEYS.USERS), matricule);

        if (user === null) {
            showMessage("loginMessage", "Incorrect Matricule or Password.", "danger");
            return;
        }

        if (user.role !== accountType) {
            showMessage("loginMessage", "The selected account type does not match your account.", "danger");
            return;
        }

        if (user.active === false) {
            showMessage("loginMessage", "This account is currently inactive.", "danger");
            return;
        }

        if (await hashPassword(password, user.salt) !== user.passwordHash) {
            showMessage("loginMessage", "Incorrect Matricule or Password.", "danger");
            return;
        }

        let sessionUser = {
            id: user.id,
            matricule: user.matricule,
            firstName: user.firstName,
            lastName: user.lastName,
            role: user.role
        };

        if (setSession(sessionUser) === false) {
            showMessage("loginMessage", "Could not create your session. Please try again.", "danger");
            return;
        }

        addLog("Login", "User logged in: " + user.matricule);

        if (user.role === "admin") {
            window.location.href = "admin/dashboard.html";
        } else if (user.role === "student") {
            window.location.href = "student/dashboard.html";
        }
    });
}

// ---------- 6. CONTACT FORM (contact.html calls verif() from onsubmit) ----------

function verif() {
    let name = document.getElementById("contactName").value;
    let email = document.getElementById("contactEmail").value;
    let subject = document.getElementById("contactSubject").value;
    let message = document.getElementById("contactMessage").value;

    if (name == "" || email == "" || subject == "" || message == "") {
        alert("Please fill in all fields.");
        return false;
    }

    let messages = JSON.parse(localStorage.getItem("campushub_messages")) || [];
    messages.unshift({ date: new Date().toLocaleString(), name: name, email: email, subject: subject, message: message });
    localStorage.setItem("campushub_messages", JSON.stringify(messages));

    document.getElementById("contactResult").innerHTML =
        "<div class='alert alert-success'>Your message has been sent successfully! (Demo)</div>";

    return false;
}
