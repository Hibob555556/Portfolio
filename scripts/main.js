const yearNode = document.querySelector("#year");
if (yearNode) {
    yearNode.textContent = new Date().getFullYear();
}

const header = document.querySelector(".site-header");
const revealItems = document.querySelectorAll("[data-reveal]");
const glowCards = document.querySelectorAll(
    ".hero-copy, .project-card, .stack-panel, .about-card, .site-footer"
);

const syncHeaderState = () => {
    if (!header) {
        return;
    }

    header.classList.toggle("is-scrolled", window.scrollY > 18);
};

syncHeaderState();
window.addEventListener("scroll", syncHeaderState, { passive: true });

const motion = matchMedia("(prefers-reduced-motion: no-preference)");
if (motion.matches && "IntersectionObserver" in window) {
    const observer = new IntersectionObserver(entries => {
        for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            entry.target.classList.add("enter-view");
            observer.unobserve(entry.target);
        }
    });
    for (const item of revealItems) {
        if (item.getBoundingClientRect().top >= innerHeight) observer.observe(item);
    }
}

const finePointer = matchMedia("(hover: hover) and (pointer: fine)");
for (const card of glowCards) {
    let frame;
    card.addEventListener("pointermove", event => {
        if (!motion.matches || !finePointer.matches || event.pointerType === "touch") return;
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => {
            const rect = card.getBoundingClientRect();
            card.style.setProperty("--glow-x", (event.clientX - rect.left - rect.width / 2) * 0.18 + "px");
            card.style.setProperty("--glow-y", (event.clientY - rect.top - rect.height / 2) * 0.18 + "px");
        });
    });
    card.addEventListener("pointerleave", () => {
        cancelAnimationFrame(frame);
        card.style.removeProperty("--glow-x");
        card.style.removeProperty("--glow-y");
    });
}
