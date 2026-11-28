const adminProtectedPages = [
  "admin-dashboard.html"
];

const adminDirectoryState = {
  page: 1,
  limit: 10,
  search: "",
  pagination: null,
  selectedClientId: null
};

const adminAuditState = {
  page: 1,
  limit: 10,
  pagination: null,
  accessEnabled: false
};

const adminMessageState = {
  limit: 50
};

function getStoredAdminToken() {
  return localStorage.getItem("megaFinancialToken");
}

function clearAdminSession() {
  localStorage.removeItem("megaFinancialToken");
  localStorage.removeItem("megaFinancialUser");
}

function isAdminProtectedPage() {
  return adminProtectedPages.some((page) => {
    return window.location.pathname.endsWith(page);
  });
}

function redirectAdminToLogin() {
  window.location.href = "./login.html";
}

function redirectAdminToClientDashboard() {
  window.location.href = "./dashboard.html";
}

function formatAdminRole(role) {
  if (role === "executive_admin") {
    return "Executive Administrator";
  }

  if (role === "general_admin") {
    return "General Administrator";
  }

  return "Administrator";
}

function getAdminElement(elementId) {
  return document.getElementById(elementId);
}

function setAdminText(elementId, value) {
  const target = getAdminElement(elementId);

  if (target) {
    target.textContent = value;
  }
}

function clearAdminChildren(element) {
  if (!element) {
    return;
  }

  while (element.firstChild) {
    element.removeChild(element.firstChild);
  }
}

function formatAdminBooleanStatus(value) {
  return value ? "Enabled" : "Not enabled";
}

function formatAdminVerificationStatus(value) {
  return value ? "Verified" : "Not verified";
}

function formatAdminDate(value) {
  if (!value) {
    return "Not available";
  }

  const parsedDate = new Date(value);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Not available";
  }

  return parsedDate.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric"
  });
}

function formatAdminDateTime(value) {
  if (!value) {
    return "Not available";
  }

  const parsedDate = new Date(value);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Not available";
  }

  return parsedDate.toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit"
  });
}

function formatAdminStatus(value) {
  if (!value || typeof value !== "string") {
    return "Not available";
  }

  return value
    .split("_")
    .map((part) => {
      return part.charAt(0).toUpperCase() + part.slice(1);
    })
    .join(" ");
}

function showAdminMessageCenterStatus(
  message,
  type = ""
) {
  const target = getAdminElement(
    "adminMessageCenterStatus"
  );

  if (!target) {
    return;
  }

  target.textContent = message;

  target.className =
    "admin-directory-message";

  if (type) {
    target.classList.add(type);
  }
}

function showAdminNotificationMessage(
  message,
  type = ""
) {
  const target = getAdminElement(
    "adminNotificationMessage"
  );

  if (!target) {
    return;
  }

  target.textContent = message;

  target.className =
    "admin-directory-message";

  if (type) {
    target.classList.add(type);
  }
}

function showAdminAuditMessage(
  message,
  type = ""
) {
  const target =
    getAdminElement(
      "adminAuditActivityMessage"
    );

  if (!target) {
    return;
  }

  target.textContent = message;

  target.className =
    "admin-directory-message";

  if (
    type === "success" ||
    type === "error"
  ) {
    target.classList.add(type);
  }
}

function updateAdminAuditPagination(
  pagination
) {
  const previousButton =
    getAdminElement(
      "adminAuditPreviousPage"
    );

  const nextButton =
    getAdminElement(
      "adminAuditNextPage"
    );

  const status =
    getAdminElement(
      "adminAuditPaginationStatus"
    );

  adminAuditState.pagination =
    pagination || null;

  if (!pagination) {
    if (previousButton) {
      previousButton.disabled = true;
    }

    if (nextButton) {
      nextButton.disabled = true;
    }

    if (status) {
      status.textContent =
        "Page 0 of 0";
    }

    return;
  }

  if (previousButton) {
    previousButton.disabled =
      !pagination.hasPreviousPage;
  }

  if (nextButton) {
    nextButton.disabled =
      !pagination.hasNextPage;
  }

  if (status) {
    status.textContent =
      `Page ${pagination.page} of ` +
      `${pagination.totalPages}`;
  }
}


function handleAdminAuthorizationFailure(status) {
  if (status === 401) {
    clearAdminSession();
    redirectAdminToLogin();
    return;
  }

  if (status === 403) {
    redirectAdminToClientDashboard();
    return;
  }

  clearAdminSession();
  redirectAdminToLogin();
}

async function sendProtectedAdminJson(
  url,
  method,
  body
) {
  const token = getStoredAdminToken();

  if (!token) {
    handleAdminAuthorizationFailure(401);

    throw new Error(
      "Administrator authentication is required."
    );
  }

    let response;

  try {
    response = await fetch(url, {
      method,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify(body)
    });
  } catch (error) {
    throw new Error(
      "The Mega Financial server could not be reached. " +
        "Your administrator session has been preserved."
    );
  }

  let data;

  try {
    data = await response.json();
  } catch (error) {
    data = {
      success: false,
      message:
        "The server returned an unreadable response."
    };
  }

  if (
    response.status === 401 ||
    response.status === 403
  ) {
    handleAdminAuthorizationFailure(
      response.status
    );

    throw new Error(
      "Administrator authorization could not be confirmed."
    );
  }

  if (!response.ok) {
    throw new Error(
      data.message ||
        "The protected request failed."
    );
  }

  return data;
}

