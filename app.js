function showSection(sectionId) {
    document.querySelectorAll(".section").forEach(section => {
        section.classList.remove("active");
    });

    document.getElementById(sectionId).classList.add("active");
}

async function submitComplaint() {
    const category = document.getElementById("category").value;
    const description = document.getElementById("description").value;
    const citizenEmail = localStorage.getItem("userEmail");

    if (!citizenEmail) {
        alert("Please login first");
        return;
    }

    if (!description.trim()) {
        alert("Please enter complaint description");
        return;
    }

    try {
        const response = await fetch(API_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                category: category,
                description: description,
                citizenEmail: citizenEmail
            })
        });

        const data = await response.json();

        if (!response.ok) {
            alert("Failed: " + data.message);
            return;
        }

        alert("Complaint submitted successfully");

        document.getElementById("description").value = "";

        loadComplaints();

    } catch (error) {
        console.error(error);
        alert("Submit failed. Check CORS or API.");
    }
}

async function loadComplaints() {
    try {
        const response = await fetch(API_URL);
        const data = await response.json();

        const complaints = data.complaints || [];

        updateAnalytics(complaints);
        displayComplaints(complaints);

    } catch (error) {
        console.error(error);
    }
}

function updateAnalytics(complaints) {
    if (!document.getElementById("totalComplaints")) return;

    let submitted = 0;
    let inProgress = 0;
    let resolved = 0;
    let closed = 0;

    complaints.forEach(c => {
        if (c.Status === "Submitted") submitted++;
        if (c.Status === "In Progress") inProgress++;
        if (c.Status === "Resolved") resolved++;
        if (c.Status === "Closed") closed++;
    });

    document.getElementById("totalComplaints").innerText = complaints.length;
    document.getElementById("submittedCount").innerText = submitted;
    document.getElementById("inProgressCount").innerText = inProgress;
    document.getElementById("resolvedCount").innerText = resolved;
    document.getElementById("closedCount").innerText = closed;
}

function displayComplaints(complaints) {
    const table = document.getElementById("complaintsTable");

    if (!table) return;

    table.innerHTML = "";
    const role =
localStorage.getItem("userRole");

const userEmail =
localStorage.getItem("userEmail");

if (role === "Citizen") {
    complaints = complaints.filter(
        c => c.CitizenEmail === userEmail
    );
}
    complaints.forEach(c => {
        table.innerHTML += `
            <tr>
                <td>${c.ComplaintID}</td>
                <td>${c.Category}</td>
                <td>${c.Description}</td>
                <td>${c.Status}</td>
                <td>${c.CitizenEmail}</td>
                <td>
                    <select id="status-${c.ComplaintID}">
                        <option ${c.Status === "Submitted" ? "selected" : ""}>Submitted</option>
                        <option ${c.Status === "Assigned" ? "selected" : ""}>Assigned</option>
                        <option ${c.Status === "In Progress" ? "selected" : ""}>In Progress</option>
                        <option ${c.Status === "Resolved" ? "selected" : ""}>Resolved</option>
                        <option ${c.Status === "Closed" ? "selected" : ""}>Closed</option>
                    </select>

                    <button onclick="updateStatus('${c.ComplaintID}')">
                        Update
                    </button>
                </td>
            </tr>
        `;
    });
}

async function updateStatus(complaintId) {
    const status = document.getElementById(`status-${complaintId}`).value;

    try {
        const response = await fetch(API_URL, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                complaintId: complaintId,
                status: status,
                assignedOfficer: "Officer001"
            })
        });

        const data = await response.json();

        alert(data.message);

        loadComplaints();

    } catch (error) {
        console.error(error);
        alert("Status update failed");
    }
}