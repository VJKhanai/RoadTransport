function login() {
    const loginUrl =
        `${COGNITO_CONFIG.domain}/login?` +
        `client_id=${COGNITO_CONFIG.clientId}` +
        `&response_type=code` +
        `&scope=openid+email+profile` +
        `&redirect_uri=${encodeURIComponent(COGNITO_CONFIG.redirectUri)}`;

    window.location.href = loginUrl;
}

function logout() {
    localStorage.clear();

    const logoutUrl =
        `${COGNITO_CONFIG.domain}/logout?` +
        `client_id=${COGNITO_CONFIG.clientId}` +
        `&logout_uri=${encodeURIComponent(COGNITO_CONFIG.logoutUri)}`;

    window.location.href = logoutUrl;
}

function getCodeFromUrl() {
    return new URLSearchParams(window.location.search).get("code");
}

function decodeToken(token) {
    const payload = token.split(".")[1];
    return JSON.parse(atob(payload));
}

async function handleLoginCallback() {
    const code = getCodeFromUrl();

    if (!code) {
        return;
    }

    const body = new URLSearchParams({
        grant_type: "authorization_code",
        client_id: COGNITO_CONFIG.clientId,
        code: code,
        redirect_uri: COGNITO_CONFIG.redirectUri
    });

    const response = await fetch(`${COGNITO_CONFIG.domain}/oauth2/token`, {
        method: "POST",
        headers: {
            "Content-Type": "application/x-www-form-urlencoded"
        },
        body: body
    });

    const tokens = await response.json();

    if (!tokens.id_token) {
        console.log(tokens);
        alert("Login failed. Check Cognito configuration.");
        return;
    }

    localStorage.setItem("idToken", tokens.id_token);
    localStorage.setItem("accessToken", tokens.access_token);

    const user = decodeToken(tokens.id_token);

    localStorage.setItem("userEmail", user.email);

    const groups = user["cognito:groups"] || ["Citizen"];
    const role = groups[0];

    localStorage.setItem("userRole", role);

    if (role === "Officer") {
        window.location.href = "officer.html";
    } else if (role === "Admin") {
        window.location.href = "admin.html";
    } else {
        window.location.href = "citizen.html";
    }
}

function requireLogin() {
    const token = localStorage.getItem("idToken");

    if (!token) {
        window.location.href = "index.html";
    }
}

handleLoginCallback();