async function fetchProtectedAdminJson(url) {
  const token = getStoredAdminToken();

  if (!token) {
    handleAdminAuthorizationFailure(401);
    throw new Error("Administrator authentication is required.");
  }

    let response;

  try {
    response = await fetch(url, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`
      }
    });
  } catch (error) {
    throw new Error(
      "The Mega Financial server could not be reached. " +
        "Your administrator session has been preserved."
    );
  }

  let data;

  try {
    data = await response.json();
  } catch (error) {
    data = {
      success: false,
      message: "The server returned an unreadable response."
    };
  }

  if (response.status === 401 || response.status === 403) {
    handleAdminAuthorizationFailure(response.status);

    throw new Error(
      "Administrator authorization could not be confirmed."
    );
  }

  if (!response.ok) {
    throw new Error(
      data.message || "The protected request failed."
    );
  }

  return data;
}

function configureAdminAuditAccess(
  admin
) {
  const button =
    getAdminElement(
      "adminAuditActivityButton"
    );

  const section =
    getAdminElement(
      "adminAuditActivitySection"
    );

  const isExecutiveAdmin =
    admin?.role ===
    "executive_admin";

  adminAuditState.accessEnabled =
    isExecutiveAdmin;

  if (button) {
    button.disabled =
      !isExecutiveAdmin;

    button.classList.toggle(
      "active-action-card",
      isExecutiveAdmin
    );
  }

  if (
    section &&
    !isExecutiveAdmin
  ) {
    section.hidden = true;
  }
}


function displayAdminIdentity(admin) {
  const nameTarget = document.getElementById(
    "adminDashboardName"
  );

  const profileNameTarget = document.getElementById(
    "adminProfileName"
  );

  const emailTarget = document.getElementById(
    "adminProfileEmail"
  );

  const roleTarget = document.getElementById(
    "adminProfileRole"
  );

  if (nameTarget) {
    nameTarget.textContent =
      admin.fullName || "Mega Financial administrator";
  }

  if (profileNameTarget) {
    profileNameTarget.textContent =
      admin.fullName || "Administrator";
  }

  if (emailTarget) {
    emailTarget.textContent =
      admin.email || "Administrator email unavailable";
  }

  if (roleTarget) {
    roleTarget.textContent = formatAdminRole(admin.role);
  }
}

function showAdminAccessMessage(message, state = "success") {
  const messageTarget = getAdminElement(
    "adminAccessMessage"
  );

  if (!messageTarget) {
    return;
  }

  messageTarget.textContent = message;
  messageTarget.classList.remove("success", "error");
  messageTarget.classList.add(state);
}

function showAdminDirectoryMessage(message, state = "") {
  const messageTarget = getAdminElement(
    "adminDirectoryMessage"
  );

  if (!messageTarget) {
    return;
  }

  messageTarget.textContent = message;
  messageTarget.classList.remove("success", "error");

  if (state) {
    messageTarget.classList.add(state);
  }
}

function showAdminSummaryMessage(message, state = "") {
  const messageTarget = getAdminElement(
    "adminClientSummaryMessage"
  );

  if (!messageTarget) {
    return;
  }

  messageTarget.textContent = message;
  messageTarget.classList.remove("success", "error");

  if (state) {
    messageTarget.classList.add(state);
  }
}

function createAdminDetailLine(label, value) {
  const detailLine = document.createElement("p");
  const labelElement = document.createElement("strong");
  const valueElement = document.createElement("span");

  labelElement.textContent = `${label}: `;
  valueElement.textContent = value;

  detailLine.appendChild(labelElement);
  detailLine.appendChild(valueElement);

  return detailLine;
}

function createAdminClientCard(client) {
  const card = document.createElement("article");
  const heading = document.createElement("h4");
  const email = document.createElement("p");
  const statusGroup = document.createElement("div");
  const verificationStatus = document.createElement("span");
  const twoFactorStatus = document.createElement("span");
  const createdDate = document.createElement("p");
  const selectButton = document.createElement("button");

  card.className = "admin-client-card";

  if (client.id === adminDirectoryState.selectedClientId) {
    card.classList.add("selected");
  }

  heading.textContent = client.fullName || "Unnamed client";
  email.textContent = client.email || "Email unavailable";

  statusGroup.className = "admin-client-status-group";

  verificationStatus.className = "admin-status-pill";
  verificationStatus.textContent = client.isEmailVerified
    ? "Email verified"
    : "Email not verified";

  twoFactorStatus.className = "admin-status-pill";
  twoFactorStatus.textContent = client.twoFactorEnabled
    ? "2FA enabled"
    : "2FA not enabled";

  statusGroup.appendChild(verificationStatus);
  statusGroup.appendChild(twoFactorStatus);

  createdDate.className = "admin-client-created";
  createdDate.textContent =
    `Account created: ${formatAdminDate(client.createdAt)}`;

  selectButton.type = "button";
  selectButton.className = "btn primary-btn admin-client-view-btn";
  selectButton.textContent = "View Read-Only Summary";

  selectButton.addEventListener("click", function () {
    loadAdminClientSummary(client.id);
  });

  card.appendChild(heading);
  card.appendChild(email);
  card.appendChild(statusGroup);
  card.appendChild(createdDate);
  card.appendChild(selectButton);

  return card;
}

function renderAdminClientDirectory(clients) {
  const directoryTarget = getAdminElement(
    "adminClientDirectory"
  );

  clearAdminChildren(directoryTarget);

  if (!directoryTarget) {
    return;
  }

  if (!Array.isArray(clients) || clients.length === 0) {
    showAdminDirectoryMessage(
      adminDirectoryState.search
        ? "No clients matched the current search."
        : "No client accounts are currently available."
    );

    return;
  }

  clients.forEach((client) => {
    directoryTarget.appendChild(
      createAdminClientCard(client)
    );
  });

  showAdminDirectoryMessage(
    `${clients.length} client account${
      clients.length === 1 ? "" : "s"
    } displayed.`,
    "success"
  );
}

function updateAdminPagination(pagination) {
  const previousButton = getAdminElement(
    "adminPreviousPage"
  );

  const nextButton = getAdminElement(
    "adminNextPage"
  );

  const paginationStatus = getAdminElement(
    "adminPaginationStatus"
  );

  adminDirectoryState.pagination = pagination || null;

  if (!pagination) {
    if (previousButton) {
      previousButton.disabled = true;
    }

    if (nextButton) {
      nextButton.disabled = true;
    }

    if (paginationStatus) {
      paginationStatus.textContent = "Page 0 of 0";
    }

    return;
  }

  if (previousButton) {
    previousButton.disabled =
      !pagination.hasPreviousPage;
  }

  if (nextButton) {
    nextButton.disabled = !pagination.hasNextPage;
  }

  if (paginationStatus) {
    paginationStatus.textContent =
      `Page ${pagination.page} of ${pagination.totalPages}`;
  }
}

async function loadAdminClientDirectory(page = 1) {
  adminDirectoryState.page = page;

  showAdminDirectoryMessage(
    "Loading the protected client directory..."
  );

  updateAdminPagination(null);

  const query = new URLSearchParams({
    page: String(adminDirectoryState.page),
    limit: String(adminDirectoryState.limit)
  });

  if (adminDirectoryState.search) {
    query.set("search", adminDirectoryState.search);
  }

  try {
    const data = await fetchProtectedAdminJson(
      `/api/admin/clients?${query.toString()}`
    );

    adminDirectoryState.page =
      data.pagination?.page || 1;

    renderAdminClientDirectory(data.clients);
    updateAdminPagination(data.pagination);
  } catch (error) {
    const directoryTarget = getAdminElement(
      "adminClientDirectory"
    );

    clearAdminChildren(directoryTarget);
    updateAdminPagination(null);

    showAdminDirectoryMessage(
      error.message ||
        "The client directory could not be loaded.",
      "error"
    );
  }
}

function renderAdminAuditActivity(
  activity
) {
  const list =
    getAdminElement(
      "adminAuditActivityList"
    );

  if (!list) {
    return;
  }

  clearAdminChildren(list);

  if (
    !Array.isArray(activity) ||
    activity.length === 0
  ) {
    const emptyMessage =
      document.createElement("p");

    emptyMessage.className =
      "admin-summary-empty";

    emptyMessage.textContent =
      "No administrator audit activity is available.";

    list.appendChild(emptyMessage);
    return;
  }

  activity.forEach((entry) => {
    const card =
      document.createElement("article");

    card.className =
      "admin-summary-status-card";

    const heading =
      document.createElement("h5");

    heading.textContent =
      formatAdminStatus(
        entry.action
      );

    const administrator =
      document.createElement("p");

    administrator.textContent =
      "Administrator: " +
      (
        entry.administrator?.fullName ||
        "Administrator"
      );

    const role =
      document.createElement("p");

    role.textContent =
      "Role: " +
      formatAdminRole(
        entry.administrator?.role
      );

    const client =
      document.createElement("p");

    client.textContent =
      "Client: " +
      (
        entry.client?.fullName ||
        "Client"
      );

    const resource =
      document.createElement("p");

    resource.textContent =
      "Resource: " +
      formatAdminStatus(
        entry.resourceType
      );

    const transition =
      document.createElement("p");

    transition.textContent =
      "Status: " +
      formatAdminStatus(
        entry.previousStatus
      ) +
      " → " +
      formatAdminStatus(
        entry.newStatus
      );

    const occurredAt =
      document.createElement("p");

    occurredAt.textContent =
      "Recorded: " +
      formatAdminDateTime(
        entry.createdAt
      );

    card.appendChild(heading);
    card.appendChild(administrator);
    card.appendChild(role);
    card.appendChild(client);
    card.appendChild(resource);
    card.appendChild(transition);
    card.appendChild(occurredAt);

    list.appendChild(card);
  });
}

async function loadAdminAuditActivity(
  page = 1
) {
  if (!adminAuditState.accessEnabled) {
    return;
  }

  adminAuditState.page =
    Math.max(1, page);

  showAdminAuditMessage(
    "Loading protected administrator audit activity..."
  );

  try {
    const data =
      await fetchProtectedAdminJson(
        `/api/admin/audit-activity?page=` +
        `${adminAuditState.page}&limit=` +
        `${adminAuditState.limit}`
      );

    renderAdminAuditActivity(
      data.activity
    );

    updateAdminAuditPagination(
      data.pagination
    );

    showAdminAuditMessage(
      data.message ||
        "Audit activity loaded.",
      "success"
    );
  } catch (error) {
    renderAdminAuditActivity([]);

    updateAdminAuditPagination(null);

    showAdminAuditMessage(
      error.message ||
        "Audit activity could not be loaded.",
      "error"
    );
  }
}


function renderAdminIntakeSummary(intakeSummary) {
  const target = getAdminElement("adminIntakeSummary");

  clearAdminChildren(target);

  if (!target) {
    return;
  }

  if (
    !Array.isArray(intakeSummary) ||
    intakeSummary.length === 0
  ) {
    const emptyMessage = document.createElement("p");

    emptyMessage.className = "admin-summary-empty";
    emptyMessage.textContent =
      "No tax-intake status record is available.";

    target.appendChild(emptyMessage);
    return;
  }

  intakeSummary.forEach((intake) => {
    const card = document.createElement("article");
    const heading = document.createElement("h5");

    card.className = "admin-summary-status-card";
    heading.textContent = `Tax Year ${intake.taxYear}`;

    card.appendChild(heading);

    card.appendChild(
      createAdminDetailLine(
        "Status",
        formatAdminStatus(intake.status)
      )
    );

    card.appendChild(
      createAdminDetailLine(
        "Submitted",
        formatAdminDate(intake.submittedAt)
      )
    );

    card.appendChild(
      createAdminDetailLine(
        "Last updated",
        formatAdminDate(intake.updatedAt)
      )
    );

    // Sprint 2R.3A — Executive Administrator intake shortcut.
    if (adminAuditState.accessEnabled) {
      const viewIntakeButton =
        document.createElement("button");

      viewIntakeButton.type = "button";
      viewIntakeButton.className =
        "admin-action-button";

      viewIntakeButton.textContent =
        "View Complete Intake";

      viewIntakeButton.addEventListener(
        "click",
        function () {
          const fullIntakeSection =
            getAdminElement(
              "adminFullTaxIntakeSection"
            );

          if (
            !fullIntakeSection ||
            fullIntakeSection.hidden
          ) {
            return;
          }

          fullIntakeSection.scrollIntoView({
            behavior: "smooth",
            block: "start"
          });

          fullIntakeSection.setAttribute(
            "tabindex",
            "-1"
          );

          fullIntakeSection.focus({
            preventScroll: true
          });
        }
      );

      card.appendChild(viewIntakeButton);
    }

    target.appendChild(card);
  });
}

/**
 * Sprint 2R.4D
 * Download one selected client's Tax Intake PDF.
 * Executive Administrator only.
 * No AWS or permanent server-side storage.
 */
async function downloadAdminTaxIntakePdf(
  clientId,
  intakeId,
  taxYear
) {
  if (
    !adminAuditState.accessEnabled ||
    !clientId ||
    !intakeId ||
    adminDirectoryState.selectedClientId !== clientId
  ) {
    throw new Error(
      "An authorized client intake must be selected."
    );
  }

  const token = getStoredAdminToken();

  if (!token) {
    throw new Error(
      "Administrator authentication is required."
    );
  }

  const url =
    `/api/admin/clients/${encodeURIComponent(clientId)}` +
    `/tax-intakes/${encodeURIComponent(intakeId)}/pdf`;

  const response = await fetch(url, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`
    },
    cache: "no-store"
  });

  if (!response.ok) {
    throw new Error(
      "The Tax Intake PDF could not be downloaded."
    );
  }

  const blob = await response.blob();

  if (
    !blob.type.includes("application/pdf") ||
    (await blob.slice(0, 5).text()) !== "%PDF-"
  ) {
    throw new Error(
      "The server did not return a valid PDF response."
    );
  }

  // Do not download a previous client's response
  // if the selected client changed during the request.
  if (
    !adminAuditState.accessEnabled ||
    adminDirectoryState.selectedClientId !== clientId
  ) {
    throw new Error(
      "The selected client changed. Download cancelled."
    );
  }

  const safeYear = String(taxYear || "unknown")
    .replace(/[^0-9]/g, "");

  const filename =
    `MegaFinancial_TaxIntake_${safeYear || "unknown"}_${intakeId}.pdf`;

  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = objectUrl;
  link.download = filename;
  link.hidden = true;

  document.body.appendChild(link);

  try {
    link.click();
  } finally {
    link.remove();

    // Allow the browser to begin the download
    // before releasing the temporary object URL.
    setTimeout(() => {
      URL.revokeObjectURL(objectUrl);
    }, 60000);
  }
}

