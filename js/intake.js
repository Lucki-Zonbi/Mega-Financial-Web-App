const taxIntakeForm = document.getElementById("taxIntakeForm");
const intakeMessage = document.getElementById("intakeMessage");
const intakeSubmitButton = document.getElementById("intakeSubmitButton");
let savedIdentityInformation = null;

// Sprint 2S.2C - Segmented SSN input navigation
function initializeSsnInputs() {
  const ssnInputs = Array.from(
    document.querySelectorAll(
      "#ssnInputGroup .intake-ssn-digit"
    )
  );

  if (ssnInputs.length !== 9) return;

  // Sprint 2S.2D.2 - SSN visibility toggle
    const toggleSsnVisibility = document.getElementById(
      "toggleSsnVisibility"
    );

    if (toggleSsnVisibility) {
      let ssnVisible = false;

      toggleSsnVisibility.addEventListener("click", () => {
        ssnVisible = !ssnVisible;

        ssnInputs.forEach((input) => {
          input.type = ssnVisible ? "text" : "password";
        });

        toggleSsnVisibility.textContent =
          ssnVisible ? "Hide SSN" : "Show SSN";

        toggleSsnVisibility.setAttribute(
          "aria-pressed",
          String(ssnVisible)
        );
      });
    }

  ssnInputs.forEach((input, index) => {

    // Handle complete SSN paste operations.
    input.addEventListener("paste", (event) => {
      event.preventDefault();

      const pastedValue = (
        event.clipboardData?.getData("text") || ""
      ).trim();

      // Accept nine digits with or without standard dashes.
      const validSsnFormat =
        /^(?:[0-9]{9}|[0-9]{3}-[0-9]{2}-[0-9]{4})$/;

      if (!validSsnFormat.test(pastedValue)) {
        return;
      }

      const digits = pastedValue.replace(/-/g, "");

      // Distribute the digits across all nine input boxes.
      ssnInputs.forEach((ssnInput, digitIndex) => {
        ssnInput.value = digits[digitIndex];
      });

      // Move the cursor to the final input box.
      ssnInputs[ssnInputs.length - 1].focus();
    });

    // Accept only numeric digits.
    input.addEventListener("input", () => {
      input.value = input.value
        .replace(/[^0-9]/g, "")
        .slice(0, 1);

      // Automatically advance after entering a digit.
      if (
        input.value.length === 1 &&
        index < ssnInputs.length - 1
      ) {
        ssnInputs[index + 1].focus();
        ssnInputs[index + 1].select();
      }
    });

    // Handle keyboard navigation.
    input.addEventListener("keydown", (event) => {
      if (
        event.key === "Backspace" &&
        input.value === "" &&
        index > 0
      ) {
        event.preventDefault();

        ssnInputs[index - 1].focus();
        ssnInputs[index - 1].select();

        return;
      }

      if (
        event.key === "ArrowLeft" &&
        index > 0
      ) {
        event.preventDefault();

        ssnInputs[index - 1].focus();
        ssnInputs[index - 1].select();

        return;
      }

      if (
        event.key === "ArrowRight" &&
        index < ssnInputs.length - 1
      ) {
        event.preventDefault();

        ssnInputs[index + 1].focus();
        ssnInputs[index + 1].select();
      }
    });

    // Allow easy replacement of an existing digit.
    input.addEventListener("focus", () => {
      input.select();
    });
  });
}

function showIntakeMessage(message, type = "info") {
  if (!intakeMessage) return;

  intakeMessage.textContent = message;
  intakeMessage.className = `auth-message ${type}`;
}

function getIntakeToken() {
  if (window.megaFinancialClientGuard) {
    return window.megaFinancialClientGuard.getStoredToken();
  }

  return localStorage.getItem("megaFinancialToken");
}

function getStoredClient() {
  if (window.megaFinancialClientGuard) {
    return window.megaFinancialClientGuard.getStoredUser();
  }

  const storedUser = localStorage.getItem("megaFinancialUser");

  if (!storedUser) {
    return null;
  }

  try {
    return JSON.parse(storedUser);
  } catch (error) {
    return null;
  }
}

function handleExpiredIntakeSession(message) {
  if (window.megaFinancialClientGuard) {
    window.megaFinancialClientGuard.clearClientSession();
  } else {
    localStorage.removeItem("megaFinancialToken");
    localStorage.removeItem("megaFinancialUser");
  }

  showIntakeMessage(
    message || "Your session expired. Please log in again.",
    "error"
  );

  setTimeout(() => {
    window.location.href = "./login.html";
  }, 1200);
}

