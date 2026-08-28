import "dotenv/config";
// ต้องอยู่ก่อน import อื่นทั้งหมด — ดูเหตุผลในไฟล์นั้น (เกี่ยวกับลำดับการรัน import)
import "./config/assert-env";

import express from "express";
import cors from "cors";
import { scanRouter } from "./routes/scan";
import { analyzeLabelRouter } from "./routes/analyzeLabel";
import { meRouter } from "./routes/me";
import { mealLogRouter } from "./routes/mealLog";
import { serverPort } from "./config/env";

const app = express();
app.use(cors());
app.use(express.json());

app.get("/health", (_req, res) => res.json({ ok: true }));
app.use("/api", scanRouter);
app.use("/api", analyzeLabelRouter);
app.use("/api", meRouter);
app.use("/api", mealLogRouter);

const port = serverPort();
app.listen(port, () => console.log(`Scanalyze backend running on http://localhost:${port}`));