/**
 * Sprint 2R.2C
 * Render complete Tax Intake records for the
 * Executive Administrator's selected client.
 */
function renderAdminFullTaxIntakes(intakes) {
  const section = getAdminElement(
    "adminFullTaxIntakeSection"
  );

  const target = getAdminElement(
    "adminFullTaxIntakeContent"
  );

  const message = getAdminElement(
    "adminFullTaxIntakeMessage"
  );

  if (!section || !target || !message) {
    return;
  }

  clearAdminChildren(target);
  section.hidden = false;

  if (!Array.isArray(intakes) || intakes.length === 0) {
    message.textContent =
      "No submitted Tax Intake records are available.";
    return;
  }

  message.textContent =
    `${intakes.length} Tax Intake record(s) available.`;

  function addField(parent, label, value) {
    const line = document.createElement("p");
    const labelElement = document.createElement("strong");
    const valueElement = document.createElement("span");

    labelElement.textContent = `${label}: `;

    let displayValue = "Not provided";

    if (Array.isArray(value)) {
      displayValue = value.length
        ? value.join(", ")
        : "None selected";
    } else if (
      value !== null &&
      value !== undefined &&
      String(value).trim() !== ""
    ) {
      displayValue = String(value);
    }

    valueElement.textContent = displayValue;

    line.appendChild(labelElement);
    line.appendChild(valueElement);
    parent.appendChild(line);
  }

  function addGroup(card, title, fields) {
    const group = document.createElement("div");
    const heading = document.createElement("h6");

    heading.textContent = title;
    group.appendChild(heading);

    fields.forEach(([label, value]) => {
      addField(group, label, value);
    });

    card.appendChild(group);
  }

  intakes.forEach((intake) => {
    const card = document.createElement("article");
    const heading = document.createElement("h5");
    const client = intake.clientInformation || {};

    card.className = "admin-summary-status-card";
    heading.textContent =
      `Complete Tax Intake — ${intake.taxYear}`;

    card.appendChild(heading);

    addGroup(card, "Intake Tracking", [
      ["Tax Year", intake.taxYear],
      ["Status", formatAdminStatus(intake.status)],
      ["Submitted", formatAdminDate(intake.submittedAt)],
      ["Last Updated", formatAdminDate(intake.updatedAt)]
    ]);

    addGroup(card, "Client Information", [
      ["First Name", client.firstName],
      ["Last Name", client.lastName],
      ["Email", client.email],
      ["Phone", client.phone],
      ["Filing Status", client.filingStatus]
    ]);

    const mailingAddress =
      intake.mailingAddress || {};

    addGroup(card, "Mailing Address", [
      ["Street Address", mailingAddress.addressLine1],
      ["Secondary Address", mailingAddress.addressLine2],
      ["City", mailingAddress.city],
      ["State", mailingAddress.state],
      ["ZIP Code", mailingAddress.zipCode]
    ]);


    const identity = intake.identityInformation;

    const identificationType =
      identity?.identificationType === "drivers_license"
        ? "Driver's License"
        : identity?.identificationType === "state_id"
          ? "State ID"
          : "Not provided";

    addGroup(card, "Identification Information", [
      ["Identification Type", identificationType],
      ["Issuing State", identity?.issuingState]
    ]);

    if (identity && adminAuditState.accessEnabled) {
      const clientId =
        adminDirectoryState.selectedClientId;

      const identityGroup =
        document.createElement("div");

      const identificationLine =
        document.createElement("p");

      const ssnLine =
        document.createElement("p");

      const toggleButton =
        document.createElement("button");

      const identityMessage =
        document.createElement("p");

      let identifiersVisible = false;

      function hideIdentifiers() {
        identificationLine.textContent =
          "Identification Number: " +
          identity.maskedIdentificationNumber;

        ssnLine.textContent =
          "Social Security Number: " +
          identity.maskedSsn;

        identifiersVisible = false;

        toggleButton.textContent =
          "Show Complete Identifiers";
      }

      toggleButton.type = "button";
      toggleButton.className = "admin-action-button";

      hideIdentifiers();

      toggleButton.addEventListener(
        "click",
        async function () {
          if (identifiersVisible) {
            hideIdentifiers();
            return;
          }

          if (
            !adminAuditState.accessEnabled ||
            adminDirectoryState.selectedClientId !== clientId ||
            !card.isConnected
          ) {
            return;
          }

          toggleButton.disabled = true;
          toggleButton.textContent = "Loading...";
          identityMessage.textContent = "";

          try {
            const result = await fetchProtectedAdminJson(
              `/api/admin/clients/${encodeURIComponent(clientId)}` +
              `/tax-intakes/${encodeURIComponent(intake.id)}/identity`
            );

            if (
              !card.isConnected ||
              !adminAuditState.accessEnabled ||
              adminDirectoryState.selectedClientId !== clientId
            ) {
              hideIdentifiers();
              return;
            }

            if (
              !result.success ||
              !result.identityInformation
            ) {
              throw new Error(
                "Identity retrieval unsuccessful."
              );
            }

            const fullIdentity =
              result.identityInformation;

            const ssn = String(fullIdentity.ssn);

            if (!/^[0-9]{9}$/.test(ssn)) {
              throw new Error("Invalid identity response.");
            }

            identificationLine.textContent =
              "Identification Number: " +
              fullIdentity.identificationNumber;

            ssnLine.textContent =
              "Social Security Number: " +
              `${ssn.slice(0, 3)}-${ssn.slice(3, 5)}-${ssn.slice(5)}`;

            identifiersVisible = true;

            toggleButton.textContent =
              "Hide Complete Identifiers";

          } catch {
            hideIdentifiers();

            identityMessage.textContent =
              "Complete identifiers could not be retrieved.";
          } finally {
            toggleButton.disabled = false;
          }
        }
      );

      identityGroup.appendChild(identificationLine);
      identityGroup.appendChild(ssnLine);
      identityGroup.appendChild(toggleButton);
      identityGroup.appendChild(identityMessage);

      card.appendChild(identityGroup);
    } else {
      addGroup(card, "Sensitive Identifiers", [
        ["Identification Number", "Not provided"],
        ["Social Security Number", "Not provided"]
      ]);
    }


    addGroup(card, "Employment Information", [
      ["Employment Types", intake.employmentTypes]
    ]);

    addGroup(card, "Income Information", [
      ["Income Sources", intake.incomeSources]
    ]);

    addGroup(card, "Family Information", [
      ["Family Information", intake.familyInformation]
    ]);

    addGroup(card, "Business Information", [
      ["Business Information", intake.businessInformation]
    ]);

    addGroup(card, "Tax Services", [
      ["Services Needed", intake.servicesNeeded]
    ]);

    addGroup(card, "Additional Notes", [
      ["Client Notes", intake.additionalNotes]
    ]);

    // Sprint 2R.4D — Secure Tax Intake PDF download.
    if (intake.id && adminAuditState.accessEnabled) {
      const downloadButton =
        document.createElement("button");

      downloadButton.type = "button";
      downloadButton.className =
        "admin-action-button";

      downloadButton.textContent =
        "Download Tax Intake PDF";

      downloadButton.addEventListener(
        "click",
        async function () {
          const clientId =
            adminDirectoryState.selectedClientId;

          if (!clientId || downloadButton.disabled) {
            return;
          }

          downloadButton.disabled = true;
          downloadButton.textContent =
            "Preparing PDF...";

          try {
            await downloadAdminTaxIntakePdf(
              clientId,
              intake.id,
              intake.taxYear
            );

            downloadButton.textContent =
              "Download Tax Intake PDF";
          } catch (error) {
            console.error(
              "Tax Intake PDF download failed."
            );

            const message = getAdminElement(
              "adminFullTaxIntakeMessage"
            );

            if (
              message &&
              adminDirectoryState.selectedClientId ===
                clientId
            ) {
              message.textContent =
                error.message ||
                "The Tax Intake PDF could not be downloaded.";
            }

            downloadButton.textContent =
              "Download Tax Intake PDF";
          } finally {
            downloadButton.disabled = false;
          }
        }
      );

      card.appendChild(downloadButton);
    }

    target.appendChild(card);
  });
}

