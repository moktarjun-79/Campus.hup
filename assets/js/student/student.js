let student = requireRole("student");

if (student !== null) {
    if (document.getElementById("dashboardUserName") !== null) {
        showStudentDashboard();
    } else {
        showServicesHome();
    }
}

// ---------- 1. STUDENT DASHBOARD ----------

// The newest items first (createdAt is saved as text).
function newestFirst(list) {
    let sorted = list.slice();
    sorted.sort(function (a, b) {
        return String(b.createdAt || "").localeCompare(String(a.createdAt || ""));
    });
    return sorted;
}

function showStudentDashboard() {
    let fullName = getFullName(student);
    setText("dashboardUserName", fullName);
    setText("welcomeTitle", "Welcome, " + fullName + "!");

    let resources = getData(KEYS.RESOURCES);
    let events = getData(KEYS.EVENTS);
    let registrations = getData(KEYS.REGISTRATIONS);
    let posts = getData(KEYS.POSTS);
    let logs = getData(KEYS.ACTIVITY_LOGS);

    // Statistics
    let myRegistrations = 0;
    for (let i = 0; i < registrations.length; i++) {
        if (registrations[i].matricule === student.matricule || registrations[i].userId === student.id) {
            myRegistrations++;
        }
    }

    let upcomingEvents = [];
    for (let i = 0; i < events.length; i++) {
        if (events[i].date >= today()) {
            upcomingEvents.push(events[i]);
        }
    }
    upcomingEvents.sort(function (a, b) {
        return a.date.localeCompare(b.date);
    });

    setText("resourcesCount", resources.length);
    setText("eventsCount", upcomingEvents.length);
    setText("registrationsCount", myRegistrations);
    setText("postsCount", posts.length);

    // Recent activity: my 5 latest actions
    let html = "";
    let shown = 0;
    for (let i = 0; i < logs.length && shown < 5; i++) {
        if (logs[i].matricule === student.matricule) {
            html += listItem(logs[i].action, [logs[i].details, new Date(logs[i].date).toLocaleString()]);
            shown++;
        }
    }
    fillList("recentActivity", html, "No activity yet.");

    // Upcoming events (5 first)
    html = "";
    for (let i = 0; i < upcomingEvents.length && i < 5; i++) {
        let event = upcomingEvents[i];
        html += listItem(event.title || "Untitled event", [event.date || "", event.description || ""]);
    }
    fillList("upcomingEvents", html, "No upcoming events.");

    // Latest resources (5 newest)
    let newestResources = newestFirst(resources);
    html = "";
    for (let i = 0; i < newestResources.length && i < 5; i++) {
        let resource = newestResources[i];
        html += listItem(resource.title || "Untitled resource", [resource.subject || resource.category || "Academic resource"]);
    }
    fillList("latestResources", html, "No resources available.");

    // Community updates (5 newest posts)
    let newestPosts = newestFirst(posts);
    html = "";
    for (let i = 0; i < newestPosts.length && i < 5; i++) {
        let post = newestPosts[i];
        html += listItem(post.title || post.authorName || "Community post", [post.content || post.description || ""]);
    }
    fillList("communityUpdates", html, "No community posts yet.");
}

// ---------- 2. STUDENT SERVICES HOME ----------

function showServicesHome() {
    setText("studentName", getFullName(student));
    setupLogout("logoutBtn", "Logout", "Student logged out: " + student.matricule);
}
