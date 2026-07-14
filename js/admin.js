const OFFICERS = [
    "officer@test.com",
    "officer1@gmail.com",
    "officer2@gmail.com"
];

let allComplaints = [];

function initAdminDashboard() {
    requireLogin();

    const email = localStorage.getItem("userEmail");
    const role = localStorage.getItem("userRole");

    if (role !== "Admin") {
        alert("Access denied. Admin login required.");
        window.location.href = "citizen.html";
        return;
    }

    const profileSpan = document.querySelector(".user-profile span");
    if(profileSpan) profileSpan.innerText = email;

    loadAdminComplaints();
}

async function loadAdminComplaints() {
    try {
        const response = await fetch(API_URL);
        const data = await response.json();

        const complaints = data.complaints || [];
        allComplaints = complaints;

        updateAdminStats(complaints);
        updateCategoryAnalytics(complaints);
        updateOfficerPerformance(complaints);
        displayAdminComplaints(complaints);

    } catch (error) {
        console.error(error);
        alert("Failed to load complaints");
    }
}

function updateAdminStats(complaints) {
    let submitted = 0;
    let progress = 0;
    let resolved = 0;

    complaints.forEach(c => {
        if (c.Status === "Submitted") submitted++;
        if (c.Status === "Assigned" || c.Status === "In Progress") progress++;
        if (c.Status === "Resolved" || c.Status === "Closed") resolved++;
    });

    document.getElementById("adminTotal").innerText = complaints.length;
    document.getElementById("adminSubmitted").innerText = submitted;
    document.getElementById("adminProgress").innerText = progress;
    document.getElementById("adminResolved").innerText = resolved;
}

function updateCategoryAnalytics(complaints) {
    const categoryCount = {};
    complaints.forEach(c => {
        const category = c.Category || "Unknown";
        categoryCount[category] = (categoryCount[category] || 0) + 1;
    });

    const table = document.getElementById("categoryAnalyticsTable");
    table.innerHTML = "";

    if (Object.keys(categoryCount).length === 0) {
        table.innerHTML = `<tr><td colspan="2" class="empty-state" style="padding:20px;"><p>No category data found.</p></td></tr>`;
        return;
    }

    Object.keys(categoryCount).forEach(category => {
        table.innerHTML += `
            <tr>
                <td style="font-weight:500;">${category}</td>
                <td><span class="badge status-closed">${categoryCount[category]}</span></td>
            </tr>
        `;
    });
}

function updateOfficerPerformance(complaints) {
    const performance = {};

    complaints.forEach(c => {
        const officer = c.AssignedOfficer;
        if (!officer || officer === "Not Assigned") return;

        if (!performance[officer]) {
            performance[officer] = { assigned: 0, resolved: 0 };
        }

        performance[officer].assigned++;

        if (c.Status === "Resolved" || c.Status === "Closed") {
            performance[officer].resolved++;
        }
    });

    const table = document.getElementById("officerPerformanceTable");
    table.innerHTML = "";

    if (Object.keys(performance).length === 0) {
        table.innerHTML = `<tr><td colspan="3" class="empty-state" style="padding:20px;"><p>No performance data found.</p></td></tr>`;
        return;
    }

    Object.keys(performance).forEach(officer => {
        table.innerHTML += `
            <tr>
                <td style="font-weight:500;">
                    <div style="display:flex;align-items:center;gap:8px;">
                        <div class="user-avatar" style="width:24px;height:24px;font-size:10px;">${officer[0].toUpperCase()}</div>
                        ${officer}
                    </div>
                </td>
                <td><span class="badge status-progress">${performance[officer].assigned}</span></td>
                <td><span class="badge status-resolved">${performance[officer].resolved}</span></td>
            </tr>
        `;
    });
}

function getStatusBadge(status) {
    let cls = "status-submitted";
    if (status === "Assigned") cls = "status-assigned";
    if (status === "In Progress") cls = "status-progress";
    if (status === "Resolved") cls = "status-resolved";
    if (status === "Closed") cls = "status-closed";

    return `<span class="badge ${cls}">${status}</span>`;
}

function officerOptions(selectedOfficer) {
    let options = `
        <option value="Not Assigned" ${selectedOfficer === "Not Assigned" || !selectedOfficer ? "selected" : ""}>
            Unassigned
        </option>
    `;

    OFFICERS.forEach(officer => {
        options += `
            <option value="${officer}" ${selectedOfficer === officer ? "selected" : ""}>
                ${officer}
            </option>
        `;
    });

    return options;
}

