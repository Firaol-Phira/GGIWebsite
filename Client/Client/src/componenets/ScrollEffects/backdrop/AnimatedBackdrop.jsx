import { useEffect, useRef } from "react";
import "./backdrop.css";

const GREEN = "0, 168, 107";
const GOLD = "212, 175, 55";
const LINK = 150; // max distance for a line between two dots

function AnimatedBackdrop() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const box = canvas?.parentElement;
    const ctx = canvas?.getContext?.("2d");
    if (!ctx || !box) return;

    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    let w = 0,
      h = 0,
      dots = [],
      raf = 0,
      onScreen = true;

    const wanted = () =>
      Math.min(Math.max(Math.round((w * h) / 16000), 18), 55);

    const makeDots = () => {
      dots = Array.from({ length: wanted() }, (_, i) => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.4,
        vy: (Math.random() - 0.5) * 0.4,
        r: i % 4 === 0 ? 3 : 2,
        c: i % 4 === 0 ? GOLD : GREEN,
      }));
    };

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < dots.length; i++) {
        const d = dots[i];
        if (!reduce) {
          d.x += d.vx;
          d.y += d.vy;
          if (d.x < 0 || d.x > w) d.vx *= -1;
          if (d.y < 0 || d.y > h) d.vy *= -1;
        }
        for (let j = i + 1; j < dots.length; j++) {
          const o = dots[j];
          const dist = Math.hypot(d.x - o.x, d.y - o.y);
          if (dist < LINK) {
            ctx.strokeStyle = `rgba(${d.c === GOLD || o.c === GOLD ? GOLD : GREEN}, ${(1 - dist / LINK) * 0.3})`;
            ctx.beginPath();
            ctx.moveTo(d.x, d.y);
            ctx.lineTo(o.x, o.y);
            ctx.stroke();
          }
        }
        ctx.fillStyle = `rgba(${d.c}, .15)`;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r * 2.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = `rgba(${d.c}, .9)`;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const loop = () => {
      draw();
      raf = requestAnimationFrame(loop);
    };
    const start = () => {
      if (!raf && !reduce && onScreen && !document.hidden)
        raf = requestAnimationFrame(loop);
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };

    const resize = () => {
      const nw = box.clientWidth,
        nh = box.clientHeight;
      if (!nw || !nh) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2); // sharp, but not too heavy
      const sx = w ? nw / w : 1,
        sy = h ? nh / h : 1;
      w = nw;
      h = nh;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.lineWidth = 1;
      if (!dots.length || Math.abs(dots.length - wanted()) > 10) makeDots();
      else
        dots.forEach((d) => {
          d.x *= sx;
          d.y *= sy;
        });
      draw(); // one frame, so reduced-motion users still see a still picture
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(box);

    // Pause when scrolled out of view or when the tab is hidden
    const io = new IntersectionObserver(([e]) => {
      onScreen = e.isIntersecting;
      onScreen ? start() : stop();
    });
    io.observe(box);
    const onVis = () => (document.hidden ? stop() : start());
    document.addEventListener("visibilitychange", onVis);
    start();

    return () => {
      stop();
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  return (
    <div className="ggi-backdrop" aria-hidden="true">
      <canvas ref={canvasRef} className="ggi-backdrop__canvas" />
      <div className="ggi-backdrop__glow" />
      <div className="ggi-backdrop__sweep" />
    </div>
  );
}

export default AnimatedBackdrop;
