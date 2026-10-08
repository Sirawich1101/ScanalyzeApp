import "dotenv/config";
// ต้องอยู่ก่อน import อื่นทั้งหมด — ดูเหตุผลในไฟล์นั้น (เกี่ยวกับลำดับการรัน import)
import "./config/assert-env";

import express from "express";
import { productScoresRouter } from "./routes/productScores";
import { productGuidanceRouter } from "./routes/productGuidance";
import cors from "cors";
import { scanRouter } from "./routes/scan";
import { analyzeLabelRouter } from "./routes/analyzeLabel";
import { meRouter } from "./routes/me";
import { mealLogRouter } from "./routes/mealLog";
import { scanHistoryRouter } from "./routes/scanHistory";
import { serverPort } from "./config/env";
import { burstLimit } from "./lib/requestLimits";
import { randomUUID } from "node:crypto";

const app = express();
app.disable("x-powered-by");
// Configure only for a known reverse proxy; never trust arbitrary forwarded headers.
if (process.env.TRUST_PROXY_HOPS) app.set("trust proxy", Number(process.env.TRUST_PROXY_HOPS));
app.use((req, res, next) => {
  const requestId = randomUUID();
  res.setHeader("X-Request-ID", requestId);
  const start = Date.now();
  res.once("finish", () => {
    if (res.statusCode >= 500) console.error(JSON.stringify({ event: "http_error", requestId, status: res.statusCode, durationMs: Date.now() - start, method: req.method }));
  });
  next();
});
app.use(cors());
app.use(express.json());

app.get("/health", (_req, res) => res.json({ ok: true }));
app.use("/api", burstLimit());
app.use("/api", scanRouter);
app.use("/api", productScoresRouter);
app.use("/api", productGuidanceRouter);
app.use("/api", analyzeLabelRouter);
app.use("/api", meRouter);
app.use("/api", mealLogRouter);
app.use("/api", scanHistoryRouter);
app.use(((error, _req, res, _next) => {
  const status = error?.type === "entity.too.large" ? 413 : error instanceof SyntaxError ? 400 : 500;
  res.status(status).json({ error: status === 500 ? "server_error" : "invalid_request" });
}) as express.ErrorRequestHandler);

const port = serverPort();
app.listen(port, () => console.log(`Scanalyze backend running on http://localhost:${port}`));
