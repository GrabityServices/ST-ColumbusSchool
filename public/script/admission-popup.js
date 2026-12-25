<<<<<<< HEAD
/* Home-page promotional popups: show the active campaign once per browser per campaign version. */
document.addEventListener("DOMContentLoaded", () => {
  const overlay = document.getElementById("admissionPopup");
  const closeButton = document.getElementById("admissionPopupClose");
  if (!overlay || !closeButton) return;

  const slides = Array.from(overlay.querySelectorAll(".home-popup-slide"));
  if (!slides.length) return;

  const nextButton = document.getElementById("homePopupNext");
  const counter = document.getElementById("homePopupCounter");
  const version = overlay.dataset.popupVersion || "default";
  const seenKey = `scps-home-popups-seen-${version}`;
  let current = 0;
  let previousFocus = null;
  let closeTimer = null;

  try {
    if (window.localStorage.getItem(seenKey) === "1") return;
  } catch (_) {
    // If storage is blocked, still show the campaign for this page view.
  }

  function renderSlide(index) {
    current = index;
    slides.forEach((slide, i) => { slide.hidden = i !== current; });
    if (counter) counter.textContent = `${current + 1} / ${slides.length}`;
    if (nextButton) nextButton.innerHTML = current === slides.length - 1 ? 'Finish <span aria-hidden="true">✓</span>' : 'Next <span aria-hidden="true">→</span>';
  }

  function openPopup() {
    if (!overlay.hidden) return;
    previousFocus = document.activeElement;
    renderSlide(0);
    overlay.hidden = false;
    overlay.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    try { window.localStorage.setItem(seenKey, "1"); } catch (_) {}
    requestAnimationFrame(() => {
      overlay.classList.add("is-visible");
      closeButton.focus();
    });
  }

  function finishPopup() {
    if (overlay.hidden) return;
    overlay.classList.remove("is-visible");
    overlay.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    closeTimer = window.setTimeout(() => {
      overlay.hidden = true;
      if (previousFocus && typeof previousFocus.focus === "function") previousFocus.focus();
    }, 350);
  }

  function nextPopup() {
    if (current < slides.length - 1) renderSlide(current + 1);
    else finishPopup();
  }

  closeButton.addEventListener("click", finishPopup);
  if (nextButton) nextButton.addEventListener("click", nextPopup);
  overlay.addEventListener("click", event => { if (event.target === overlay) finishPopup(); });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !overlay.hidden) finishPopup();
  });
  window.setTimeout(openPopup, 1200);
=======

/* =========================================
   ADMISSION POPUP CONTROLLER
   No cookies / No storage
========================================= */

document.addEventListener("DOMContentLoaded", () => {

  const popup = document.getElementById("admissionPopup");
  const closeButton = document.getElementById("admissionPopupClose");

  if (!popup || !closeButton) return;

  let previousFocus = null;
  let showTimer = null;
  let autoCloseTimer = null;
  let reopenTimer = null;
  let isClosing = false;

  function openPopup() {

    if (!popup.hidden || isClosing) return;

    previousFocus = document.activeElement;

    popup.hidden = false;
    popup.setAttribute("aria-hidden", "false");

    document.body.style.overflow = "hidden";

    requestAnimationFrame(() => {
      popup.classList.add("is-visible");
      closeButton.focus();
    });

    // Automatically close after 15 seconds
    autoCloseTimer = setTimeout(() => {
      closePopup();
    }, 15000);
  }

  function closePopup() {

    if (popup.hidden || isClosing) return;

    isClosing = true;

    clearTimeout(autoCloseTimer);

    popup.classList.remove("is-visible");
    popup.setAttribute("aria-hidden", "true");

    document.body.style.overflow = "";

    setTimeout(() => {

      popup.hidden = true;
      isClosing = false;

      if (previousFocus && previousFocus.focus) {
        previousFocus.focus();
      }

      // Show again after 5 minutes
      reopenTimer = setTimeout(openPopup, 5 * 60 * 1000);

    }, 350);
  }

  // Manual close
  closeButton.addEventListener("click", closePopup);

  // Close on outside click
  popup.addEventListener("click", event => {
    if (event.target === popup) {
      closePopup();
    }
  });

  // Close using Escape
  document.addEventListener("keydown", event => {

    if (event.key === "Escape" && !popup.hidden) {
      closePopup();
    }

  });

  // First appearance after 1.2 seconds
  showTimer = setTimeout(openPopup, 1200);

>>>>>>> origin/main
});
