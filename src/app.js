const express = require("express");
const cors    = require("cors");
const helmet  = require("helmet");
const morgan  = require("morgan");

const userRoutes             = require("./routes/userRoutes");
const { errorHandler, notFound } = require("./middleware/errorHandler");

function createApp() {
  const app = express();

  // ── Security & utility middleware ────────────────────────────────────────────
  app.use(helmet());
  app.use(cors());
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  if (process.env.NODE_ENV !== "test") {
    app.use(morgan("dev"));
  }

  // ── Health check ─────────────────────────────────────────────────────────────
  app.get("/health", (_req, res) =>
    res.json({ success: true, status: "ok", timestamp: new Date().toISOString() })
  );

  // ── API routes ───────────────────────────────────────────────────────────────
  app.use("/users", userRoutes);

  // ── Error handling ───────────────────────────────────────────────────────────
  app.use(notFound);
  app.use(errorHandler);

  return app;
}

module.exports = createApp;
