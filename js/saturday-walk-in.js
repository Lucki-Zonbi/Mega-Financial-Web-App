(function () {
  // Set to false when Mega Financial requests removal.
  const announcementEnabled = true;

  const notice = document.getElementById("saturdayWalkInNotice");
  const continueButton = document.getElementById("saturdayWalkInContinue");

  if (!announcementEnabled || !notice || !continueButton) {
    return;
  }

  function showAnnouncement() {
    if (!notice.open) {
      notice.showModal();
    }

    document.documentElement.classList.add("saturday-walk-in-open");
    continueButton.focus();
  }

  notice.addEventListener("cancel", function (event) {
    event.preventDefault();
  });

  continueButton.addEventListener("click", function () {
    notice.close();
    document.documentElement.classList.remove("saturday-walk-in-open");

    const mainHeading = document.querySelector("#home h1");

    if (mainHeading) {
      mainHeading.setAttribute("tabindex", "-1");
      mainHeading.focus({ preventScroll: true });
    }
  });

  // Show again when returning through the browser's history cache.
  window.addEventListener("pageshow", function (event) {
    if (event.persisted) {
      showAnnouncement();
    }
  });

  showAnnouncement();
})();
