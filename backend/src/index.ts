import "dotenv/config";
import express from "express";
import cors from "cors";
import { scanRouter } from "./routes/scan";
import { analyzeLabelRouter } from "./routes/analyzeLabel";

const app = express();
app.use(cors());
app.use(express.json());

app.get("/health", (_req, res) => res.json({ ok: true }));
app.use("/api", scanRouter);
app.use("/api", analyzeLabelRouter);

const port = process.env.PORT ?? 4000;
app.listen(port, () => console.log(`Scanalyze backend running on http://localhost:${port}`));
