function initOfficerDashboard() {
    requireLogin();

    const email = localStorage.getItem("userEmail");
    const role = localStorage.getItem("userRole");

    if (role !== "Officer") {
        alert("Access denied. Officer login required.");
        window.location.href = "citizen.html";
        return;
    }

    document.getElementById("welcomeOfficer").innerText =
        "Officer Dashboard";

    const profileSpan =
        document.querySelector(".user-profile span");

    if (profileSpan) {
        profileSpan.innerText = email;
    }

    loadOfficerComplaints();
}

async function loadOfficerComplaints() {
    try {
        const response = await fetch(API_URL);
        const data = await response.json();

        let complaints = data.complaints || [];

        const officerEmail =
            localStorage.getItem("userEmail");

        complaints = complaints.filter(
            c => c.AssignedOfficer === officerEmail
        );

        updateOfficerStats(complaints);
        displayOfficerComplaints(complaints);

    } catch (error) {
        console.error(error);
        alert("Failed to load assigned complaints");
    }
}

function updateOfficerStats(complaints) {
    let assigned = 0;
    let inProgress = 0;
    let resolved = 0;

    complaints.forEach(c => {
        if (c.Status === "Assigned") {
            assigned++;
        }

        if (c.Status === "In Progress") {
            inProgress++;
        }

        if (
            c.Status === "Resolved" ||
            c.Status === "Closed"
        ) {
            resolved++;
        }
    });

    document.getElementById(
        "totalOfficerComplaints"
    ).innerText = complaints.length;

    const assignedCount =
        document.getElementById(
            "submittedOfficerCount"
        );

    if (assignedCount) {
        assignedCount.innerText = assigned;
    }

    document.getElementById(
        "progressOfficerCount"
    ).innerText = inProgress;

    document.getElementById(
        "resolvedOfficerCount"
    ).innerText = resolved;
}

function getStatusBadge(status) {
    let cls = "status-submitted";

    if (status === "Assigned") {
        cls = "status-assigned";
    }

    if (status === "In Progress") {
        cls = "status-progress";
    }

    if (status === "Resolved") {
        cls = "status-resolved";
    }

    if (status === "Closed") {
        cls = "status-closed";
    }

    return `
        <span class="badge ${cls}">
            ${status}
        </span>
    `;
}

async function uploadResolutionImage(complaintId) {
    const fileInput =
        document.getElementById(
            `resolution-${complaintId}`
        );

    const file = fileInput.files[0];

    if (!file) {
        return "";
    }

    const uploadResponse =
        await fetch(UPLOAD_API);

    const uploadData =
        await uploadResponse.json();

    await fetch(uploadData.uploadURL, {
        method: "PUT",
        body: file
    });

    return uploadData.imageURL;
}

