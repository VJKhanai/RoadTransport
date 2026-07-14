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
    document.getElementById("submittedCount").innerText = submitted;
    document.getElementById("progressCount").innerText = progress;
    document.getElementById("resolvedCount").innerText = resolved;
}

function useCurrentLocation() {
    if (!navigator.geolocation) {
        alert("Geolocation is not supported by this browser");
        return;
    }

    navigator.geolocation.getCurrentPosition(
        position => {
            const lat = position.coords.latitude;
            const lng = position.coords.longitude;

            const mapsLink =
                `https://www.google.com/maps?q=${lat},${lng}`;

            document.getElementById("locationLink").value = mapsLink;

            alert("Current location added successfully");
        },
        error => {
            console.error(error);
            alert("Unable to fetch location. Please paste Google Maps link manually.");
        }
    );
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
        body: file
    });

    return uploadData.imageURL;
}

async function submitComplaint() {
    const category = document.getElementById("category").value;
    const description = document.getElementById("description").value.trim();
    const locationLink = document.getElementById("locationLink").value.trim();
    const email = localStorage.getItem("userEmail");

    if (!description) {
        alert("Please enter complaint description");
        return;
    }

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
                imageURL: imageURL,
                locationLink: locationLink
            })
        });

        const data = await response.json();

        if (!response.ok) {
            console.log(data);
            alert("Submit failed");
            return;
        }

        alert("Complaint submitted successfully");

        document.getElementById("description").value = "";
        document.getElementById("locationLink").value = "";
        document.getElementById("complaintImage").value = "";

        loadCitizenData();

    } catch (error) {
        console.error(error);
        alert("Submit failed. Check API, CORS, or S3.");
    }
}

function getStatusBadge(status) {
    let cls = "submitted";

    if (status === "Assigned") cls = "assigned";
    if (status === "In Progress") cls = "progress";
    if (status === "Resolved") cls = "resolved";
    if (status === "Closed") cls = "closed";

    return `
        <span class="status ${cls}">
            ${status}
        </span>
    `;
}

function getTracking(status) {
    const progressLabels = {
        "Submitted": "Submitted",
        "Assigned": "Assigned to Officer",
        "In Progress": "Work in Progress",
        "Resolved": "Resolved",
        "Closed": "Closed"
    };

    const label = progressLabels[status] || "Submitted";

    return `
        <span class="track-active">
            ${label}
        </span>
    `;
}

function renderComplaints(complaints) {
    const tbody = document.getElementById("complaintsTable");

    tbody.innerHTML = "";

    if (complaints.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="10" class="empty-text">
                    No complaints found
                </td>
            </tr>
        `;
        return;
    }

    complaints.forEach(c => {
        const imageURL = c.ImageURL || c.imageURL || "";
        const locationURL = c.LocationURL || c.locationLink || "";
        const resolutionURL = c.ResolutionURL || c.resolutionURL || "";

        tbody.innerHTML += `
            <tr>
                <td>${c.ComplaintID || "-"}</td>
                <td>${c.Category || "-"}</td>
                <td>${c.Description || "-"}</td>
                <td>${getStatusBadge(c.Status || "Submitted")}</td>
                <td>${getTracking(c.Status || "Submitted")}</td>

                <td>
                    ${
                        imageURL
                        ? `<a href="${imageURL}" target="_blank">View Image</a>`
                        : "No Image"
                    }
                </td>

                <td>
                    ${
                        locationURL
                        ? `<a href="${locationURL}" target="_blank">Open Map</a>`
                        : "No Location"
                    }
                </td>

                <td>
                    ${
                        resolutionURL
                        ? `<a href="${resolutionURL}" target="_blank">View Proof</a>`
                        : "Pending"
                    }
                </td>

                <td>${c.AssignedOfficer || "Not Assigned"}</td>

                <td>
                    ${
                        c.CreatedAt
                        ? new Date(c.CreatedAt).toLocaleString()
                        : "-"
                    }
                </td>
            </tr>
        `;
    });
}