function displayAdminComplaints(complaints) {
    const table = document.getElementById("adminComplaintsTable");
    table.innerHTML = "";

    if (complaints.length === 0) {
        table.innerHTML = `
            <tr>
                <td colspan="7">
                    <div class="empty-state">
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
                        <h3>No Results</h3>
                        <p>No complaints match your search criteria.</p>
                    </div>
                </td>
            </tr>
        `;
        return;
    }

    complaints.forEach(c => {
        const assignedOfficer = c.AssignedOfficer || "Not Assigned";
        const status = c.Status || "Submitted";
        const evidenceURL = c.ImageURL || c.imageURL || "";
        const resolutionURL = c.ResolutionURL || c.resolutionURL || "";
        const locationURL = c.LocationURL || c.locationLink || "";

        let filesHTML = "";
        if(evidenceURL) filesHTML += `<a href="${evidenceURL}" target="_blank" class="btn btn-secondary btn-sm" style="margin-bottom:5px;display:block;text-align:center;">Evidence</a>`;
        if(resolutionURL) filesHTML += `<a href="${resolutionURL}" target="_blank" class="btn btn-primary btn-sm" style="display:block;text-align:center;">Proof</a>`;
        if(!evidenceURL && !resolutionURL) filesHTML = `<span style="color:var(--text-muted);font-size:12px;">No Files</span>`;
        const locationHTML = locationURL
    ? `<a href="${locationURL}"
          target="_blank"
          class="btn btn-secondary btn-sm">
          Open Map
       </a>`
    : `<span style="color:var(--text-muted); font-size:12px;">
          No Location
       </span>`;
        table.innerHTML += `
            <tr>
                <td>
                    <div style="font-weight:700; color:var(--primary); font-size:12px;">#${c.ComplaintID ? c.ComplaintID : "-"}</div>
                    <div style="font-weight:600; margin-top:4px;">${c.Category || "-"}</div>
                    <div style="color:var(--text-muted); font-size:12px; max-width:180px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;" title="${c.Description}">${c.Description || "-"}</div>
                </td>
                <td style="font-size:13px; font-weight:500;">
    ${c.CitizenEmail || "-"}
</td>

<td>
    ${locationHTML}
</td>

<td>
    ${getStatusBadge(status)}
</td>
                
                <td>
                    <select id="officer-${c.ComplaintID}" class="action-select" style="width:100%; margin-bottom:8px;">
                        ${officerOptions(assignedOfficer)}
                    </select>
                </td>
                
                <td>
                    <div style="display:flex; flex-direction:column; gap:8px;">
                        <select id="admin-status-${c.ComplaintID}" class="action-select"<select
    id="admin-status-${c.ComplaintID}"
    class="action-select"
>
    <option
        value="Submitted"
        ${status === "Submitted" ? "selected" : ""}
    >
        Submitted
    </option>

    <option
        value="Assigned"
        ${status === "Assigned" ? "selected" : ""}
    >
        Assigned
    </option>
</select>
                        <button class="btn btn-primary btn-sm" onclick="adminUpdateComplaint('${c.ComplaintID}', this)">
                            Save Changes
                        </button>
                    </div>
                </td>

                <td style="min-width:100px;">
                    ${filesHTML}
                </td>
            </tr>
        `;
    });
}

function filterComplaints() {
    const search = document.getElementById("searchComplaint").value.toLowerCase();
    const filtered = allComplaints.filter(c => {
        return (
            (c.ComplaintID || "").toLowerCase().includes(search) ||
            (c.Category || "").toLowerCase().includes(search) ||
            (c.Status || "").toLowerCase().includes(search) ||
            (c.CitizenEmail || "").toLowerCase().includes(search) ||
            (c.LocationURL || "").toLowerCase().includes(search) ||
            (c.AssignedOfficer || "").toLowerCase().includes(search)
        );
    });
    displayAdminComplaints(filtered);
}

async function adminUpdateComplaint(complaintId, btnElement) {
    const status = document.getElementById(`admin-status-${complaintId}`).value;
    const officer = document.getElementById(`officer-${complaintId}`).value;

    const originalText = btnElement.innerText;
    btnElement.innerText = "Saving...";
    btnElement.disabled = true;

    try {
        const response = await fetch(API_URL, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                complaintId: complaintId,
                status: status,
                assignedOfficer: officer
            })
        });

        const data = await response.json();

        if (!response.ok) {
            console.log(data);
            alert("Update failed");
            return;
        }

        loadAdminComplaints();

    } catch (error) {
        console.error(error);
        alert("Admin update failed");
    } finally {
        btnElement.innerText = originalText;
        btnElement.disabled = false;
    }
}