function displayOfficerComplaints(complaints) {
    const table =
        document.getElementById(
            "officerComplaintsTable"
        );

    table.innerHTML = "";

    if (complaints.length === 0) {
        table.innerHTML = `
            <tr>
                <td colspan="7">
                    <div class="empty-state">
                        <h3>You're All Caught Up!</h3>
                        <p>
                            No complaints are currently
                            assigned to you.
                        </p>
                    </div>
                </td>
            </tr>
        `;

        return;
    }

    complaints.forEach(c => {
        const evidenceURL =
            c.ImageURL ||
            c.imageURL ||
            "";

        const resolutionURL =
            c.ResolutionURL ||
            c.resolutionURL ||
            "";

        const locationURL =
            c.LocationURL ||
            c.locationLink ||
            "";

        const currentStatus =
            c.Status || "Assigned";

        const evidenceHTML = evidenceURL
            ? `
                <a
                    href="${evidenceURL}"
                    target="_blank"
                    class="btn btn-secondary btn-sm"
                    style="margin-top:8px;"
                >
                    View Evidence
                </a>
            `
            : `
                <div
                    style="
                        color:var(--text-muted);
                        font-size:12px;
                        margin-top:8px;
                    "
                >
                    No Evidence Provided
                </div>
            `;

        const locationHTML = locationURL
            ? `
                <a
                    href="${locationURL}"
                    target="_blank"
                    class="btn btn-secondary btn-sm"
                >
                    Open Map
                </a>
            `
            : `
                <span
                    style="
                        color:var(--text-muted);
                        font-size:12px;
                    "
                >
                    No Location
                </span>
            `;

        const resolutionHTML = resolutionURL
            ? `
                <a
                    href="${resolutionURL}"
                    target="_blank"
                    class="btn btn-primary btn-sm"
                >
                    View Uploaded Proof
                </a>
            `
            : `
                <div
                    class="file-upload-wrapper"
                    style="
                        padding:10px;
                        border-width:1px;
                        width:150px;
                    "
                >
                    <input
                        type="file"
                        id="resolution-${c.ComplaintID}"
                        accept="image/*"
                        onchange="
                            this.nextElementSibling.innerText =
                            'File Selected'
                        "
                    >

                    <span
                        style="
                            font-size:12px;
                            font-weight:600;
                            color:var(--primary);
                        "
                    >
                        Upload Proof
                    </span>
                </div>
            `;

        table.innerHTML += `
            <tr>

                <td
                    style="
                        font-weight:600;
                        font-size:13px;
                    "
                >
                    #${c.ComplaintID || "-"}
                </td>

                <td>

                    <div style="font-weight:600;">
                        ${c.Category || "-"}
                    </div>

                    <div
                        style="
                            color:var(--text-muted);
                            font-size:13px;
                            max-width:200px;
                            white-space:nowrap;
                            overflow:hidden;
                            text-overflow:ellipsis;
                        "
                        title="${c.Description || ""}"
                    >
                        ${c.Description || "-"}
                    </div>

                    ${evidenceHTML}

                </td>

                <td style="font-size:13px;">
                    ${c.CitizenEmail || "-"}
                </td>

                <td>
                    ${locationHTML}
                </td>

                <td>
                    ${getStatusBadge(currentStatus)}
                </td>

                <td>
                    ${resolutionHTML}
                </td>

                <td>

                    <div
                        style="
                            display:flex;
                            flex-direction:column;
                            gap:8px;
                        "
                    >

                        <select
                            id="status-${c.ComplaintID}"
                            class="action-select"
                        >
                            <option
                                value=""
                                disabled
                                ${
                                    currentStatus === "Assigned"
                                        ? "selected"
                                        : ""
                                }
                            >
                                Select Next Status
                            </option>

                            <option
                                value="In Progress"
                                ${
                                    currentStatus === "In Progress"
                                        ? "selected"
                                        : ""
                                }
                            >
                                In Progress
                            </option>

                            <option
                                value="Resolved"
                                ${
                                    currentStatus === "Resolved"
                                        ? "selected"
                                        : ""
                                }
                            >
                                Resolved
                            </option>

                            <option
                                value="Closed"
                                ${
                                    currentStatus === "Closed"
                                        ? "selected"
                                        : ""
                                }
                            >
                                Closed
                            </option>

                        </select>

                        <button
                            class="btn btn-primary btn-sm"
                            onclick="
                                updateComplaintStatus(
                                    '${c.ComplaintID}',
                                    this
                                )
                            "
                        >
                            Update Status
                        </button>

                    </div>

                </td>

            </tr>
        `;
    });
}

async function updateComplaintStatus(
    complaintId,
    btnElement
) {
    const status =
        document.getElementById(
            `status-${complaintId}`
        ).value;

    if (!status) {
        alert("Please select the next complaint status");
        return;
    }

    const officerEmail =
        localStorage.getItem("userEmail");

    const originalText =
        btnElement.innerText;

    btnElement.innerText =
        "Updating...";

    btnElement.disabled = true;

    try {
        let resolutionURL = "";

        const fileInput =
            document.getElementById(
                `resolution-${complaintId}`
            );

        if (
            fileInput &&
            fileInput.files.length > 0
        ) {
            btnElement.innerText =
                "Uploading...";

            resolutionURL =
                await uploadResolutionImage(
                    complaintId
                );
        }

        const requestBody = {
            complaintId: complaintId,
            status: status,
            assignedOfficer: officerEmail
        };

        /*
         * Send ResolutionURL only when a new
         * resolution image was uploaded.
         * This prevents an existing proof from
         * being replaced with an empty value.
         */
        if (resolutionURL) {
            requestBody.resolutionURL =
                resolutionURL;
        }

        const response =
            await fetch(API_URL, {
                method: "PUT",

                headers: {
                    "Content-Type":
                        "application/json"
                },

                body: JSON.stringify(
                    requestBody
                )
            });

        const data =
            await response.json();

        if (!response.ok) {
            console.log(data);
            alert("Update failed");
            return;
        }

        alert(
            `Complaint status updated to ${status}`
        );

        await loadOfficerComplaints();

    } catch (error) {
        console.error(error);
        alert("Status update failed");

    } finally {
        btnElement.innerText =
            originalText;

        btnElement.disabled =
            false;
    }
}