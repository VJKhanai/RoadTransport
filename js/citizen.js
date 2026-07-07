document.addEventListener("DOMContentLoaded", () => {
    requireLogin();

    loadCitizenData();

    document.getElementById("submitBtn")
        .addEventListener("click", submitComplaint);

    document.getElementById("refreshBtn")
        .addEventListener("click", loadCitizenData);
});

async function loadCitizenData() {
    const email = localStorage.getItem("userEmail");
    document.getElementById("citizenEmail").innerText = email;

    try {
        const response = await fetch(API_URL);
        const data = await response.json();

        const complaints = data.complaints || [];

        const myComplaints = complaints.filter(
            c => c.CitizenEmail === email
        );

        updateStats(myComplaints);
        renderComplaints(myComplaints);

    } catch (error) {
        console.error(error);
        alert("Failed to load complaints");
    }
}

function updateStats(complaints) {
    const total = complaints.length;

    const submitted = complaints.filter(
        c => c.Status === "Submitted"
    ).length;

    const progress = complaints.filter(
        c => c.Status === "Assigned" ||
             c.Status === "In Progress"
    ).length;

    const resolved = complaints.filter(
        c => c.Status === "Resolved" ||
             c.Status === "Closed"
    ).length;

    document.getElementById("totalComplaints").innerText = total;
    if(document.getElementById("submittedCount")) document.getElementById("submittedCount").innerText = submitted;
    document.getElementById("progressCount").innerText = progress;
    document.getElementById("resolvedCount").innerText = resolved;
}

async function uploadImageToS3() {
    const fileInput = document.getElementById("complaintImage");
    const file = fileInput.files[0];

    if (!file) {
        return "";
    }

    const uploadResponse = await fetch(UPLOAD_API);
    const uploadData = await uploadResponse.json();

    await fetch(uploadData.uploadURL, {
        method: "PUT",
        headers: {
            "Content-Type": "image/jpeg"
        },
        body: file
    });

    return uploadData.imageURL;
}

async function submitComplaint() {
    const category = document.getElementById("category").value;
    const description = document.getElementById("description").value.trim();
    const locationLink =
document.getElementById("locationLink").value.trim();
    const email = localStorage.getItem("userEmail");

    if (!description) {
        alert("Please enter description");
        return;
    }

    const btn = document.getElementById("submitBtn");
    const originalText = btn.innerText;
    btn.innerText = "Submitting...";
    btn.disabled = true;

    try {
        let imageURL = "";
        const fileInput = document.getElementById("complaintImage");

        if (fileInput.files.length > 0) {
            imageURL = await uploadImageToS3();
        }

        const response = await fetch(API_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                category: category,
                description: description,
                citizenEmail: email,
                imageURL: imageURL
            })
        });

        const data = await response.json();

        if (!response.ok) {
            console.log(data);
            alert("Submit failed");
            btn.innerText = originalText;
            btn.disabled = false;
            return;
        }

        if(typeof closeComplaintModal === "function") {
            closeComplaintModal();
        }

        loadCitizenData();

    } catch (error) {
        console.error(error);
        alert("Submit failed. Check API, CORS, or S3.");
    } finally {
        btn.innerText = originalText;
        btn.disabled = false;
    }
}

function getStatusBadge(status) {
    let cls = "status-submitted";
    if (status === "Assigned") cls = "status-assigned";
    if (status === "In Progress") cls = "status-progress";
    if (status === "Resolved") cls = "status-resolved";
    if (status === "Closed") cls = "status-closed";

    return `<span class="badge ${cls}">${status}</span>`;
}

function getTracking(status) {
    const steps = ["Submitted", "Assigned", "In Progress", "Resolved", "Closed"];
    const current = steps.indexOf(status);

    let html = `<div class="tracking-steps">`;
    steps.forEach((step, index) => {
        const isCompleted = index < current;
        const isActive = index === current;
        
        let cls = "tracking-dot";
        if (isActive) cls += " active";
        if (isCompleted) cls += " completed";

        html += `<div class="${cls}" title="${step}">${index + 1}</div>`;
        
        if (index < steps.length - 1) {
            const lineCls = (index < current) ? "tracking-line active" : "tracking-line";
            html += `<div class="${lineCls}"></div>`;
        }
    });
    html += `</div>`;
    return html;
}

function renderComplaints(complaints) {
    const tbody = document.getElementById("complaintsTable");
    tbody.innerHTML = "";

    if (complaints.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="7">
                    <div class="empty-state">
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path></svg>
                        <h3>No Complaints Found</h3>
                        <p>You haven't filed any complaints yet.</p>
                    </div>
                </td>
            </tr>
        `;
        return;
    }

    complaints.forEach(c => {
        const imageURL = c.ImageURL || c.imageURL || "";
        const resolutionURL = c.ResolutionURL || c.resolutionURL || "";

        let attachmentsHTML = "";
        if (imageURL) attachmentsHTML += `<a href="${imageURL}" target="_blank" class="btn btn-secondary btn-sm" style="margin-right:8px;">Evidence</a>`;
        if (resolutionURL) attachmentsHTML += `<a href="${resolutionURL}" target="_blank" class="btn btn-primary btn-sm">Proof</a>`;
        if (!imageURL && !resolutionURL) attachmentsHTML = `<span style="color:var(--text-muted);font-size:13px;">None</span>`;

        tbody.innerHTML += `
            <tr>
                <td style="font-weight:600; font-size:13px;">#${c.ComplaintID ? c.ComplaintID : "-"}</td>
                <td><span style="font-weight:500;">${c.Category || "-"}</span></td>
                <td><div style="max-width:200px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;" title="${c.Description}">${c.Description || "-"}</div></td>
                <td>${getStatusBadge(c.Status || "Submitted")}</td>
                <td>${getTracking(c.Status || "Submitted")}</td>
                <td>
                    <div style="display:flex;align-items:center;gap:8px;">
                        ${c.AssignedOfficer && c.AssignedOfficer !== "Not Assigned" ? 
                            `<div class="user-avatar" style="width:24px;height:24px;font-size:10px;">${c.AssignedOfficer[0].toUpperCase()}</div><span style="font-size:13px;">${c.AssignedOfficer}</span>` : 
                            `<span style="color:var(--text-muted);font-size:13px;">Pending Assignment</span>`
                        }
                    </div>
                </td>
                <td>${attachmentsHTML}</td>
            </tr>
        `;
    });
}