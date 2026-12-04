// ---------- 3. REGISTER STEP 1: VERIFY THE STUDENT ----------

let verifiedStudent = null;
let verifyForm = document.getElementById("verifyForm");

if (verifyForm !== null) {
    verifyForm.addEventListener("submit", function (event) {
        event.preventDefault();

        let matricule = getValue("regMatricule");
        let code = getValue("verificationCode").toUpperCase();
        let student = findByMatricule(getData(KEYS.APPROVED_STUDENTS), matricule);

        if (matricule === "" || code === "") {
            showMessage("verificationMessage", "Please enter your Matricule and Verification Code.", "danger");
        } else if (student === null) {
            showMessage("verificationMessage", "Matricule not found.", "danger");
        } else if (String(student.code || "").trim().toUpperCase() !== code) {
            showMessage("verificationMessage", "Incorrect Verification Code.", "danger");
        } else if (student.used === true) {
            showMessage("verificationMessage", "This Verification Code has already been used.", "danger");
        } else if (student.active === false) {
            showMessage("verificationMessage", "This student account is not active.", "danger");
        } else if (findByMatricule(getData(KEYS.USERS), matricule) !== null) {
            showMessage("verificationMessage", "An account already exists for this Matricule.", "danger");
        } else {
            verifiedStudent = student;
            document.getElementById("passwordSection").classList.remove("d-none");
            setText("verifiedStudentName", "Verified: " + (student.firstName || "") + " " + (student.lastName || ""));
            showMessage("verificationMessage", "Verification successful. You can now create your password.", "success");
        }
    });
}

// ---------- 4. REGISTER STEP 2: CREATE THE ACCOUNT ----------

let createAccountForm = document.getElementById("createAccountForm");

if (createAccountForm !== null) {
    createAccountForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        if (verifiedStudent === null) {
            showMessage("accountMessage", "Please verify your student information first.", "danger");
            return;
        }

        let password = document.getElementById("newPassword").value;
        let confirmPassword = document.getElementById("confirmPassword").value;

        if (password.length < 8) {
            showMessage("accountMessage", "Password must contain at least 8 characters.", "danger");
            return;
        }

        if (password !== confirmPassword) {
            showMessage("accountMessage", "Passwords do not match.", "danger");
            return;
        }

        let users = getData(KEYS.USERS);
        let students = getData(KEYS.APPROVED_STUDENTS);

        if (findByMatricule(users, verifiedStudent.matricule) !== null) {
            showMessage("accountMessage", "An account already exists.", "danger");
            return;
        }

        // Check once more that the code is still valid and not used yet.
        let record = findByMatricule(students, verifiedStudent.matricule);

        if (record === null || record.used === true ||
            String(record.code || "").trim().toUpperCase() !== getValue("verificationCode").toUpperCase()) {
            showMessage("accountMessage", "Student verification is no longer valid. Please verify again.", "danger");
            return;
        }

        let salt = makeSalt();
        let newUser = {
            id: makeId(),
            matricule: verifiedStudent.matricule,
            firstName: verifiedStudent.firstName || "",
            lastName: verifiedStudent.lastName || "",
            email: verifiedStudent.email || "",
            role: "student",
            passwordHash: await hashPassword(password, salt),
            salt: salt,
            active: true,
            createdAt: new Date().toISOString()
        };

        // Both lists are prepared first, then saved.
        users.push(newUser);
        record.used = true;
        record.code = "";

        if (saveData(KEYS.USERS, users) === false) {
            showMessage("accountMessage", "Could not save your account. Please try again.", "danger");
            return;
        }

        if (saveData(KEYS.APPROVED_STUDENTS, students) === false) {
            // Cancel the new account if the code could not be marked as used.
            users.pop();
            saveData(KEYS.USERS, users);
            showMessage("accountMessage", "Could not complete registration. Please try again.", "danger");
            return;
        }

        addLog("Student Registration", "New student account created: " + newUser.matricule);
        showMessage("accountMessage", "Account created successfully. You can now log in.", "success");

        createAccountForm.reset();
        document.getElementById("passwordSection").classList.add("d-none");
        verifyForm.reset();
        verifiedStudent = null;
    });
}
