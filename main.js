"use strict";
/**
 * main.ts — Portfolio interactie
 * Guilherme de Melo Negromonte
 *
 * Functionaliteiten:
 *  1. Toegankelijk tabbladsysteem (ARIA, toetsenbordnavigatie)
 *  2. Lightbox voor projectgalerij met toetsenbordondersteuning
 *  3. Leesvoortgangsbalk
 *  4. Mobiel hamburger-menu
 *  5. Dynamisch copyright-jaar in de footer
 */
/* =========================================================
   GALERIJ DATA
   Bronvermelding: geen externe bron — eigen projectinhoud
   ========================================================= */
const galleryImages = [
    {
        title: "Zoekresultaten",
        description: "Lijst van restaurants gevonden via de Overpass API, gesorteerd op afstand.",
        ariaLabel: "Terminal-output met zoekresultaten van Near-Me",
    },
    {
        title: "Selectiemenu",
        description: "Interactief pijltoets-menu om een restaurant te selecteren.",
        ariaLabel: "Interactief selectiemenu in de terminal",
    },
    {
        title: "Restaurantdetails",
        description: "Detailweergave met adres, telefoonnummer, keuken en website.",
        ariaLabel: "Detailweergave van restaurantinformatie",
    },
    {
        title: "Laadspinner",
        description: "Ora-spinner tijdens het ophalen van API-data.",
        ariaLabel: "Laadspinner terwijl de API wordt aangeroepen",
    },
];
/* =========================================================
   SCROLL PROGRESS BAR
   Bron: MDN Web Docs — Element.scrollTop
   https://developer.mozilla.org/en-US/docs/Web/API/Element/scrollTop
   ========================================================= */
function initScrollProgress() {
    const bar = document.getElementById("scrollProgress");
    if (!bar)
        return;
    function updateProgress() {
        const scrollTop = window.scrollY;
        const docHeight = document.documentElement.scrollHeight - window.innerHeight;
        const progress = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
        const clamped = Math.min(100, Math.max(0, progress));
        bar.style.width = `${clamped}%`;
        bar.setAttribute("aria-valuenow", String(Math.round(clamped)));
    }
    window.addEventListener("scroll", updateProgress, { passive: true });
    updateProgress();
}
/* =========================================================
   HAMBURGER-MENU (mobiel)
   Bron: MDN Web Docs — ARIA: button role
   https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Roles/button_role
   ========================================================= */
function initMobileMenu() {
    const toggle = document.getElementById("navToggle");
    const menu = document.getElementById("navMenu");
    if (!toggle || !menu)
        return;
    toggle.addEventListener("click", () => {
        const isOpen = menu.classList.toggle("is-open");
        toggle.setAttribute("aria-expanded", String(isOpen));
        toggle.setAttribute("aria-label", isOpen ? "Menu sluiten" : "Menu openen");
    });
    // Sluit menu bij klik op een link
    menu.querySelectorAll("a").forEach((link) => {
        link.addEventListener("click", () => {
            menu.classList.remove("is-open");
            toggle.setAttribute("aria-expanded", "false");
            toggle.setAttribute("aria-label", "Menu openen");
        });
    });
    // Sluit menu bij klik buiten het menu
    document.addEventListener("click", (e) => {
        if (!menu.contains(e.target) && !toggle.contains(e.target)) {
            menu.classList.remove("is-open");
            toggle.setAttribute("aria-expanded", "false");
        }
    });
}
/* =========================================================
   TABBLADSYSTEEM (ARIA-conform)
   Bron: W3C ARIA Authoring Practices Guide — Tabs Pattern
   https://www.w3.org/WAI/ARIA/apg/patterns/tabs/
   ========================================================= */