function prefillClientContactInformation() {
  if (!taxIntakeForm) return;

  const user = getStoredClient();

  if (!user) return;

  const emailInput = document.getElementById("email");
  const phoneInput = document.getElementById("phone");

  if (emailInput && !emailInput.value) {
    emailInput.value = user.email || "";
  }

  if (phoneInput && !phoneInput.value) {
    phoneInput.value = user.phone || "";
  }

  const fullNameParts = String(user.fullName || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  const firstNameInput = document.getElementById("firstName");
  const lastNameInput = document.getElementById("lastName");

  if (firstNameInput && !firstNameInput.value && fullNameParts.length > 0) {
    firstNameInput.value = fullNameParts[0];
  }

  if (lastNameInput && !lastNameInput.value && fullNameParts.length > 1) {
    lastNameInput.value = fullNameParts.slice(1).join(" ");
  }
}

function getCheckedValues(formData, fieldName) {
  return formData
    .getAll(fieldName)
    .map((value) => String(value).trim())
    .filter(Boolean);
}

function setInputValue(id, value) {
  const input = document.getElementById(id);

  if (input) {
    input.value = value || "";
  }
}

function restoreCheckedValues(fieldName, savedValues) {
  const allowedValues = Array.isArray(savedValues) ? savedValues : [];

  document
    .querySelectorAll(`input[name="${fieldName}"]`)
    .forEach((checkbox) => {
      checkbox.checked = allowedValues.includes(checkbox.value);
    });
}

function updateIdentifierRequirements() {
  const identificationNumber =
    document.getElementById("identificationNumber");

  const identificationType =
    document.getElementById("identificationType");

  const issuingState =
    document.getElementById("identificationIssuingState");

  const ssnInputs = Array.from(
    document.querySelectorAll(
      "#ssnInputGroup .intake-ssn-digit"
    )
  );

  const identificationDetailsChanged =
    savedIdentityInformation?.hasStoredIdentificationNumber === true &&
    (
      identificationType.value !==
        savedIdentityInformation.identificationType ||
      issuingState.value !==
        savedIdentityInformation.issuingState
    );

  const identificationRequired =
    !savedIdentityInformation?.hasStoredIdentificationNumber ||
    identificationDetailsChanged;

  identificationNumber.required =
    identificationRequired;

  identificationNumber.placeholder =
    identificationRequired
      ? "Enter identification number"
      : "On file — leave blank to keep";

  const ssnRequired =
    !savedIdentityInformation?.hasStoredSsn ||
    ssnInputs.some((input) => input.value !== "");

  ssnInputs.forEach((input) => {
    input.required = ssnRequired;
  });

  let notice =
    document.getElementById("savedSsnNotice");

  if (!notice) {
    notice = document.createElement("p");
    notice.id = "savedSsnNotice";

    document
      .getElementById("ssnInputGroup")
      .insertAdjacentElement("afterend", notice);
  }

  notice.textContent =
    savedIdentityInformation?.hasStoredSsn
      ? "SSN securely on file. Leave all nine boxes blank to keep your existing SSN."
      : "Enter all nine digits of your Social Security number.";
}

function populateSavedIntake(intake) {
  if (!intake) return;

  const clientInformation = intake.clientInformation || {};

  setInputValue("taxYear", intake.taxYear);
  setInputValue("firstName", clientInformation.firstName);
  setInputValue("lastName", clientInformation.lastName);
  setInputValue("email", clientInformation.email);
  setInputValue("phone", clientInformation.phone);
  setInputValue("filingStatus", clientInformation.filingStatus);
  setInputValue("taxNotes", intake.additionalNotes);

  const mailingAddress =
  intake.mailingAddress || {};

    savedIdentityInformation =
      intake.identityInformation || null;

    setInputValue(
      "mailingAddressLine1",
      mailingAddress.addressLine1
    );

    setInputValue(
      "mailingAddressLine2",
      mailingAddress.addressLine2
    );

    setInputValue(
      "mailingCity",
      mailingAddress.city
    );

    setInputValue(
      "mailingState",
      mailingAddress.state
    );

    setInputValue(
      "mailingZipCode",
      mailingAddress.zipCode
    );

    setInputValue(
      "identificationType",
      savedIdentityInformation?.identificationType
    );

    setInputValue(
      "identificationIssuingState",
      savedIdentityInformation?.issuingState
    );

    // Never restore sensitive identifiers into the browser.
    setInputValue("identificationNumber", "");

    document
      .querySelectorAll(
        "#ssnInputGroup .intake-ssn-digit"
      )
      .forEach((input) => {
        input.value = "";
        input.type = "password";
      });

    updateIdentifierRequirements();

  restoreCheckedValues("employmentTypes", intake.employmentTypes);
  restoreCheckedValues("incomeSources", intake.incomeSources);
  restoreCheckedValues("familyInformation", intake.familyInformation);
  restoreCheckedValues("businessInformation", intake.businessInformation);
  restoreCheckedValues("servicesNeeded", intake.servicesNeeded);

  intakeSubmitButton.textContent = "Update Tax Intake";

  showIntakeMessage(
    "Your saved tax intake has been loaded. You may review and update it.",
    "success"
  );
}

async function loadSavedIntake() {
  const token = getIntakeToken();

  if (!token) {
    return;
  }

  const taxYearInput = document.getElementById("taxYear");
  const taxYear = taxYearInput ? taxYearInput.value : "2026";

  try {
    showIntakeMessage("Checking for a saved tax intake...", "info");

    const response = await fetch(
      `/api/intake/me?taxYear=${encodeURIComponent(taxYear)}`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    );

    const data = await response.json();

    if (response.status === 401) {
      handleExpiredIntakeSession(data.message);
      return;
    }

    if (response.status === 404) {
      prefillClientContactInformation();

      showIntakeMessage(
        "No saved intake was found. Complete the form to create your 2026 intake.",
        "info"
      );

      return;
    }

    if (!response.ok) {
      showIntakeMessage(
        data.message || "Unable to load your saved tax intake.",
        "error"
      );

      return;
    }

    populateSavedIntake(data.intake);
  } catch (error) {
    showIntakeMessage(
      "Unable to load your saved intake. Make sure the server is running.",
      "error"
    );
  }
}

function buildIntakePayload() {
  const formData = new FormData(taxIntakeForm);

  const identificationNumber = String(
  formData.get("identificationNumber") || ""
    ).trim();

    const ssn = Array.from(
      document.querySelectorAll(
        "#ssnInputGroup .intake-ssn-digit"
      )
    )
      .map((input) => input.value)
      .join("");

    const identityInformation = {
      identificationType:
        formData.get("identificationType"),

      issuingState:
        formData.get("identificationIssuingState"),

      replaceIdentificationNumber:
        identificationNumber.length > 0,

      replaceSsn:
        ssn.length > 0
    };

    if (identityInformation.replaceIdentificationNumber) {
      identityInformation.identificationNumber =
        identificationNumber;
    }

    if (identityInformation.replaceSsn) {
      identityInformation.ssn = ssn;
    }

  return {
    taxYear: Number(formData.get("taxYear")),

    clientInformation: {
      firstName: formData.get("firstName"),
      lastName: formData.get("lastName"),
      email: formData.get("email"),
      phone: formData.get("phone"),
      filingStatus: formData.get("filingStatus")
    },

    mailingAddress: {
      addressLine1:
        formData.get("mailingAddressLine1"),

      addressLine2:
        formData.get("mailingAddressLine2"),

      city:
        formData.get("mailingCity"),

      state:
        formData.get("mailingState"),

      zipCode:
        formData.get("mailingZipCode")
    },

    identityInformation,

    employmentTypes: getCheckedValues(formData, "employmentTypes"),
    incomeSources: getCheckedValues(formData, "incomeSources"),
    familyInformation: getCheckedValues(formData, "familyInformation"),
    businessInformation: getCheckedValues(formData, "businessInformation"),
    servicesNeeded: getCheckedValues(formData, "servicesNeeded"),
    additionalNotes: formData.get("taxNotes")
  };
}

async function submitTaxIntake(event) {
  event.preventDefault();

  const token = getIntakeToken();

  if (!token) {
    showIntakeMessage(
      "Your session is missing. Please log in before submitting the intake form.",
      "error"
    );

    setTimeout(() => {
      window.location.href = "./login.html";
    }, 1200);

    return;
  }

  const intakeData = buildIntakePayload();

  try {
    intakeSubmitButton.disabled = true;
    intakeSubmitButton.textContent = "Saving Intake...";

    showIntakeMessage("Saving your protected tax intake...", "info");

    const response = await fetch("/api/intake", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify(intakeData)
    });

    const data = await response.json();

    if (response.status === 401) {
      handleExpiredIntakeSession(data.message);
      return;
    }

    if (!response.ok) {
      showIntakeMessage(
        data.message || "Unable to save the tax intake.",
        "error"
      );

      return;
    }

    populateSavedIntake(data.intake);
    showIntakeMessage(
      data.message || "Tax intake saved successfully.",
      "success"
    );

  intakeSubmitButton.textContent = "Update Tax Intake";

  } catch (error) {
    showIntakeMessage(
      "Unable to connect to the intake server. Make sure npm start is running.",
      "error"
    );
  } finally {
    intakeSubmitButton.disabled = false;

    if (intakeSubmitButton.textContent === "Saving Intake...") {
      intakeSubmitButton.textContent = "Save Tax Intake";
    }
  }
}

