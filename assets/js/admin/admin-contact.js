// Admin page: shows the messages sent from contact.html
let admin = requireRole("admin");

function showMessages() {
    let messages = JSON.parse(localStorage.getItem("campushub_messages")) || [];
    let table = document.getElementById("messagesTable");
    table.innerHTML = "";

    if (messages.length === 0) {
        table.innerHTML = '<tr><td colspan="6" class="text-center py-4">No messages yet.</td></tr>';
    }

    for (let i = 0; i < messages.length; i++) {
        let row = document.createElement("tr");
        let values = [messages[i].date, messages[i].name, messages[i].email, messages[i].subject, messages[i].message];

        // textContent is safe: the text of the visitor can never run as HTML
        for (let j = 0; j < values.length; j++) {
            let cell = document.createElement("td");
            cell.textContent = values[j];
            row.appendChild(cell);
        }

        let button = document.createElement("button");
        button.className = "btn btn-sm btn-outline-danger";
        button.textContent = "Delete";
        button.onclick = function () {
            deleteMessage(i);
        };
        let lastCell = document.createElement("td");
        lastCell.appendChild(button);
        row.appendChild(lastCell);

        table.appendChild(row);
    }
    document.getElementById("totalMessages").textContent = messages.length;
}

function deleteMessage(index) {
    if (!confirm("Delete this message?")) {
        return;
    }
    let messages = JSON.parse(localStorage.getItem("campushub_messages")) || [];
    messages.splice(index, 1);
    localStorage.setItem("campushub_messages", JSON.stringify(messages));
    showMessages();
}

if (admin !== null) {
    document.getElementById("adminName").textContent = admin.firstName + " " + admin.lastName;
    showMessages();
}
