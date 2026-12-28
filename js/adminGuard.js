const adminProtectedPages = [
  "admin-dashboard.html"
];

const adminDirectoryState = {
  page: 1,
  limit: 10,
  search: "",
  pagination: null,
  directory: "active",
  selectedClientId: null,
  selectionVersion: 0,
  requestVersion: 0
};

const adminAccountManagementState = {
  accessEnabled: false,
  pendingAction: null,
  requestInProgress: false
};

const adminClientAccountActions = Object.freeze({
  archive: {
    buttonLabel: "Delete Client File",
    heading: "Confirm Client File Removal",
    confirmLabel: "Confirm Removal",
    description:
      "This client file will be archived and removed from the active directory. No stored records or documents will be permanently deleted. Login eligibility will remain unchanged."
  },

  restore: {
    buttonLabel: "Restore Client File",
    heading: "Confirm Client File Restoration",
    confirmLabel: "Confirm Restoration",
    description:
      "This client file will be restored to the active directory. Login eligibility will remain unchanged."
  },

  block: {
    buttonLabel: "Block Login",
    heading: "Confirm Login Restriction",
    confirmLabel: "Confirm Block",
    description:
      "This client will be prevented from logging in, and previously issued authentication sessions will be invalidated. All client records will be preserved."
  },

  unblock: {
    buttonLabel: "Unblock Login",
    heading: "Confirm Login Restoration",
    confirmLabel: "Confirm Unblock",
    description:
      "This client will be permitted to log in again, subject to existing authentication requirements. Previously revoked sessions will remain invalid."
  }
});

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
  configureAdminAccountManagementAccess(null);
  resetAdminClientDirectory("active");

  showAdminAccountManagementFeedback("");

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