function renderAdminDocumentSummary(documentSummary) {
  const target = getAdminElement(
    "adminDocumentSummary"
  );

  clearAdminChildren(target);

  if (!target) {
    return;
  }

  const availableSummaries = Array.isArray(documentSummary)
    ? documentSummary.filter((summary) => {
        return summary.totalMetadataRecords > 0;
      })
    : [];

  if (availableSummaries.length === 0) {
    const emptyMessage = document.createElement("p");

    emptyMessage.className = "admin-summary-empty";
    emptyMessage.textContent =
      "No document metadata status is available.";

    target.appendChild(emptyMessage);
    return;
  }

  availableSummaries.forEach((summary) => {
    const card = document.createElement("article");
    const heading = document.createElement("h5");
    const total = document.createElement("p");
    const statusList = document.createElement("ul");

    card.className = "admin-summary-status-card";
    heading.textContent = `Tax Year ${summary.taxYear}`;

    total.textContent =
      `Total metadata records: ${
        summary.totalMetadataRecords
      }`;

    statusList.className = "admin-document-status-list";

    const statuses = Array.isArray(summary.statuses)
      ? summary.statuses
      : [];

    statuses.forEach((status) => {
      const item = document.createElement("li");

      item.textContent =
        `${formatAdminStatus(status.uploadStatus)} / ` +
        `${formatAdminStatus(status.reviewStatus)}: ` +
        `${status.count}`;

      statusList.appendChild(item);
    });

    card.appendChild(heading);
    card.appendChild(total);
    card.appendChild(statusList);
    target.appendChild(card);
  });
}

function showAdminAppointmentMessage(
  message,
  state = ""
) {
  const target = getAdminElement(
    "adminAppointmentMessage"
  );

  if (!target) {
    return;
  }

  target.textContent = message;

  target.classList.remove(
    "success",
    "error"
  );

  if (state) {
    target.classList.add(state);
  }
}

function showAdminDocumentReviewMessage(
  message,
  state = ""
) {
  const target = getAdminElement(
    "adminDocumentReviewMessage"
  );

  if (!target) {
    return;
  }

  target.textContent = message;
  target.classList.remove(
    "success",
    "error"
  );

  if (state) {
    target.classList.add(state);
  }
}

function getAllowedAppointmentStatuses(
  currentStatus
) {
  const transitions = {
    requested: [
      "confirmed",
      "cancelled"
    ],

    confirmed: [
      "completed",
      "cancelled"
    ],

    completed: [],

    cancelled: []
  };

  return transitions[currentStatus] || [];
}

function getAllowedReviewStatuses(
  currentStatus
) {
  const transitions = {
    not_reviewed: [
      "under_review"
    ],

    under_review: [
      "accepted",
      "rejected"
    ],

    rejected: [
      "under_review"
    ],

    accepted: [
      "under_review"
    ]
  };

  return transitions[currentStatus] || [];
}

