(() => {
  "use strict";

  const config = window.CRETALYSIS_CONFIG || {};
  const header = document.querySelector(".site-header");
  const menuToggle = document.querySelector(".menu-toggle");
  const navigation = document.querySelector(".primary-nav");
  const backToTop = document.querySelector(".back-to-top");
  const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
  const heroSlides = Array.from(document.querySelectorAll(".hero-slide"));

  backToTop?.addEventListener("click", (event) => {
    event.preventDefault();
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  function initializeHeroSlideshow() {
    if (heroSlides.length < 2) return;

    const waitForImage = (image) => {
      if (image.complete) return Promise.resolve(image.naturalWidth > 0);
      return new Promise((resolve) => {
        image.addEventListener("load", () => resolve(true), { once: true });
        image.addEventListener("error", () => resolve(false), { once: true });
      });
    };

    Promise.all(heroSlides.map(waitForImage)).then((results) => {
      const availableSlides = heroSlides.filter((_, index) => results[index]);
      if (availableSlides.length < 2) return;

      let activeIndex = Math.max(0, availableSlides.findIndex((slide) => slide.classList.contains("is-active")));
      heroSlides.forEach((slide) => slide.classList.remove("is-active"));
      availableSlides[activeIndex].classList.add("is-active");

      let timer = null;
      const stop = () => {
        if (timer !== null) window.clearInterval(timer);
        timer = null;
      };
      const advance = () => {
        availableSlides[activeIndex].classList.remove("is-active");
        activeIndex = (activeIndex + 1) % availableSlides.length;
        availableSlides[activeIndex].classList.add("is-active");
      };
      const start = () => {
        stop();
        if (!motionPreference.matches && !document.hidden) timer = window.setInterval(advance, 3000);
      };

      start();
      document.addEventListener("visibilitychange", start);
      motionPreference.addEventListener?.("change", start);
    });
  }
  initializeHeroSlideshow();

  function closeMenu() {
    if (!menuToggle || !navigation) return;
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Open navigation");
    navigation.classList.remove("is-open");
    document.body.classList.remove("menu-open");
  }

  if (menuToggle && navigation) {
    menuToggle.addEventListener("click", () => {
      const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
      menuToggle.setAttribute("aria-expanded", String(!isOpen));
      menuToggle.setAttribute("aria-label", isOpen ? "Open navigation" : "Close navigation");
      navigation.classList.toggle("is-open", !isOpen);
      document.body.classList.toggle("menu-open", !isOpen);
    });

    navigation.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", closeMenu);
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") closeMenu();
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth > 1150) closeMenu();
    });
  }

  function updateScrollControls() {
    const scrolled = window.scrollY > 24;
    header?.classList.toggle("is-scrolled", scrolled);
    backToTop?.classList.toggle("is-visible", window.scrollY > 300);
  }
  window.addEventListener("scroll", updateScrollControls, { passive: true });
  updateScrollControls();

  const revealItems = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !motionPreference.matches) {
    document.body.classList.add("js-motion");
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    revealItems.forEach((item) => revealObserver.observe(item));
  }

  if ("IntersectionObserver" in window && navigation) {
    const navTargets = new Map(
      Array.from(navigation.querySelectorAll('a[href^="#"]:not(.nav-cta)'))
        .map((link) => [document.querySelector(link.getAttribute("href")), link])
        .filter(([section]) => section)
    );
    const visibleSections = new Map();
    const navObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) visibleSections.set(entry.target, entry.intersectionRatio);
        else visibleSections.delete(entry.target);
      });
      const currentSection = Array.from(visibleSections.entries())
        .sort((left, right) => right[1] - left[1])[0]?.[0];
      navTargets.forEach((link, section) => {
        if (section === currentSection) link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
      });
    }, { rootMargin: "-18% 0px -62% 0px", threshold: [0, 0.1, 0.4, 0.7] });
    navTargets.forEach((_, section) => navObserver.observe(section));
  }

  document.querySelectorAll(".filter-button").forEach((button) => {
    button.addEventListener("click", () => {
      const filter = button.dataset.filter;
      document.querySelectorAll(".filter-button").forEach((filterButton) => {
        const selected = filterButton === button;
        filterButton.classList.toggle("is-active", selected);
        filterButton.setAttribute("aria-pressed", String(selected));
      });
      document.querySelectorAll(".work-card").forEach((card) => {
        card.hidden = filter !== "all" && card.dataset.category !== filter;
      });
    });
  });

  const faqItems = document.querySelectorAll(".faq-list details");
  faqItems.forEach((item) => {
    item.addEventListener("toggle", () => {
      if (!item.open) return;
      faqItems.forEach((other) => {
        if (other !== item) other.open = false;
      });
    });
  });

  const currentYear = document.querySelector("#current-year");
  if (currentYear) currentYear.textContent = String(new Date().getFullYear());

  function setContactDetails() {
    const email = String(config.companyEmail || "").trim();
    const phone = String(config.companyPhone || "").trim();
    const address = String(config.companyAddress || "").trim();
    const emailRow = document.querySelector('[data-contact="email"]');
    const phoneRow = document.querySelector('[data-contact="phone"]');
    const addressRow = document.querySelector('[data-contact="address"]');
    const note = document.querySelector("[data-contact-note]");

    if (email && emailRow) {
      const link = emailRow.querySelector('[data-contact-link="email"]');
      link.href = `mailto:${email}`;
      link.textContent = email;
      emailRow.hidden = false;
    }
    if (phone && phoneRow) {
      const link = phoneRow.querySelector('[data-contact-link="phone"]');
      link.href = `tel:${phone.replace(/[^\d+]/g, "")}`;
      link.textContent = phone;
      phoneRow.hidden = false;
    }
    if (address && addressRow) {
      addressRow.querySelector("[data-contact-value]").textContent = address;
      addressRow.hidden = false;
    }
    if ((email || phone || address) && note) note.hidden = true;

    const footerContact = document.querySelector("[data-footer-contact]");
    if (footerContact && email) {
      const link = document.createElement("a");
      link.href = `mailto:${email}`;
      link.textContent = email;
      footerContact.replaceChildren(link);
    }

    const socialContainer = document.querySelector("[data-social-links]");
    if (socialContainer && Array.isArray(config.socialLinks)) {
      config.socialLinks.forEach((item) => {
        if (!item || typeof item.label !== "string" || typeof item.url !== "string") return;
        try {
          const target = new URL(item.url);
          if (!["https:", "http:"].includes(target.protocol)) return;
          const link = document.createElement("a");
          link.href = target.href;
          link.textContent = item.label;
          link.setAttribute("aria-label", item.label);
          link.target = "_blank";
          link.rel = "noopener noreferrer";
          socialContainer.append(link);
        } catch {
          return;
        }
      });
    }
  }
  setContactDetails();

  let legalNote = document.querySelector("#legal-note");
  if (!legalNote) {
    legalNote = document.createElement("div");
    legalNote.id = "legal-note";
    legalNote.className = "legal-note";
    legalNote.setAttribute("role", "status");
    legalNote.setAttribute("aria-live", "polite");
    legalNote.hidden = true;
    document.body.append(legalNote);
  }
  let legalTimer;
  document.querySelectorAll("[data-legal-link]").forEach((link) => {
    link.addEventListener("click", (event) => {
      const key = link.dataset.legalLink === "privacy" ? "privacyUrl" : "termsUrl";
      const destination = String(config[key] || "").trim();
      if (destination) {
        try {
          const url = new URL(destination, window.location.href);
          if (url.protocol === "https:" || url.protocol === "http:") {
            link.href = url.href;
            return;
          }
        } catch {
          // Keep the link inert if the configured legal URL is invalid.
        }
      }
      event.preventDefault();
      if (legalNote) {
        legalNote.textContent = `${link.textContent.trim()} information has not been configured yet.`;
        legalNote.hidden = false;
        window.clearTimeout(legalTimer);
        legalTimer = window.setTimeout(() => { legalNote.hidden = true; }, 3500);
      }
    });
  });

  const form = document.querySelector("#inquiry-form");
  const formStatus = document.querySelector("#form-status");
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const submitButton = form?.querySelector('button[type="submit"]');

  function showFormMessage(message, isError) {
    if (!formStatus) return;
    formStatus.textContent = message;
    formStatus.classList.toggle("is-error", isError);
  }

  function validateForm() {
    if (!form) return false;
    let firstInvalid = null;
    form.querySelectorAll("[required]").forEach((field) => {
      const value = field.value.trim();
      const invalid = !value || (field.type === "email" && !emailPattern.test(value)) ||
        (field.minLength > 0 && value.length < field.minLength);
      field.setAttribute("aria-invalid", String(invalid));
      if (invalid && !firstInvalid) firstInvalid = field;
    });
    if (firstInvalid) {
      firstInvalid.focus();
      showFormMessage("Please complete the required fields with valid information. Project details must be at least 20 characters.", true);
      return false;
    }
    return true;
  }

  form?.querySelectorAll("input, select, textarea").forEach((field) => {
    field.addEventListener("input", () => field.removeAttribute("aria-invalid"));
    field.addEventListener("change", () => field.removeAttribute("aria-invalid"));
  });

  form?.addEventListener("submit", async (event) => {
    event.preventDefault();
    showFormMessage("", false);
    if (!validateForm()) return;

    const endpoint = String(config.contactEndpoint || "").trim();
    if (!endpoint) {
      showFormMessage("This inquiry form is not connected yet. Your information has not been sent. Please configure a secure form endpoint to enable submissions.", true);
      return;
    }

    let parsedEndpoint;
    try {
      parsedEndpoint = new URL(endpoint, window.location.href);
    } catch {
      showFormMessage("The inquiry service is not configured correctly. Your information has not been sent.", true);
      return;
    }
    if (!["https:", "http:"].includes(parsedEndpoint.protocol) || (window.location.protocol === "https:" && parsedEndpoint.protocol !== "https:")) {
      showFormMessage("The inquiry service must use a secure HTTPS endpoint. Your information has not been sent.", true);
      return;
    }

    if (submitButton) {
      submitButton.disabled = true;
      submitButton.setAttribute("aria-busy", "true");
      submitButton.dataset.originalText = submitButton.textContent.trim();
      submitButton.firstChild.textContent = "Sending… ";
    }

    try {
      const response = await fetch(parsedEndpoint.href, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept": "application/json" },
        body: JSON.stringify(Object.fromEntries(new FormData(form).entries()))
      });
      if (!response.ok) throw new Error(`Inquiry endpoint returned ${response.status}`);
      form.reset();
      form.querySelectorAll("[aria-invalid]").forEach((field) => field.removeAttribute("aria-invalid"));
      showFormMessage("Your inquiry was submitted successfully. Thank you—we’ll be in touch.", false);
    } catch (error) {
      console.error("Project inquiry submission failed:", error);
      showFormMessage("We couldn’t submit your inquiry. Nothing has been confirmed as sent; please try again later.", true);
    } finally {
      if (submitButton) {
        submitButton.disabled = false;
        submitButton.removeAttribute("aria-busy");
        submitButton.innerHTML = 'Send project inquiry <span aria-hidden="true">↗</span>';
      }
    }
  });
})();
