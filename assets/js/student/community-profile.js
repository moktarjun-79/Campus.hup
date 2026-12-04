let student = requireRole("student");

// ---------- 1. COMMUNITY ----------

function getCommentsHTML(comments, postId) {
    let html = "";
    for (let i = 0; i < comments.length; i++) {
        if (comments[i].postId === postId) {
            html += '<p class="small mb-1"><strong>' + escapeHTML(getUserName(comments[i].userId, "Student")) + ":</strong> " +
                escapeHTML(comments[i].text) + "</p>";
        }
    }
    return html;
}

function renderPosts() {
    let posts = getData(KEYS.POSTS);
    let comments = getData(KEYS.COMMENTS);
    let likes = getData(KEYS.LIKES);
    let search = getValue("postSearch").toLowerCase();
    let html = "";

    for (let i = 0; i < posts.length; i++) {
        let post = posts[i];
        let id = escapeHTML(post.id);
        if (!matchesSearch(search, [post.content])) {
            continue;
        }

        let likeCount = 0;
        let liked = false;
        for (let j = 0; j < likes.length; j++) {
            if (likes[j].postId === post.id) {
                likeCount++;
                liked = liked || likes[j].userId === student.id;
            }
        }

        let button = "";
        if (post.userId === student.id) {
            button = '<button class="btn btn-sm btn-outline-danger" data-delete-post="' + id + '">Delete</button>';
        }

        html += '<article class="post-item"><h6>' + escapeHTML(getUserName(post.userId, "Unknown student")) + "</h6>" +
            "<small>" + escapeHTML(formatDate(post.createdAt, true, "")) + "</small>" +
            '<p class="post-content mt-3">' + escapeHTML(post.content) + "</p>" +
            '<div class="d-flex gap-2 mb-3"><button class="btn btn-sm btn-outline-primary" data-like-post="' + id + '">' +
            '<i class="bi bi-hand-thumbs-up"></i> ' + (liked ? "Unlike" : "Like") + " (" + likeCount + ")</button>" +
            button + "</div>" + getCommentsHTML(comments, post.id) +
            '<form class="d-flex gap-2 mt-2" data-comment-form="' + id + '">' +
            '<input type="text" class="form-control form-control-sm" maxlength="300" placeholder="Write a comment...">' +
            '<button type="submit" class="btn btn-sm btn-primary">Comment</button></form></article>';
    }

    document.getElementById("postsList").innerHTML = html || '<div class="empty-state">No posts found.</div>';
}

function addPost(event) {
    event.preventDefault();
    let content = getValue("postContent");
    if (content === "") {
        return;
    }

    let posts = getData(KEYS.POSTS);
    posts.unshift({ id: makeId(), userId: student.id, content: content, createdAt: new Date().toISOString() });
    saveData(KEYS.POSTS, posts);
    addLog("Community", "New post published");

    document.getElementById("postForm").reset();
    showMessage("serviceMessage", "Your post has been published.", "success", true);
    renderPosts();
}

function toggleLike(postId) {
    let likes = getData(KEYS.LIKES);
    let remaining = [];

    for (let i = 0; i < likes.length; i++) {
        if (!(likes[i].postId === postId && likes[i].userId === student.id)) {
            remaining.push(likes[i]);
        }
    }
    if (remaining.length === likes.length) {
        remaining.push({ id: makeId(), postId: postId, userId: student.id, createdAt: new Date().toISOString() });
    }
    saveData(KEYS.LIKES, remaining);
    renderPosts();
}

function addComment(postId, text) {
    if (text === "") {
        return;
    }
    let comments = getData(KEYS.COMMENTS);
    comments.push({ id: makeId(), postId: postId, userId: student.id, text: text, createdAt: new Date().toISOString() });
    saveData(KEYS.COMMENTS, comments);
    renderPosts();
}