async function downloadAdminDocument(
  clientId,
  documentRecord
) {
  const token = getStoredAdminToken();

  if (!token) {
    handleAdminAuthorizationFailure(401);
    return;
  }

  try {
    const response = await fetch(
      `/api/admin/clients/${
        encodeURIComponent(clientId)
      }/documents/${
        encodeURIComponent(documentRecord.id)
      }/download`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    );

    if (
      response.status === 401 ||
      response.status === 403
    ) {
      handleAdminAuthorizationFailure(
        response.status
      );

      return;
    }

    if (!response.ok) {
      throw new Error(
        "The document could not be retrieved."
      );
    }

    const blob = await response.blob();
    const objectUrl =
      URL.createObjectURL(blob);

    const temporaryLink =
      document.createElement("a");

    temporaryLink.href = objectUrl;
    temporaryLink.download =
      documentRecord.originalFileName ||
      "client-document";

    document.body.appendChild(
      temporaryLink
    );

    temporaryLink.click();
    temporaryLink.remove();

    URL.revokeObjectURL(objectUrl);
  } catch (error) {
    showAdminDocumentReviewMessage(
      error.message ||
        "The document could not be retrieved.",
      "error"
    );
  }
}

async function updateAdminDocumentReviewStatus(
  clientId,
  documentId,
  reviewStatus
) {
  try {
    await sendProtectedAdminJson(
      `/api/admin/clients/${
        encodeURIComponent(clientId)
      }/documents/${
        encodeURIComponent(documentId)
      }/review-status`,
      "PATCH",
      {
        reviewStatus
      }
    );

    showAdminDocumentReviewMessage(
      "Document review status updated.",
      "success"
    );

    await loadAdminClientDocuments(
      clientId
    );

    await loadAdminClientSummary(
      clientId
    );
  } catch (error) {
    showAdminDocumentReviewMessage(
      error.message ||
        "The review status could not be updated.",
      "error"
    );
  }
}

function createAdminDocumentReviewCard(
  clientId,
  documentRecord
) {
  const card =
    document.createElement("article");

  card.className =
    "admin-summary-status-card admin-document-review-card";

  const heading =
    document.createElement("h5");

  heading.textContent =
    documentRecord.categoryTitle ||
    "Client Document";

  const fileName =
    createAdminDetailLine(
      "File",
      documentRecord.originalFileName
    );

  const taxYear =
    createAdminDetailLine(
      "Tax year",
      String(documentRecord.taxYear)
    );

  const fileType =
    createAdminDetailLine(
      "Type",
      documentRecord.mimeType
    );

  const fileSize =
    createAdminDetailLine(
      "Size",
      `${documentRecord.sizeBytes} bytes`
    );

  const uploaded =
    createAdminDetailLine(
      "Uploaded",
      formatAdminDate(
        documentRecord.uploadedAt
      )
    );

  const review =
    createAdminDetailLine(
      "Review status",
      formatAdminStatus(
        documentRecord.reviewStatus
      )
    );

  const actions =
    document.createElement("div");

  actions.className =
    "admin-document-review-actions";

  const downloadButton =
    document.createElement("button");

  downloadButton.type = "button";
  downloadButton.className =
    "btn secondary-btn";

  downloadButton.textContent =
    "Download Securely";

  downloadButton.addEventListener(
    "click",
    function () {
      downloadAdminDocument(
        clientId,
        documentRecord
      );
    }
  );

  actions.appendChild(downloadButton);

  const allowedStatuses =
    getAllowedReviewStatuses(
      documentRecord.reviewStatus
    );

  if (allowedStatuses.length > 0) {
    const statusSelect =
      document.createElement("select");

    const placeholder =
      document.createElement("option");

    placeholder.value = "";
    placeholder.textContent =
      "Select next review status";

    statusSelect.appendChild(
      placeholder
    );

    allowedStatuses.forEach(
      (status) => {
        const option =
          document.createElement("option");

        option.value = status;
        option.textContent =
          formatAdminStatus(status);

        statusSelect.appendChild(
          option
        );
      }
    );

    const updateButton =
      document.createElement("button");

    updateButton.type = "button";
    updateButton.className =
      "btn primary-btn";

    updateButton.textContent =
      "Update Review Status";

    updateButton.addEventListener(
      "click",
      function () {
        if (!statusSelect.value) {
          showAdminDocumentReviewMessage(
            "Select an allowed review status first.",
            "error"
          );

          return;
        }

        updateAdminDocumentReviewStatus(
          clientId,
          documentRecord.id,
          statusSelect.value
        );
      }
    );

    actions.appendChild(statusSelect);
    actions.appendChild(updateButton);
  }

  card.appendChild(heading);
  card.appendChild(fileName);
  card.appendChild(taxYear);
  card.appendChild(fileType);
  card.appendChild(fileSize);
  card.appendChild(uploaded);
  card.appendChild(review);
  card.appendChild(actions);

  return card;
}

function createAdminPortalMessageCard(
  portalMessage
) {
  const card =
    document.createElement("article");

  const sender =
    document.createElement("strong");

  const messageText =
    document.createElement("p");

  const timestamp =
    document.createElement("span");

  const sentByClient =
    portalMessage.senderRole ===
    "client";

  card.className =
    "portal-message-card";

  card.classList.add(
    sentByClient
      ? "client-message"
      : "admin-message"
  );

  sender.textContent =
    sentByClient
      ? "Client"
      : "Mega Financial";

  messageText.textContent =
    portalMessage.messageText ||
    "";

  timestamp.className =
    "dashboard-note";

  timestamp.textContent =
    formatAdminDateTime(
      portalMessage.createdAt
    );

  card.appendChild(sender);
  card.appendChild(messageText);
  card.appendChild(timestamp);

  return card;
}

function renderAdminClientMessages(
  messages
) {
  const target = getAdminElement(
    "adminMessageList"
  );

  if (!target) {
    return;
  }

  clearAdminChildren(target);

  if (
    !Array.isArray(messages) ||
    messages.length === 0
  ) {
    const emptyState =
      document.createElement("p");

    emptyState.className =
      "portal-message-empty";

    emptyState.textContent =
      "No secure messages for this client yet.";

    target.appendChild(
      emptyState
    );

    showAdminMessageCenterStatus(
      "No secure messages for this client."
    );

    return;
  }

  messages.forEach(
    (portalMessage) => {
      target.appendChild(
        createAdminPortalMessageCard(
          portalMessage
        )
      );
    }
  );

  target.scrollTop =
    target.scrollHeight;

  showAdminMessageCenterStatus(
    `${messages.length} recent secure message${
      messages.length === 1
        ? ""
        : "s"
    } loaded.`,
    "success"
  );
}

async function loadAdminClientMessages(
  clientId
) {
  const target = getAdminElement(
    "adminMessageList"
  );

  clearAdminChildren(target);

  showAdminMessageCenterStatus(
    "Loading secure client messages..."
  );

  try {
    const data =
      await fetchProtectedAdminJson(
        `/api/admin/clients/${
          encodeURIComponent(clientId)
        }/messages?limit=${
          adminMessageState.limit
        }`
      );

    renderAdminClientMessages(
      data.messages
    );
  } catch (error) {
    showAdminMessageCenterStatus(
      error.message ||
        "Secure client messages could not be loaded.",
      "error"
    );
  }
}

async function sendAdminClientMessage(
  clientId,
  messageText
) {
  try {
    const data =
      await sendProtectedAdminJson(
        `/api/admin/clients/${
          encodeURIComponent(clientId)
        }/messages`,
        "POST",
        {
          messageText
        }
      );

    showAdminMessageCenterStatus(
      data.message ||
        "The secure client message was sent.",
      "success"
    );

    await loadAdminClientMessages(
      clientId
    );

    return true;
  } catch (error) {
    showAdminMessageCenterStatus(
      error.message ||
        "The secure client message could not be sent.",
      "error"
    );

    return false;
  }
}