function initTabs() {
    const tabList = document.querySelector('[role="tablist"]');
    if (!tabList)
        return;
    const tabs = Array.from(tabList.querySelectorAll('[role="tab"]'));
    const panels = tabs.map((tab) => {
        const panelId = tab.getAttribute("aria-controls");
        return document.getElementById(panelId !== null && panelId !== void 0 ? panelId : "");
    });
    function activateTab(index) {
        tabs.forEach((tab, i) => {
            const isActive = i === index;
            tab.setAttribute("aria-selected", String(isActive));
            tab.setAttribute("tabindex", isActive ? "0" : "-1");
        });
        panels.forEach((panel, i) => {
            if (i === index) {
                panel.classList.add("is-active");
                panel.removeAttribute("hidden");
            }
            else {
                panel.classList.remove("is-active");
                panel.setAttribute("hidden", "");
            }
        });
    }
    tabs.forEach((tab, index) => {
        tab.addEventListener("click", () => activateTab(index));
        // Pijltoetsnavigatie (ARIA-patroon)
        tab.addEventListener("keydown", (e) => {
            let newIndex = index;
            if (e.key === "ArrowRight") {
                newIndex = (index + 1) % tabs.length;
            }
            else if (e.key === "ArrowLeft") {
                newIndex = (index - 1 + tabs.length) % tabs.length;
            }
            else if (e.key === "Home") {
                newIndex = 0;
            }
            else if (e.key === "End") {
                newIndex = tabs.length - 1;
            }
            else {
                return;
            }
            e.preventDefault();
            activateTab(newIndex);
            tabs[newIndex].focus();
        });
    });
}
/* =========================================================
   LIGHTBOX
   Bron: MDN Web Docs — KeyboardEvent.key
   https://developer.mozilla.org/en-US/docs/Web/API/KeyboardEvent/key
   ========================================================= */
function initLightbox() {
    const lightbox = document.getElementById("lightbox");
    const closeBtn = document.getElementById("lightboxClose");
    const imgEl = document.getElementById("lightboxImg");
    const titleEl = document.getElementById("lightboxTitle");
    const descEl = document.getElementById("lightboxDesc");
    const prevBtn = document.getElementById("lightboxPrev");
    const nextBtn = document.getElementById("lightboxNext");
    const galleryItems = document.querySelectorAll(".gallery-item");
    if (!lightbox || !closeBtn || !imgEl || !titleEl || !descEl || !prevBtn || !nextBtn)
        return;
    let currentIndex = 0;
    let lastFocusedElement = null;
    function renderImage(index) {
        const img = galleryImages[index];
        if (!img)
            return;
        titleEl.textContent = img.title;
        descEl.textContent = img.description;
        imgEl.setAttribute("aria-label", img.ariaLabel);
        // Vorige/volgende knoppen uitschakelen aan de randen
        prevBtn.disabled = index === 0;
        nextBtn.disabled = index === galleryImages.length - 1;
    }
    function openLightbox(index) {
        currentIndex = index;
        renderImage(currentIndex);
        lightbox.classList.add("is-open");
        lightbox.setAttribute("aria-hidden", "false");
        lastFocusedElement = document.activeElement;
        // Focus naar sluitknop sturen (a11y: focus trap)
        closeBtn.focus();
        document.body.style.overflow = "hidden";
    }
    function closeLightbox() {
        lightbox.classList.remove("is-open");
        lightbox.setAttribute("aria-hidden", "true");
        document.body.style.overflow = "";
        lastFocusedElement === null || lastFocusedElement === void 0 ? void 0 : lastFocusedElement.focus();
    }
    galleryItems.forEach((item, i) => {
        item.addEventListener("click", () => openLightbox(i));
        item.addEventListener("keydown", (e) => {
            if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                openLightbox(i);
            }
        });
    });
    closeBtn.addEventListener("click", closeLightbox);
    prevBtn.addEventListener("click", () => {
        if (currentIndex > 0) {
            currentIndex--;
            renderImage(currentIndex);
        }
    });
    nextBtn.addEventListener("click", () => {
        if (currentIndex < galleryImages.length - 1) {
            currentIndex++;
            renderImage(currentIndex);
        }
    });
    // Toetsenbordnavigatie in de lightbox
    lightbox.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
            closeLightbox();
        }
        else if (e.key === "ArrowLeft" && currentIndex > 0) {
            currentIndex--;
            renderImage(currentIndex);
        }
        else if (e.key === "ArrowRight" && currentIndex < galleryImages.length - 1) {
            currentIndex++;
            renderImage(currentIndex);
        }
    });
    // Klik op de achtergrond sluit lightbox
    lightbox.addEventListener("click", (e) => {
        if (e.target === lightbox)
            closeLightbox();
    });
}
/* =========================================================
   COPYRIGHT JAAR
   ========================================================= */
function initFooterYear() {
    const el = document.getElementById("footerYear");
    if (el) {
        el.textContent = String(new Date().getFullYear());
    }
}
/* =========================================================
   INITIALISATIE
   ========================================================= */
document.addEventListener("DOMContentLoaded", () => {
    initScrollProgress();
    initMobileMenu();
    initTabs();
    initLightbox();
    initFooterYear();
});