// The list without the items (comments or likes) of this post.
function withoutPost(list, postId) {
    let remaining = [];
    for (let i = 0; i < list.length; i++) {
        if (list[i].postId !== postId) {
            remaining.push(list[i]);
        }
    }
    return remaining;
}

// A student deletes only his own post. Its comments and likes are deleted too.
function deletePost(postId) {
    let post = findById(getData(KEYS.POSTS), postId);
    if (post === null || post.userId !== student.id || !confirm("Delete this post?")) {
        return;
    }

    saveData(KEYS.POSTS, removeById(getData(KEYS.POSTS), postId));
    saveData(KEYS.COMMENTS, withoutPost(getData(KEYS.COMMENTS), postId));
    saveData(KEYS.LIKES, withoutPost(getData(KEYS.LIKES), postId));
    showMessage("serviceMessage", "Post deleted.", "success", true);
    renderPosts();
}

function startCommunity() {
    document.getElementById("postForm").addEventListener("submit", addPost);
    document.getElementById("postSearch").addEventListener("input", renderPosts);

    document.getElementById("postsList").addEventListener("click", function (event) {
        let like = event.target.closest("[data-like-post]");
        let remove = event.target.closest("[data-delete-post]");
        if (like !== null) {
            toggleLike(like.dataset.likePost);
        } else if (remove !== null) {
            deletePost(remove.dataset.deletePost);
        }
    });

    document.getElementById("postsList").addEventListener("submit", function (event) {
        let form = event.target.closest("[data-comment-form]");
        if (form !== null) {
            event.preventDefault();
            addComment(form.dataset.commentForm, form.elements[0].value.trim());
        }
    });

    renderPosts();
}

// ---------- 2. MY PROFILE ----------

function countMine(key) {
    let list = getData(key);
    let count = 0;
    for (let i = 0; i < list.length; i++) {
        if (list[i].userId === student.id) {
            count++;
        }
    }
    return count;
}

function showProfile() {
    let user = findById(getData(KEYS.USERS), student.id);
    if (user === null) {
        return;
    }
    setValues({
        profileFirstName: user.firstName || "",
        profileLastName: user.lastName || "",
        profileEmail: user.email || "",
        profileDepartment: user.department || ""
    });
    let counts = { Resources: countMine(KEYS.RESOURCES), Posts: countMine(KEYS.POSTS), Projects: countMine(KEYS.PROJECTS), "Event Registrations": countMine(KEYS.REGISTRATIONS) };
    let html = "";
    for (let name in counts) {
        html += '<div class="col-6 col-md-3"><div class="empty-state"><h4>' + counts[name] + "</h4>" + name + "</div></div>";
    }
    document.getElementById("myActivity").innerHTML = '<div class="row g-3 text-center">' + html + "</div>";
}

function saveProfile(event) {
    event.preventDefault();

    let users = getData(KEYS.USERS);
    let user = findById(users, student.id);
    if (user === null) {
        return;
    }
    if (getValue("profileFirstName") === "" || getValue("profileLastName") === "") {
        showMessage("serviceMessage", "First name and last name are required.", "danger", true);
        return;
    }

    user.firstName = getValue("profileFirstName");
    user.lastName = getValue("profileLastName");
    user.email = getValue("profileEmail");
    user.department = getValue("profileDepartment");
    user.updatedAt = new Date().toISOString();
    saveData(KEYS.USERS, users);
    // The open session keeps the new name.
    student.firstName = user.firstName;
    student.lastName = user.lastName;
    setSession(student);

    setText("studentName", getFullName(student));
    showMessage("serviceMessage", "Your profile has been updated.", "success", true);
    showProfile();
}

// ---------- 3. START THE PAGE ----------

if (student !== null) {
    setText("studentName", getFullName(student));
    setupLogout("logoutBtn", "Logout", "Student logged out: " + student.matricule);

    if (document.getElementById("postForm") !== null) {
        startCommunity();
    } else {
        document.getElementById("profileForm").addEventListener("submit", saveProfile);
        showProfile();
    }
}