async function updateAdminAppointmentStatus(
  clientId,
  appointmentId,
  status
) {
  try {
    await sendProtectedAdminJson(
      `/api/admin/clients/${
        encodeURIComponent(clientId)
      }/appointments/${
        encodeURIComponent(appointmentId)
      }/status`,
      "PATCH",
      {
        status
      }
    );

    showAdminAppointmentMessage(
      "Appointment status updated.",
      "success"
    );

    await loadAdminClientAppointments(
      clientId
    );
  } catch (error) {
    showAdminAppointmentMessage(
      error.message ||
        "The appointment status could not be updated.",
      "error"
    );
  }
}

function createAdminAppointmentCard(
  clientId,
  appointment
) {
  const card =
    document.createElement("article");

  card.className =
    "admin-summary-status-card admin-appointment-card";

  const heading =
    document.createElement("h5");

  heading.textContent =
    appointment.serviceType ||
    "Client Appointment";

  const appointmentStart =
    createAdminDetailLine(
      "Scheduled",
      formatAdminDateTime(
        appointment.appointmentStart
      )
    );

  const platform =
    createAdminDetailLine(
      "Consultation platform",
      appointment.platformType ||
        "Not available"
    );

  const duration =
    createAdminDetailLine(
      "Duration",
      Number.isFinite(
        Number(
          appointment.durationMinutes
        )
      )
        ? `${
            appointment.durationMinutes
          } minutes`
        : "Not available"
    );

  const status =
    createAdminDetailLine(
      "Status",
      formatAdminStatus(
        appointment.status
      )
    );

  card.appendChild(heading);
  card.appendChild(appointmentStart);
  card.appendChild(platform);
  card.appendChild(duration);
  card.appendChild(status);

  if (appointment.clientNotes) {
    card.appendChild(
      createAdminDetailLine(
        "Client notes",
        appointment.clientNotes
      )
    );
  }

  if (appointment.cancellationReason) {
    card.appendChild(
      createAdminDetailLine(
        "Cancellation reason",
        appointment.cancellationReason
      )
    );
  }

  if (appointment.confirmedAt) {
    card.appendChild(
      createAdminDetailLine(
        "Confirmed",
        formatAdminDateTime(
          appointment.confirmedAt
        )
      )
    );
  }

  if (appointment.completedAt) {
    card.appendChild(
      createAdminDetailLine(
        "Completed",
        formatAdminDateTime(
          appointment.completedAt
        )
      )
    );
  }

  if (appointment.cancelledAt) {
    card.appendChild(
      createAdminDetailLine(
        "Cancelled",
        formatAdminDateTime(
          appointment.cancelledAt
        )
      )
    );
  }

  const allowedStatuses =
    getAllowedAppointmentStatuses(
      appointment.status
    );

  if (allowedStatuses.length > 0) {
    const actions =
      document.createElement("div");

    actions.className =
      "admin-appointment-actions";

    const statusSelect =
      document.createElement("select");

    const placeholder =
      document.createElement("option");

    placeholder.value = "";
    placeholder.textContent =
      "Select next appointment status";

    statusSelect.appendChild(
      placeholder
    );

    allowedStatuses.forEach(
      (allowedStatus) => {
        const option =
          document.createElement("option");

        option.value =
          allowedStatus;

        option.textContent =
          formatAdminStatus(
            allowedStatus
          );

        statusSelect.appendChild(
          option
        );
      }
    );

    const updateButton =
      document.createElement("button");

    updateButton.type = "button";

    updateButton.className =
      "btn primary-btn";

    updateButton.textContent =
      "Update Appointment";

    updateButton.addEventListener(
      "click",
      async function () {
        if (!statusSelect.value) {
          showAdminAppointmentMessage(
            "Select an allowed appointment status first.",
            "error"
          );

          return;
        }

        updateButton.disabled = true;
        statusSelect.disabled = true;

        try {
          await updateAdminAppointmentStatus(
            clientId,
            appointment.id,
            statusSelect.value
          );
        } finally {
          updateButton.disabled = false;
          statusSelect.disabled = false;
        }
      }
    );

    actions.appendChild(
      statusSelect
    );

    actions.appendChild(
      updateButton
    );

    card.appendChild(actions);
  } else {
    const terminalStatus =
      document.createElement("p");

    terminalStatus.className =
      "admin-appointment-terminal";

    terminalStatus.textContent =
      `${formatAdminStatus(
        appointment.status
      )} appointments do not have another authorized status transition.`;

    card.appendChild(
      terminalStatus
    );
  }

  return card;
}

async function loadAdminClientAppointments(
  clientId
) {
  const target = getAdminElement(
    "adminAppointmentList"
  );

  clearAdminChildren(target);

  showAdminAppointmentMessage(
    "Loading authorized client appointments..."
  );

  try {
    const data =
      await fetchProtectedAdminJson(
        `/api/admin/clients/${
          encodeURIComponent(clientId)
        }/appointments`
      );

    if (
      !Array.isArray(
        data.appointments
      ) ||
      data.appointments.length === 0
    ) {
      showAdminAppointmentMessage(
        "No appointments are currently available for this client."
      );

      return;
    }

    data.appointments.forEach(
      (appointment) => {
        target.appendChild(
          createAdminAppointmentCard(
            clientId,
            appointment
          )
        );
      }
    );

    showAdminAppointmentMessage(
      `${data.appointments.length} appointment${
        data.appointments.length === 1
          ? ""
          : "s"
      } available for authorized management.`,
      "success"
    );
  } catch (error) {
    showAdminAppointmentMessage(
      error.message ||
        "The client appointment list could not be loaded.",
      "error"
    );
  }
}

async function loadAdminClientDocuments(
  clientId
) {
  const target = getAdminElement(
    "adminDocumentReviewList"
  );

  clearAdminChildren(target);

  showAdminDocumentReviewMessage(
    "Loading authorized document review..."
  );

  try {
    const data =
      await fetchProtectedAdminJson(
        `/api/admin/clients/${
          encodeURIComponent(clientId)
        }/documents`
      );

    if (
      !Array.isArray(data.documents) ||
      data.documents.length === 0
    ) {
      showAdminDocumentReviewMessage(
        "No stored documents are currently available for this client."
      );

      return;
    }

    data.documents.forEach(
      (documentRecord) => {
        target.appendChild(
          createAdminDocumentReviewCard(
            clientId,
            documentRecord
          )
        );
      }
    );

    showAdminDocumentReviewMessage(
      `${data.documents.length} stored document${
        data.documents.length === 1
          ? ""
          : "s"
      } available for authorized review.`,
      "success"
    );
  } catch (error) {
    showAdminDocumentReviewMessage(
      error.message ||
        "The document review list could not be loaded.",
      "error"
    );
  }
}

function displayAdminClientSummary(data) {
  const summaryContent = getAdminElement(
    "adminClientSummaryContent"
  );

  const client = data.client || {};

  setAdminText(
    "adminSummaryClientName",
    client.fullName || "Name unavailable"
  );

  setAdminText(
    "adminSummaryClientEmail",
    client.email || "Email unavailable"
  );

  setAdminText(
    "adminSummaryEmailVerified",
    formatAdminVerificationStatus(
      client.isEmailVerified
    )
  );

  setAdminText(
    "adminSummaryTwoFactor",
    formatAdminBooleanStatus(
      client.twoFactorEnabled
    )
  );

  setAdminText(
    "adminSummaryCreatedAt",
    formatAdminDate(client.createdAt)
  );

  setAdminText(
    "adminSummaryUpdatedAt",
    formatAdminDate(client.updatedAt)
  );

  renderAdminIntakeSummary(data.intakeSummary);
  renderAdminDocumentSummary(data.documentSummary);

  if (summaryContent) {
    summaryContent.hidden = false;
  }

  showAdminSummaryMessage(
    "Authorized client workflow summary loaded.",
    "success"
  );
}

