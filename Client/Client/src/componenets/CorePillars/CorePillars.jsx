import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import "./CorePillars.css";

const STEPS = [
  {
    icon: "bi-people-fill",
    title: "Gratitude for Every Contributor",
    text: "We honor the members, volunteers, and community elders whose steady support and wisdom turn shared goals into real progress.",
  },
  {
    icon: "bi-graph-up-arrow",
    title: "Sharing in what we build",
    text: "Our institution grow because members stand together and the progress belongs to the community that built it.",
  },
  {
    icon: "bi-bank2",
    title: "Stewardship & Integrity",
    text: "Goal Gate Institution is built on honest governance—every contribution, project, and decision is handled with public accountability.",
  },
  {
    icon: "bi-globe2",
    title: "Community-Centered Impact",
    text: "Through local micro-business initiatives and collective discipline, GGI works to uplift families, partners, and the broader community.",
  },
];

const FACTS = [
  { to: 25, suffix: "", label: "Founders who started from zero together" },
  { to: 0, suffix: "", label: "Starting point, built from ground up" },
  { to: 100, suffix: "%", label: "Trust & hope as we grow into success" },
];

// Becomes true once, when the element scrolls into view
function useInView(threshold = 0.2) {
  const ref = useRef(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!("IntersectionObserver" in window)) {
      setSeen(true);
      return;
    }
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setSeen(true);
          io.disconnect();
        }
      },
      { threshold },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [threshold]);
  return [ref, seen];
}

// Number that counts up when it becomes visible
function Count({ to, suffix = "", run }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!run) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setN(to);
      return;
    }
    let raf, start;
    const step = (t) => {
      start = start ?? t;
      const p = Math.min((t - start) / 1400, 1);
      setN(Math.round(to * (1 - Math.pow(1 - p, 3)))); // slows down at the end
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [run, to]);
  return (
    <>
      {n}
      {suffix}
    </>
  );
}

function CorePillars() {
  const [head, headIn] = useInView(0.3);
  const [grid, gridIn] = useInView(0.15);
  const [facts, factsIn] = useInView(0.4);
  const [call, callIn] = useInView(0.3);

  return (
    <section className="ggi-pillars">
      <div className="container">
        {/* Header */}
        <div ref={head} className={`pl-head ${headIn ? "pl-in" : ""}`}>
          <span className="pl-badge">Who we are & what we honor</span>
          <h2 className="pl-title">
            An institution rooted in<span> trust and gratitude</span>
          </h2>
          <p className="pl-lead">
            Goal Gate Institution stands for transparent stewardship, collective
            responsibility, and deep appreciation for every person and partner
            strengthening our shared mission.
          </p>
        </div>

        {/* Steps */}
        <ol ref={grid} className={`pl-steps ${gridIn ? "pl-in" : ""}`}>
          {STEPS.map((s, i) => (
            <li className="pl-step" style={{ "--i": i }} key={s.title}>
              <span className="pl-num">0{i + 1}</span>
              <span className="pl-icon">
                <i className={`bi ${s.icon}`} />
              </span>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </li>
          ))}
        </ol>

        {/* Facts */}
        <div ref={facts} className={`pl-facts ${factsIn ? "pl-in" : ""}`}>
          {FACTS.map((f, i) => (
            <div className="pl-fact" style={{ "--i": i }} key={f.label}>
              <strong>
                <Count to={f.to} suffix={f.suffix} run={factsIn} />
              </strong>
              <span>{f.label}</span>
            </div>
          ))}
        </div>

        {/* Call to action */}
        <div ref={call} className={`pl-call ${callIn ? "pl-in" : ""}`}>
          <div className="pl-call-text">
            <span className="pl-call-tag">With gratitude to our community</span>
            <h3>Thank you to everyone walking this path with GGI</h3>
            <p>
              To our members, advisors, committee leaders, and supporters—your
              integrity and partnership make every milestone possible.
            </p>
          </div>
          <div className="pl-call-actions">
            <Link to="/about" className="pl-btn pl-btn--gold">
              Explore our mission
            </Link>
            <Link to="/contact" className="pl-btn pl-btn--line">
              Connect with us
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

export default CorePillars;
