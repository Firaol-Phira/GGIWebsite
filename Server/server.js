require("dotenv").config();
const path = require("path");
const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const rateLimit = require("express-rate-limit");
const pool = require("./src/config/db");
const errorHandler = require("./src/middleware/errorHandler");
const chapaController = require("./src/controllers/chapaController");

const app = express();
app.set("trust proxy", 1);

app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_URL }));
app.use(
  express.json({
    limit: "2mb",
    verify: (req, res, buf) => {
      if (req.originalUrl.startsWith("/api/chapa/webhook")) req.rawBody = buf;
    },
  }),
);

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", service: "Goal Gate API" });
});

app.get("/api/chapa/return", chapaController.returnRedirect);
// Public: Chapa's servers call this (no login). Rate limited.
app.post(
  "/api/chapa/webhook",
  rateLimit({ windowMs: 60 * 1000, max: 120 }),
  chapaController.webhook,
);

app.use("/api/auth", require("./src/routes/auth"));
app.use("/api/users", require("./src/routes/users"));
app.use("/api/members", require("./src/routes/members"));
app.use("/api/settings", require("./src/routes/settings"));
app.use("/api/payments", require("./src/routes/payments"));
app.use("/api/contact", require("./src/routes/contact"));
// Only the gallery and project folders are public
app.use(
  "/uploads/gallery",
  express.static(path.join(__dirname, "uploads", "gallery"), { maxAge: "7d" }),
);
app.use("/api/gallery", require("./src/routes/gallery"));
app.use(
  "/uploads/projects",
  express.static(path.join(__dirname, "uploads", "projects"), { maxAge: "7d" }),
);
app.use("/api/projects", require("./src/routes/projects"));
app.use("/api/announcements", require("./src/routes/announcements"));

app.use(errorHandler);

const PORT = process.env.PORT || 5000;

(async () => {
  try {
    await pool.query("SELECT 1");
    console.log("MySQL connected");
    app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
  } catch (err) {
    console.error("Startup failed:", err.message);
    process.exit(1);
  }
})();