/**
 * Sprint 2R.2D
 * Load complete Tax Intake information for the
 * selected client, Executive Administrator only.
 */
async function loadAdminFullTaxIntakes(clientId) {
  const section = getAdminElement(
    "adminFullTaxIntakeSection"
  );

  const content = getAdminElement(
    "adminFullTaxIntakeContent"
  );

  const message = getAdminElement(
    "adminFullTaxIntakeMessage"
  );

  if (!section || !content || !message) {
    return;
  }

  // Clear confidential data from any previous selection.
  clearAdminChildren(content);
  section.hidden = true;

  // The server independently enforces this restriction.
  if (!adminAuditState.accessEnabled || !clientId) {
    return;
  }

  section.hidden = false;
  message.textContent =
    "Loading complete Tax Intake information...";

  try {
    const result = await fetchProtectedAdminJson(
      `/api/admin/clients/${
        encodeURIComponent(clientId)
      }/tax-intakes`
    );

    // Ignore responses from an outdated client selection.
    if (
      adminDirectoryState.selectedClientId !== clientId ||
      !adminAuditState.accessEnabled
    ) {
      return;
    }

    if (!result.success) {
      throw new Error(
        "Tax Intake retrieval was unsuccessful."
      );
    }

    renderAdminFullTaxIntakes(result.intakes);
  } catch (error) {
    // Do not show errors from an outdated selection.
    if (
      adminDirectoryState.selectedClientId !== clientId
    ) {
      return;
    }

    clearAdminChildren(content);

    message.textContent =
      error.message ||
      "Complete Tax Intake information could not be loaded.";
  }
}

async function loadAdminClientSummary(clientId) {
  if (!clientId) {
    return;
  }

  adminDirectoryState.selectedClientId = clientId;

  // Sprint 2R.2D — Clear previously selected intake data.
  const fullIntakeSection = getAdminElement(
    "adminFullTaxIntakeSection"
  );

  clearAdminChildren(
    getAdminElement("adminFullTaxIntakeContent")
  );

  if (fullIntakeSection) {
    fullIntakeSection.hidden = true;
  }


  showAdminSummaryMessage(
    "Loading the selected client summary..."
  );

  try {
    const data = await fetchProtectedAdminJson(
      `/api/admin/clients/${
        encodeURIComponent(clientId)
      }/summary`
    );

    // Ignore a response if the selected client changed
    // while the summary request was pending.
    if (adminDirectoryState.selectedClientId !== clientId) {
      return;
    }

    displayAdminClientSummary(data);

    // Sprint 2R.2D — Load complete Tax Intake details.
    if (adminDirectoryState.selectedClientId === clientId) {
      await loadAdminFullTaxIntakes(clientId);
    }

    await loadAdminClientMessages(
      clientId
    );


    await loadAdminClientDocuments(
      clientId
    );

    await loadAdminClientDirectory(
      adminDirectoryState.page
    );
  } catch (error) {
    const summaryContent = getAdminElement(
      "adminClientSummaryContent"
    );

    if (summaryContent) {
      summaryContent.hidden = true;
    }

    showAdminSummaryMessage(
      error.message ||
        "The client summary could not be loaded.",
      "error"
    );
  }
}

/**
 * Sprint 2R.3B
 * Clear confidential intake details and the selected
 * client's protected workflow when search is reset.
 */
function clearAdminSelectedClientWorkflow() {
  const summaryContent = getAdminElement(
    "adminClientSummaryContent"
  );

  const fullIntakeSection = getAdminElement(
    "adminFullTaxIntakeSection"
  );

  if (summaryContent) {
    summaryContent.hidden = true;
  }

  if (fullIntakeSection) {
    fullIntakeSection.hidden = true;
  }

  clearAdminChildren(
    getAdminElement("adminIntakeSummary")
  );

  clearAdminChildren(
    getAdminElement("adminDocumentSummary")
  );

  clearAdminChildren(
    getAdminElement("adminFullTaxIntakeContent")
  );

  setAdminText(
    "adminFullTaxIntakeMessage",
    "Select a client to load their Tax Intake information."
  );

  showAdminSummaryMessage(
    "No client selected. Search for a client to view their protected workflow."
  );
}

function setupAdminDirectoryControls() {
  const searchForm = getAdminElement(
    "adminClientSearchForm"
  );

  const searchInput = getAdminElement(
    "adminClientSearch"
  );

  const clearButton = getAdminElement(
    "adminClientSearchClear"
  );

  const previousButton = getAdminElement(
    "adminPreviousPage"
  );

  const nextButton = getAdminElement(
    "adminNextPage"
  );

    if (searchForm && searchInput) {
    searchForm.addEventListener("submit", function (event) {
      event.preventDefault();

      const searchTerm =
        searchInput.value.trim().slice(0, 100);

      if (!searchTerm) {
        adminDirectoryState.search = "";
        adminDirectoryState.selectedClientId = null;

        clearAdminSelectedClientWorkflow();

        const directoryTarget = getAdminElement(
          "adminClientDirectory"
        );

        clearAdminChildren(directoryTarget);
        updateAdminPagination(null);

        showAdminDirectoryMessage(
          "Please enter a client's first name, last name, or email address."
        );

        searchInput.focus();
        return;
      }

      adminDirectoryState.search = searchTerm;
      adminDirectoryState.selectedClientId = null;
      // Sprint 2R.3B — Clear previous client information.
      clearAdminSelectedClientWorkflow();

      loadAdminClientDirectory(1);
    });
  }

    if (clearButton && searchInput) {
    clearButton.addEventListener("click", function () {
      searchInput.value = "";

      adminDirectoryState.search = "";
      adminDirectoryState.selectedClientId = null;

      // Sprint 2R.3B — Clear all selected client information.
      clearAdminSelectedClientWorkflow();

        adminDirectoryState.page = 1;

        const directoryTarget = getAdminElement(
          "adminClientDirectory"
        );

        clearAdminChildren(directoryTarget);
        updateAdminPagination(null);

        showAdminDirectoryMessage(
          "Search for a client using their first name, last name, or email address."
        );

        searchInput.focus();
      });
    }

  if (previousButton) {
    previousButton.addEventListener("click", function () {
      const pagination = adminDirectoryState.pagination;

      if (!pagination?.hasPreviousPage) {
        return;
      }

      loadAdminClientDirectory(
        Math.max(1, pagination.page - 1)
      );
    });
  }

  if (nextButton) {
    nextButton.addEventListener("click", function () {
      const pagination = adminDirectoryState.pagination;

      if (!pagination?.hasNextPage) {
        return;
      }

      loadAdminClientDirectory(
        pagination.page + 1
      );
    });
  }
}

function createAdminNotificationCard(
  notification
) {
  const card =
    document.createElement("article");

  const message =
    document.createElement("p");

  const timestamp =
    document.createElement("span");

  card.className =
    "portal-notification-card";

  if (!notification.isRead) {
    card.classList.add("unread");
  }

  message.textContent =
    notification.message ||
    "Administrator notification";

  timestamp.className =
    "dashboard-note";

  timestamp.textContent =
    formatAdminDateTime(
      notification.createdAt
    );

  card.appendChild(message);
  card.appendChild(timestamp);

  if (
    !notification.isRead &&
    notification.id
  ) {
    const readButton =
      document.createElement("button");

    readButton.type = "button";

    readButton.className =
      "btn secondary-btn portal-notification-read-btn";

    readButton.textContent =
      "Mark Read";

    readButton.addEventListener(
      "click",
      async function () {
        readButton.disabled = true;

        try {
          await markAdminNotificationRead(
            notification.id
          );
        } finally {
          readButton.disabled = false;
        }
      }
    );

    card.appendChild(readButton);
  }

  return card;
}