function updateAdminAuditPagination(pagination) {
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

    if (!pagination || pagination.totalPages === 0) {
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
    adminDirectoryState.requestVersion++;

    configureAdminAccountManagementAccess(null);
    resetAdminClientDirectory("active");

    showAdminAccountManagementFeedback("");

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

function updateAdminDirectoryControls() {
  const group = getAdminElement("adminClientDirectoryControls");
  const activeButton = getAdminElement("adminActiveClientsButton");
  const archivedButton = getAdminElement("adminArchivedClientsButton");

  const enabled = adminAccountManagementState.accessEnabled;
  const busy = adminAccountManagementState.requestInProgress;

  if (group) group.hidden = !enabled;

  for (const [button, directory] of [
    [activeButton, "active"],
    [archivedButton, "archived"]
  ]) {
    if (!button) continue;

    button.disabled = !enabled || busy;

    button.setAttribute(
      "aria-pressed",
      String(adminDirectoryState.directory === directory)
    );
  }
}

function configureAdminAccountManagementAccess(admin) {
  adminAccountManagementState.accessEnabled =
    admin?.role === "executive_admin";

  if (!adminAccountManagementState.accessEnabled) {
    dismissAdminAccountManagementConfirmation();

    if (adminDirectoryState.directory === "archived") {
      resetAdminClientDirectory("active");
    }
  }

  updateAdminDirectoryControls();
}

function getAdminDirectorySearchPrompt() {
  return adminDirectoryState.directory === "archived"
    ? "Search for an archived client using their name or email address."
    : "Search for an active client using their name or email address.";
}

function canManageAdminClientAccount(client) {
  return (
    adminAccountManagementState.accessEnabled &&
    typeof client?.isArchived === "boolean" &&
    typeof client?.isLoginBlocked === "boolean"
  );
}

function getAdminClientManagementActions(client) {
  if (
    !canManageAdminClientAccount(client) ||
    typeof client.id !== "string" ||
    !/^[0-9a-fA-F]{24}$/.test(client.id) ||
    typeof client.fullName !== "string" ||
    !client.fullName.trim() ||
    typeof client.email !== "string" ||
    !client.email.trim()
  ) {
    return [];
  }

  return [
    client.isArchived
      ? "restore"
      : "archive",

    client.isLoginBlocked
      ? "unblock"
      : "block"
  ];
}

function dismissAdminAccountManagementConfirmation(
  restoreFocus = false
) {
  const pending =
    adminAccountManagementState.pendingAction;

  if (!pending) {
    return;
  }

  adminAccountManagementState.pendingAction = null;

  pending.banner.remove();

  if (
    restoreFocus &&
    pending.trigger.isConnected
  ) {
    pending.trigger.focus();
  }
}

function showAdminAccountManagementFeedback(
  message = "",
  state = ""
) {
  const target = getAdminElement(
    "adminAccountManagementFeedback"
  );

  if (!target) {
    return;
  }

  target.textContent = message;

  target.className =
    "admin-directory-message" +
    (state ? ` ${state}` : "");

  target.hidden = !message;
}

function setAdminAccountManagementBusy(isBusy) {
  adminAccountManagementState.requestInProgress =
    isBusy;
      updateAdminDirectoryControls();

  document
    .querySelectorAll(
      "#adminClientDirectory .admin-client-management-actions button"
    )
    .forEach((button) => {
      button.disabled = isBusy;
    });
}

async function confirmAdminAccountManagementAction(pending) {
  if (
    !pending ||
    !adminAccountManagementState.accessEnabled ||
    adminAccountManagementState.requestInProgress ||
    adminAccountManagementState.pendingAction !== pending ||
    !pending.banner.isConnected ||
    typeof pending.clientId !== "string" ||
    !/^[0-9a-fA-F]{24}$/.test(pending.clientId) ||
    !Object.prototype.hasOwnProperty.call(
      adminClientAccountActions,
      pending.action
    )
  ) {
    return;
  }

  setAdminAccountManagementBusy(true);

  pending.confirmButton.disabled = true;
  pending.cancelButton.disabled = true;

  pending.confirmButton.textContent =
    "Processing...";

  showAdminAccountManagementFeedback(
    `Processing account management request for ${pending.fullName}...`
  );

  let feedback = "";
  let feedbackState = "error";

  try {
    const endpoint =
      `/api/admin/clients/${encodeURIComponent(
        pending.clientId
      )}/${pending.action}`;

    const data =
      await sendProtectedAdminJson(
        endpoint,
        "PATCH",
        {}
      );

    if (
      data?.success !== true ||
      typeof data.changed !== "boolean" ||
      data.client?.id !== pending.clientId ||
      typeof data.client.isArchived !== "boolean" ||
      typeof data.client.isLoginBlocked !== "boolean" ||
      (
        pending.action === "archive" &&
        !data.client.isArchived
      ) ||
      (
        pending.action === "restore" &&
        data.client.isArchived
      ) ||
      (
        pending.action === "block" &&
        !data.client.isLoginBlocked
      ) ||
      (
        pending.action === "unblock" &&
        data.client.isLoginBlocked
      )
    ) {
      throw new Error(
        "The server response could not confirm the requested account status."
      );
    }

    const message =
      typeof data.message === "string" &&
      data.message.trim()
        ? data.message
        : data.changed
          ? "Client account status updated."
          : "The client account is already in the requested state.";

    feedback =
      `${pending.fullName}: ${message}`;

    feedbackState = "success";

  } catch (error) {
    feedback =
      `${pending.fullName}: ${
        error.message ||
        "The administrative request could not be confirmed."
      } Review the current account status before retrying.`;

  } finally {
    if (
      adminAccountManagementState.pendingAction ===
      pending
    ) {
      dismissAdminAccountManagementConfirmation();
    }

    if (
      adminDirectoryState.selectedClientId === pending.clientId
    ) {
      clearAdminSelectedClientWorkflow();
    }

    try {
      if (
        adminAccountManagementState.accessEnabled &&
        adminDirectoryState.search
      ) {
        const refreshed =
          await loadAdminClientDirectory(
            adminDirectoryState.page
          );

        if (!refreshed) {
          feedback +=
            " If the current status is not visible, search for the client again.";
        }
      }
    } catch (refreshError) {
      feedback +=
        " The client directory could not be refreshed. Please search again.";

    } finally {
      setAdminAccountManagementBusy(false);
    }

    if (
      adminAccountManagementState.accessEnabled
    ) {
      showAdminAccountManagementFeedback(
        feedback,
        feedbackState
      );
    }
  }
}

function openAdminAccountManagementConfirmation(
  client,
  action,
  card,
  trigger
) {
  if (
    adminAccountManagementState.requestInProgress ||
    !getAdminClientManagementActions(client)
      .includes(action) ||
    !card.isConnected
  ) {
    return;
  }

  dismissAdminAccountManagementConfirmation();

  showAdminAccountManagementFeedback("");

  const configuration =
    adminClientAccountActions[action];

  const banner =
    document.createElement("section");

  banner.className =
    "admin-account-confirmation";

  banner.setAttribute(
    "aria-label",
    configuration.heading
  );

  const heading =
    document.createElement("h5");

  heading.textContent =
    configuration.heading;

  const clientName =
    createAdminDetailLine(
      "Client name",
      client.fullName
    );

  const clientEmail =
    createAdminDetailLine(
      "Email address",
      client.email
    );

  const description =
    document.createElement("p");

  description.className =
    "admin-account-confirmation-description";

  description.textContent =
    configuration.description;

  const buttonGroup =
    document.createElement("div");

  buttonGroup.className =
    "admin-account-confirmation-buttons";

  const cancelButton =
    document.createElement("button");

  cancelButton.type = "button";

  cancelButton.className =
    "btn secondary-btn";

  cancelButton.textContent = "Cancel";

  const confirmButton =
    document.createElement("button");

  confirmButton.type = "button";

  confirmButton.className =
    "btn primary-btn";

  confirmButton.textContent =
    configuration.confirmLabel;

  const pending = {
    clientId: client.id,
    fullName: client.fullName,
    email: client.email,
    action,

    expectedArchived:
      client.isArchived,

    expectedLoginBlocked:
      client.isLoginBlocked,

    banner,
    trigger,
    cancelButton,
    confirmButton
  };

  adminAccountManagementState.pendingAction =
    pending;

  cancelButton.addEventListener(
    "click",
    function () {
      if (
        adminAccountManagementState.pendingAction ===
        pending
      ) {
        dismissAdminAccountManagementConfirmation(true);
      }
    }
  );

  confirmButton.addEventListener(
    "click",
    function () {
      confirmAdminAccountManagementAction(pending);
    }
  );

  buttonGroup.appendChild(cancelButton);
  buttonGroup.appendChild(confirmButton);

  banner.appendChild(heading);
  banner.appendChild(clientName);
  banner.appendChild(clientEmail);
  banner.appendChild(description);
  banner.appendChild(buttonGroup);

  card.appendChild(banner);

  cancelButton.focus();
}

function createAdminClientManagementButtons(
  client,
  card
) {
  const actions =
    getAdminClientManagementActions(client);

  if (actions.length === 0) {
    return null;
  }

  const buttonGroup =
    document.createElement("div");

  buttonGroup.className =
    "admin-client-management-actions";

  actions.forEach((action) => {
    const button =
      document.createElement("button");

    button.type = "button";

    button.className =
      "btn secondary-btn";

    button.textContent =
      adminClientAccountActions[action].buttonLabel;

    button.disabled =
      adminAccountManagementState.requestInProgress;

    button.addEventListener(
      "click",
      function () {
        openAdminAccountManagementConfirmation(
          client,
          action,
          card,
          button
        );
      }
    );

    buttonGroup.appendChild(button);
  });

  return buttonGroup;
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

  if (canManageAdminClientAccount(client)) {
    const archiveStatus =
      document.createElement("span");

    archiveStatus.className = "admin-status-pill";

    archiveStatus.textContent = client.isArchived
      ? "File: Archived"
      : "File: Active";

    const loginStatus =
      document.createElement("span");

    loginStatus.className = "admin-status-pill";

    loginStatus.textContent = client.isLoginBlocked
      ? "Login: Blocked"
      : "Login: Permitted";

    statusGroup.appendChild(archiveStatus);
    statusGroup.appendChild(loginStatus);
  }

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

  const managementButtons =
    createAdminClientManagementButtons(
      client,
      card
    );

  if (managementButtons) {
    card.appendChild(managementButtons);
  }

  return card;
}

function renderAdminClientDirectory(clients) {
    dismissAdminAccountManagementConfirmation();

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
        ? `No ${adminDirectoryState.directory} clients matched the current search.`
        : getAdminDirectorySearchPrompt()
    );
    return;
  }

  clients.forEach((client) => {
    directoryTarget.appendChild(
      createAdminClientCard(client)
    );
  });

  showAdminDirectoryMessage(
    `${clients.length} ${adminDirectoryState.directory} client account${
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

  if (!pagination || pagination.totalPages === 0) {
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
  const requestVersion = ++adminDirectoryState.requestVersion;
  const search = adminDirectoryState.search;
  const directory = adminDirectoryState.directory;

  if (
    directory === "archived" &&
    !adminAccountManagementState.accessEnabled
  ) {
    return false;
  }

  dismissAdminAccountManagementConfirmation();
  clearAdminChildren(getAdminElement("adminClientDirectory"));

  adminDirectoryState.page = page;
  updateAdminPagination(null);

  if (!search) {
    showAdminDirectoryMessage(getAdminDirectorySearchPrompt());
    return true;
  }

  showAdminDirectoryMessage(
    `Loading the protected ${directory} client directory...`
  );

  const query = new URLSearchParams({
    page: String(page),
    limit: String(adminDirectoryState.limit),
    search,
    directory
  });

  const isCurrentRequest = () =>
    requestVersion === adminDirectoryState.requestVersion &&
    search === adminDirectoryState.search &&
    directory === adminDirectoryState.directory;

  try {
    const data = await fetchProtectedAdminJson(
      `/api/admin/clients?${query.toString()}`
    );

    if (!isCurrentRequest()) return false;

    if (
      data?.success !== true ||
      data.directory !== directory ||
      !Array.isArray(data.clients) ||
      (
        adminAccountManagementState.accessEnabled &&
        data.clients.some(client =>
          client?.isArchived !== (directory === "archived")
        )
      )
    ) {
      throw new Error(
        "The client directory returned an invalid response."
      );
    }

    const totalPages = data.pagination?.totalPages;

    if (
      page > 1 &&
      data.clients.length === 0 &&
      Number.isSafeInteger(totalPages) &&
      totalPages >= 0 &&
      totalPages < page
    ) {
      return await loadAdminClientDirectory(
        Math.max(1, totalPages)
      );
    }

    adminDirectoryState.page = data.pagination?.page || 1;

    renderAdminClientDirectory(data.clients);
    updateAdminPagination(data.pagination);

    return true;
  } catch (error) {
    if (!isCurrentRequest()) return false;

    clearAdminChildren(getAdminElement("adminClientDirectory"));
    updateAdminPagination(null);

    showAdminDirectoryMessage(
      error.message ||
        "The client directory could not be loaded.",
      "error"
    );

    return false;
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
  const selectionVersion = adminDirectoryState.selectionVersion;

  if (!isCurrentAdminClientSelection(clientId, selectionVersion)) return;

  try {
    await sendProtectedAdminJson(
      `/api/admin/clients/${encodeURIComponent(clientId)}/documents/${encodeURIComponent(documentId)}/review-status`,
      "PATCH",
      { reviewStatus }
    );

    if (!isCurrentAdminClientSelection(clientId, selectionVersion)) return;

    showAdminDocumentReviewMessage(
      "Document review status updated.",
      "success"
    );

    await loadAdminClientDocuments(clientId);

    if (!isCurrentAdminClientSelection(clientId, selectionVersion)) return;

    await loadAdminClientSummary(clientId);

  } catch (error) {
    if (!isCurrentAdminClientSelection(clientId, selectionVersion)) return;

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
  const selectionVersion = adminDirectoryState.selectionVersion;

  if (!isCurrentAdminClientSelection(clientId, selectionVersion)) return;

  const target = getAdminElement("adminMessageList");

  clearAdminChildren(target);

  showAdminMessageCenterStatus(
    "Loading secure client messages..."
  );

  try {
    const data = await fetchProtectedAdminJson(
      `/api/admin/clients/${encodeURIComponent(clientId)}/messages?limit=${adminMessageState.limit}`
    );

    if (!isCurrentAdminClientSelection(clientId, selectionVersion)) return;

    renderAdminClientMessages(data.messages);

  } catch (error) {
    if (!isCurrentAdminClientSelection(clientId, selectionVersion)) return;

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
  const selectionVersion = adminDirectoryState.selectionVersion;

  if (!isCurrentAdminClientSelection(clientId, selectionVersion)) {
    return false;
  }

  try {
    const data = await sendProtectedAdminJson(
      `/api/admin/clients/${encodeURIComponent(clientId)}/messages`,
      "POST",
      { messageText }
    );

    if (!isCurrentAdminClientSelection(clientId, selectionVersion)) {
      return false;
    }

    showAdminMessageCenterStatus(
      data.message ||
        "The secure client message was sent.",
      "success"
    );

    await loadAdminClientMessages(clientId);

    return isCurrentAdminClientSelection(clientId, selectionVersion);

  } catch (error) {
    if (!isCurrentAdminClientSelection(clientId, selectionVersion)) {
      return false;
    }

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
  const selectionVersion = adminDirectoryState.selectionVersion;

  if (!isCurrentAdminClientSelection(clientId, selectionVersion)) return;

  const target = getAdminElement("adminDocumentReviewList");

  clearAdminChildren(target);

  showAdminDocumentReviewMessage(
    "Loading authorized document review..."
  );

  try {
    const data = await fetchProtectedAdminJson(
      `/api/admin/clients/${encodeURIComponent(clientId)}/documents`
    );

    if (!isCurrentAdminClientSelection(clientId, selectionVersion)) return;

    if (
      !Array.isArray(data.documents) ||
      data.documents.length === 0
    ) {
      showAdminDocumentReviewMessage(
        "No stored documents are currently available for this client."
      );

      return;
    }

    data.documents.forEach((documentRecord) => {
      target.appendChild(
        createAdminDocumentReviewCard(
          clientId,
          documentRecord
        )
      );
    });

    showAdminDocumentReviewMessage(
      `${data.documents.length} stored document${
        data.documents.length === 1 ? "" : "s"
      } available for authorized review.`,
      "success"
    );

  } catch (error) {
    if (!isCurrentAdminClientSelection(clientId, selectionVersion)) return;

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
  const selectionVersion = adminDirectoryState.selectionVersion;

  if (!isCurrentAdminClientSelection(clientId, selectionVersion)) return;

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
      !isCurrentAdminClientSelection(clientId, selectionVersion) ||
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
      !isCurrentAdminClientSelection(clientId, selectionVersion)
    ) {
      return;
    }

    clearAdminChildren(content);

    message.textContent =
      error.message ||
      "Complete Tax Intake information could not be loaded.";
  }
}

function isCurrentAdminClientSelection(clientId, selectionVersion) {
  return (
    Boolean(clientId) &&
    adminDirectoryState.selectedClientId === clientId &&
    adminDirectoryState.selectionVersion === selectionVersion
  );
}

async function loadAdminClientSummary(clientId) {
  if (!clientId) return;

  clearAdminSelectedClientWorkflow();

  adminDirectoryState.selectedClientId = clientId;

  const selectionVersion = adminDirectoryState.selectionVersion;

  const isCurrentSelection = () =>
    isCurrentAdminClientSelection(clientId, selectionVersion);

  showAdminSummaryMessage(
    "Loading the selected client summary..."
  );

  try {
    const data = await fetchProtectedAdminJson(
      `/api/admin/clients/${encodeURIComponent(clientId)}/summary`
    );

    if (!isCurrentSelection()) return;

    displayAdminClientSummary(data);

    await loadAdminFullTaxIntakes(clientId);
    if (!isCurrentSelection()) return;

    await loadAdminClientMessages(clientId);
    if (!isCurrentSelection()) return;

    await loadAdminClientDocuments(clientId);
    if (!isCurrentSelection()) return;

    await loadAdminClientDirectory(adminDirectoryState.page);

  } catch (error) {
    if (!isCurrentSelection()) return;

    const summaryContent = getAdminElement(
      "adminClientSummaryContent"
    );

    if (summaryContent) summaryContent.hidden = true;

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
  adminDirectoryState.requestVersion++;
  adminDirectoryState.selectionVersion++;
  adminDirectoryState.selectedClientId = null;

  dismissAdminAccountManagementConfirmation();

  for (const id of [
    "adminClientSummaryContent",
    "adminFullTaxIntakeSection"
  ]) {
    const section = getAdminElement(id);

    if (section) section.hidden = true;
  }

  for (const id of [
    "adminIntakeSummary",
    "adminDocumentSummary",
    "adminFullTaxIntakeContent",
    "adminMessageList",
    "adminDocumentReviewList"
  ]) {
    clearAdminChildren(getAdminElement(id));
  }

  for (const id of [
    "adminSummaryClientName",
    "adminSummaryClientEmail",
    "adminSummaryEmailVerified",
    "adminSummaryTwoFactor",
    "adminSummaryCreatedAt",
    "adminSummaryUpdatedAt"
  ]) {
    setAdminText(id, "—");
  }

  const messageText = getAdminElement("adminMessageText");

  if (messageText) messageText.value = "";

  setAdminText(
    "adminMessageCount",
    "0 / 2000 characters"
  );

  setAdminText(
    "adminFullTaxIntakeMessage",
    "Select a client to load their Tax Intake information."
  );

  showAdminMessageCenterStatus(
    "Select a client to load secure messaging."
  );

  showAdminDocumentReviewMessage(
    "Select a client to load authorized document review."
  );

  showAdminSummaryMessage(
    "No client selected. Search for a client to view their protected workflow."
  );
}

function resetAdminClientDirectory(
  directory = adminDirectoryState.directory
) {
  adminDirectoryState.directory = directory;
  adminDirectoryState.search = "";
  adminDirectoryState.page = 1;

  const input = getAdminElement("adminClientSearch");

  if (input) input.value = "";

  clearAdminSelectedClientWorkflow();

  clearAdminChildren(
    getAdminElement("adminClientDirectory")
  );

  updateAdminPagination(null);
  showAdminAccountManagementFeedback("");
  showAdminDirectoryMessage(getAdminDirectorySearchPrompt());
  updateAdminDirectoryControls();
}

function switchAdminClientDirectory(directory) {
  if (
    !adminAccountManagementState.accessEnabled ||
    adminAccountManagementState.requestInProgress ||
    (directory !== "active" && directory !== "archived") ||
    directory === adminDirectoryState.directory
  ) {
    return;
  }

  resetAdminClientDirectory(directory);

  getAdminElement("adminClientSearch")?.focus();
}

function setupAdminDirectoryControls() {
  const searchForm = getAdminElement("adminClientSearchForm");
  const searchInput = getAdminElement("adminClientSearch");
  const clearButton = getAdminElement("adminClientSearchClear");
  const previousButton = getAdminElement("adminPreviousPage");
  const nextButton = getAdminElement("adminNextPage");

  getAdminElement("adminActiveClientsButton")?.addEventListener(
    "click",
    () => switchAdminClientDirectory("active")
  );

  getAdminElement("adminArchivedClientsButton")?.addEventListener(
    "click",
    () => switchAdminClientDirectory("archived")
  );

  if (searchForm && searchInput) {
    searchForm.addEventListener("submit", function (event) {
      event.preventDefault();

      const searchTerm = searchInput.value.trim().slice(0, 100);

      if (!searchTerm) {
        resetAdminClientDirectory();

        showAdminDirectoryMessage(
          "Please enter a client's first name, last name, or email address."
        );

        searchInput.focus();
        return;
      }

      adminDirectoryState.search = searchTerm;

      clearAdminSelectedClientWorkflow();
      showAdminAccountManagementFeedback("");

      loadAdminClientDirectory(1);
    });
  }

  if (clearButton && searchInput) {
    clearButton.addEventListener("click", function () {
      resetAdminClientDirectory();
      searchInput.focus();
    });
  }

  if (previousButton) {
    previousButton.addEventListener("click", function () {
      const pagination = adminDirectoryState.pagination;

      if (!pagination?.hasPreviousPage) return;

      loadAdminClientDirectory(
        Math.max(1, pagination.page - 1)
      );
    });
  }

  if (nextButton) {
    nextButton.addEventListener("click", function () {
      const pagination = adminDirectoryState.pagination;

      if (!pagination?.hasNextPage) return;

      loadAdminClientDirectory(pagination.page + 1);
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

  configureAdminAccountManagementAccess(null);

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

  configureAdminAccountManagementAccess(
    data.admin
  );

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
    getAdminDirectorySearchPrompt()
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