const isIntakeAdminPreview =
  window.megaFinancialClientGuard
    ?.isAdminPreviewMode?.() === true;

if (
  taxIntakeForm &&
  isIntakeAdminPreview
) {
  taxIntakeForm
    .querySelectorAll(
      "input, select, textarea, button[type='submit']"
    )
    .forEach((control) => {
      control.disabled = true;
    });

  showIntakeMessage(
    "Executive Admin Preview Mode: this page demonstrates the client tax-intake experience. Saving client tax data is disabled.",
    "info"
  );
} else if (taxIntakeForm) {
  initializeSsnInputs();
  document
  .getElementById("identificationType")
  .addEventListener(
    "change",
    updateIdentifierRequirements
  );

  document
    .getElementById("identificationIssuingState")
    .addEventListener(
      "change",
      updateIdentifierRequirements
    );

  document
    .querySelectorAll(
      "#ssnInputGroup .intake-ssn-digit"
    )
    .forEach((input) => {
      input.addEventListener(
        "input",
        updateIdentifierRequirements
      );

      input.addEventListener(
        "paste",
        updateIdentifierRequirements
      );
    });

  updateIdentifierRequirements();

  taxIntakeForm.addEventListener(
    "submit",
    submitTaxIntake
  );

  loadSavedIntake();
}