async function loadAdminNotifications() {
  const target = getAdminElement(
    "adminNotificationList"
  );

  if (!target) {
    return;
  }

  clearAdminChildren(target);

  try {
    const data =
      await fetchProtectedAdminJson(
        "/api/notifications/me?limit=20"
      );

    if (
      !Array.isArray(
        data.notifications
      ) ||
      data.notifications.length === 0
    ) {
      const emptyState =
        document.createElement("p");

      emptyState.className =
        "portal-message-empty";

      emptyState.textContent =
        "No administrator notifications yet.";

      target.appendChild(
        emptyState
      );

      showAdminNotificationMessage(
        "No unread administrator notifications.",
        "success"
      );

      return;
    }

    data.notifications.forEach(
      (notification) => {
        target.appendChild(
          createAdminNotificationCard(
            notification
          )
        );
      }
    );

    showAdminNotificationMessage(
      `${data.unreadCount || 0} unread notification${
        data.unreadCount === 1
          ? ""
          : "s"
      }.`,
      "success"
    );
  } catch (error) {
    showAdminNotificationMessage(
      error.message ||
        "Administrator notifications could not be loaded.",
      "error"
    );
  }
}

async function markAdminNotificationRead(
  notificationId
) {
  try {
    await sendProtectedAdminJson(
      `/api/notifications/${
        encodeURIComponent(
          notificationId
        )
      }/read`,
      "PATCH",
      {}
    );

    await loadAdminNotifications();
  } catch (error) {
    showAdminNotificationMessage(
      error.message ||
        "The notification could not be updated.",
      "error"
    );
  }
}

function setupAdminMessageControls() {
  const form = getAdminElement(
    "adminMessageForm"
  );

  const messageText =
    getAdminElement(
      "adminMessageText"
    );

  const messageCount =
    getAdminElement(
      "adminMessageCount"
    );

  const submitButton =
    getAdminElement(
      "adminMessageSubmit"
    );

  if (!form || !messageText) {
    return;
  }

  function updateAdminMessageCount() {
    if (!messageCount) {
      return;
    }

    messageCount.textContent =
      `${messageText.value.length} / 2000 characters`;
  }

  messageText.addEventListener(
    "input",
    updateAdminMessageCount
  );

  form.addEventListener(
    "submit",
    async function (event) {
      event.preventDefault();

      const clientId =
        adminDirectoryState.selectedClientId;

      if (!clientId) {
        showAdminMessageCenterStatus(
          "Select a client before sending a secure message.",
          "error"
        );

        return;
      }

      const normalizedMessage =
        messageText.value.trim();

      if (
        !normalizedMessage ||
        normalizedMessage.length > 2000
      ) {
        showAdminMessageCenterStatus(
          "Message text must contain between 1 and 2000 characters.",
          "error"
        );

        return;
      }

      if (submitButton) {
        submitButton.disabled = true;
        submitButton.textContent =
          "Sending...";
      }

      try {
        const sent =
          await sendAdminClientMessage(
            clientId,
            normalizedMessage
          );

        if (sent) {
          messageText.value = "";
          updateAdminMessageCount();
        }
      } finally {
        if (submitButton) {
          submitButton.disabled =
            false;

          submitButton.textContent =
            "Send Secure Message";
        }
      }
    }
  );

  updateAdminMessageCount();
}

function setupAdminAuditControls() {
  const auditButton =
    getAdminElement(
      "adminAuditActivityButton"
    );

  const section =
    getAdminElement(
      "adminAuditActivitySection"
    );

  const previousButton =
    getAdminElement(
      "adminAuditPreviousPage"
    );

  const nextButton =
    getAdminElement(
      "adminAuditNextPage"
    );

  if (auditButton) {
    auditButton.addEventListener(
      "click",
      async function () {
        if (
          !adminAuditState.accessEnabled
        ) {
          return;
        }

        if (section) {
          section.hidden = false;

          section.scrollIntoView({
            behavior: "smooth",
            block: "start"
          });
        }

        await loadAdminAuditActivity(1);
      }
    );
  }

  if (previousButton) {
    previousButton.addEventListener(
      "click",
      async function () {
        const pagination =
          adminAuditState.pagination;

        if (
          !pagination?.hasPreviousPage
        ) {
          return;
        }

        await loadAdminAuditActivity(
          Math.max(
            1,
            pagination.page - 1
          )
        );
      }
    );
  }

  if (nextButton) {
    nextButton.addEventListener(
      "click",
      async function () {
        const pagination =
          adminAuditState.pagination;

        if (
          !pagination?.hasNextPage
        ) {
          return;
        }

        await loadAdminAuditActivity(
          pagination.page + 1
        );
      }
    );
  }
}


function setupAdminLogoutButton() {
  const logoutButton = document.getElementById(
    "adminLogoutBtn"
  );

  if (!logoutButton) {
    return;
  }

  logoutButton.addEventListener("click", function () {
    clearAdminSession();
    redirectAdminToLogin();
  });
}

async function verifyAdminSession() {
  if (!isAdminProtectedPage()) {
    return;
  }

  const token = getStoredAdminToken();

  if (!token) {
    handleAdminAuthorizationFailure(401);
    return;
  }

  showAdminAccessMessage(
    "Confirming your protected administrator session..."
  );

  let response;

  try {
    response = await fetch("/api/admin/me", {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`
      }
    });
  } catch (error) {
    showAdminAccessMessage(
      "The Mega Financial server could not be reached. " +
        "Your administrator session has been preserved. " +
        "Please try again when the service is available.",
      "error"
    );

    return;
  }

  if (
    response.status === 401 ||
    response.status === 403
  ) {
    handleAdminAuthorizationFailure(
      response.status
    );

    return;
  }

  if (!response.ok) {
    showAdminAccessMessage(
      "Administrator verification is temporarily unavailable. " +
        "Your stored session has been preserved.",
      "error"
    );

    return;
  }

  let data;

  try {
    data = await response.json();
  } catch (error) {
    showAdminAccessMessage(
      "The administrator service returned an unreadable response. " +
        "Your stored session has been preserved.",
      "error"
    );

    return;
  }

  if (!data || !data.admin) {
    showAdminAccessMessage(
      "Administrator verification could not be completed. " +
        "Your stored session has been preserved.",
      "error"
    );

    return;
  }

  displayAdminIdentity(data.admin);

  configureAdminAuditAccess(
    data.admin
  );

  showAdminAccessMessage(
    "Administrator session confirmed. Protected client workflow access is active.",
    "success"
  );

    // Sprint 2Q.S2 - Search-first administrator client directory.
  // Do not automatically retrieve all clients on dashboard login.
  const directoryTarget = getAdminElement(
    "adminClientDirectory"
  );

  clearAdminChildren(directoryTarget);
  updateAdminPagination(null);

  showAdminDirectoryMessage(
    "Search for a client using their first name, last name, or email address."
  );

  await loadAdminNotifications();
}


/* Sprint 2O — Review Documents navigation */
document
  .getElementById("adminReviewDocumentsButton")
  ?.addEventListener("click", (event) => {
    event.preventDefault();

    const reviewSection = document.getElementById(
      "adminDocumentReviewSection"
    );

    const selectedClientContent = document.getElementById(
      "adminClientSummaryContent"
    );

    if (
      !reviewSection ||
      !selectedClientContent ||
      selectedClientContent.hidden
    ) {
      document
        .getElementById("adminClientSummaryMessage")
        ?.scrollIntoView({
          behavior: "smooth",
          block: "start"
        });

      return;
    }

    reviewSection.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
  });


setupAdminLogoutButton();
setupAdminDirectoryControls();
setupAdminMessageControls();
setupAdminAuditControls();
verifyAdminSession();

window.megaFinancialAdminGuard = {
  getStoredAdminToken,
  clearAdminSession,
  verifyAdminSession,
  loadAdminClientDirectory,
  loadAdminClientSummary,
  loadAdminClientAppointments,
  loadAdminClientMessages,
  loadAdminNotifications,
  loadAdminAuditActivity
};
