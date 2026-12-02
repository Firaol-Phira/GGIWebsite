import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";

// What fades in as it scrolls into view
const SELECTOR = [
  "main section h1",
  "main section h2",
  "main section .row > [class*='col-']",
  "main .ggi-cta",
].join(",");

// Things that already animate themselves, so they are skipped
const SKIP =
  ".ggi-hero, .news-card, .project-card, .gallery-tile, .gallery-viewer, .project-modal";

export default function ScrollEffects() {
  const { pathname } = useLocation();
  const [showTop, setShowTop] = useState(false);

  // Navbar shadow + back-to-top button
  useEffect(() => {
    const onScroll = () => {
      document.body.classList.toggle("is-scrolled", window.scrollY > 20);
      setShowTop(window.scrollY > 500);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      document.body.classList.remove("is-scrolled");
    };
  }, []);

  // Start every page at the top
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname]);

  // Reveal on scroll
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (!en.isIntersecting) return;
          const el = en.target;
          io.unobserve(el);
          el.classList.add("in");
          // Drop the helper classes afterwards so hover effects work normally
          setTimeout(() => el.classList.remove("reveal", "in"), 1000);
        });
      },
      { threshold: 0.12 },
    );

    const scan = () => {
      document.querySelectorAll(SELECTOR).forEach((el, i) => {
        if (el.dataset.rv || el.closest(SKIP) || el.querySelector(SKIP)) return;
        el.dataset.rv = "1";
        el.style.setProperty("--d", `${(i % 4) * 80}ms`);
        el.classList.add("reveal");
        io.observe(el);
      });
    };

    scan();
    // Pages that load data later (news, projects) add elements after the first scan
    const mo = new MutationObserver(() => requestAnimationFrame(scan));
    mo.observe(document.body, { childList: true, subtree: true });

    return () => {
      io.disconnect();
      mo.disconnect();
    };
  }, [pathname]);

  return (
    <button
      className={`scroll-top ${showTop ? "show" : ""}`}
      aria-label="Back to top"
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
    >
      <i className="bi bi-arrow-up" />
    </button>
  );
}
