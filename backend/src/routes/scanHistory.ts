import { Router } from "express";

import { getUserIdFromRequest } from "../lib/auth";
import { buildScanHistoryResponse } from "../services/scanHistoryResponse";
import { getRecentScans } from "../services/scanHistoryStore";

export const scanHistoryRouter = Router();

// ดึงดิบมากกว่าที่จะโชว์จริง (DISPLAY_LIMIT) เพราะสแกนซ้ำสินค้าเดิม (เคสเดโมจริง) กิน raw row ไปหลาย
// แถวโดยไม่เพิ่มบาร์โค้ดที่ไม่ซ้ำเลยสักอัน — ตัวเลขนี้คือ "สแกนซ้ำติดกันได้กี่ครั้งก่อนจะเริ่มไม่เจอ
// สินค้าอื่นที่สแกนไปก่อนหน้า" ไม่ใช่ค่าที่ผูกกับ DISPLAY_LIMIT ตรงๆ — 20 กว้างพอสำหรับการใช้งานจริง/
// เดโมโดยไม่ต้องดึงประวัติทั้งหมดของผู้ใช้ทุกครั้งที่เปิด Home
const RAW_FETCH_LIMIT = 20;

// HANDOFF §4 screen 07 — "2 recent scan rows" ตายตัวตาม layout ไม่ใช่ค่าที่ต้องเดา
const DISPLAY_LIMIT = 2;

scanHistoryRouter.get("/scan-history", async (req, res) => {
  const userId = await getUserIdFromRequest(req.headers.authorization);
  if (!userId) {
    return res.status(401).json({ error: "unauthorized", message: "กรุณาเข้าสู่ระบบก่อนใช้งาน" });
  }

  try {
    const rows = await getRecentScans(userId, RAW_FETCH_LIMIT);
    return res.status(200).json(buildScanHistoryResponse(rows, DISPLAY_LIMIT));
  } catch (err) {
    console.error("[scan-history] อ่านประวัติการสแกนไม่สำเร็จ", err);
    return res.status(500).json({ error: "server_error", message: "เกิดข้อผิดพลาดในระบบ" });
  }
});
