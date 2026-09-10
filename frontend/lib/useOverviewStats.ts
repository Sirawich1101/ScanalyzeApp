/**
 * ข้อมูลสำหรับ Overview tab (แท็บที่ TabBar จองไว้ตั้งแต่ decision 16 ส.ค. 2569 แต่ไม่เคยมีจอ
 * ปลายทาง — ดูหมายเหตุยาวที่ translations.ts's overviewPeriodWeekly key)
 *
 * ⚠️ ไม่มี endpoint สรุปรวมช่วงวันที่ฝั่ง backend — GET /api/meal-log รับ ?date= ได้ทีละวันเท่านั้น
 * (docs/API_CONTRACT.md หัวข้อ 7) Weekly/Monthly ที่นี่จึงคือเรียก getMealLog(date) 7/30 ครั้งขนาน
 * กันแล้วรวมเองฝั่งนี้ ไม่ใช่ยอดที่ backend คำนวณมาให้ — เป็นทางแก้ชั่วคราวเพื่อไม่ให้ต้องรอ backend
 * ก่อนถึงจะมีจอนี้ได้เลย ทางแก้ระยะยาวคือ endpoint สรุปรวมช่วงวันที่จริง (ต้องคุยกับ Sirawich ก่อน
 * ตาม engineering-notes.md's "team boundary discipline") ยิ่ง Monthly (30 คำขอพร้อมกันทุกครั้งที่
 * จอนี้ focus) ยิ่งเป็นภาระ backend ที่ไม่ควรอยู่แบบนี้ถาวร
 */
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";

import { ApiRequestError, getMealLog } from "./api";
import type { MealLogResponse } from "./types";

export type OverviewPeriod = "daily" | "weekly" | "monthly";

export const OVERVIEW_PERIOD_DAYS: Record<OverviewPeriod, number> = {
  daily: 1,
  weekly: 7,
  monthly: 30,
};

export interface OverviewSummary {
  days: number;
  /** จำนวนเอนทรีรวมทั้งช่วง (ผลรวม entries.length ของทุกวันที่ดึงมา) */
  entryCount: number;
  /** null = ไม่มีวันไหนในช่วงมีค่านี้เลยสักเอนทรี ต่างจาก 0 ที่วัดได้จริง — เดียวกับ
   * MealLogResponse.summary แต่ละวัน (ดู types.ts) แค่รวมข้ามหลายวัน */
  cal: number | null;
  protein: number | null;
  carbs: number | null;
  fiber: number | null;
  /** สัดส่วนเอนทรีที่เป็น NOVA 4 ทั้งช่วง นับจาก entry.nova ตรงๆ ทีละเอนทรี ไม่ได้ถัวเฉลี่ยจาก
   * summary.upfPercent ของแต่ละวัน (ถัวเฉลี่ยเปอร์เซ็นต์ที่ปัดเศษมาแล้วจะคลาดเคลื่อนสะสมได้) —
   * null เมื่อไม่มีเอนทรีเลยทั้งช่วง (หารด้วยศูนย์ไม่ได้จริง)
   */
  upfPercent: number | null;
}

export type OverviewStatus = "loading" | "error" | "ready";

export interface OverviewState {
  status: OverviewStatus;
  errorInfo: { code: string; message: string } | null;
  summary: OverviewSummary | null;
  reload: () => void;
}

/** วันที่ปฏิทินกรุงเทพฯ (UTC+7 คงที่ ไม่มี DST — กติกาเดียวกับที่ backend ใช้กำหนด "วันนี้" เริ่มต้น
 * ของ GET /api/meal-log) ของ N วันก่อนวันนี้ (0 = วันนี้) — ใช้ offset ตรงๆ แทน timezone ของเครื่อง
 * เพราะผู้ใช้ทั้งหมดอยู่ไทยแต่เครื่องอาจตั้ง timezone อื่นไว้ */
function bangkokDateString(daysAgo: number): string {
  const BANGKOK_OFFSET_MS = 7 * 60 * 60 * 1000;
  const DAY_MS = 24 * 60 * 60 * 1000;
  const shifted = new Date(Date.now() + BANGKOK_OFFSET_MS - daysAgo * DAY_MS);
  return shifted.toISOString().slice(0, 10);
}

/** null + null = null (ไม่มีวันไหนมีค่านี้เลย) — ไม่ใช่ 0 ที่แปลว่า "รวมแล้วได้ศูนย์จริง" */
function sumNullable(a: number | null, b: number | null): number | null {
  if (a === null && b === null) return null;
  return (a ?? 0) + (b ?? 0);
}

export function useOverviewStats(period: OverviewPeriod): OverviewState {
  const [status, setStatus] = useState<OverviewStatus>("loading");
  const [errorInfo, setErrorInfo] = useState<{ code: string; message: string } | null>(null);
  const [summary, setSummary] = useState<OverviewSummary | null>(null);

  const load = useCallback(() => {
    setStatus("loading");
    setErrorInfo(null);

    const days = OVERVIEW_PERIOD_DAYS[period];
    const dates = Array.from({ length: days }, (_, i) => bangkokDateString(i));

    Promise.all(dates.map((date) => getMealLog(date)))
      .then((responses: MealLogResponse[]) => {
        let cal: number | null = null;
        let protein: number | null = null;
        let carbs: number | null = null;
        let fiber: number | null = null;
        let entryCount = 0;
        let nova4Count = 0;

        for (const res of responses) {
          cal = sumNullable(cal, res.summary.cal);
          protein = sumNullable(protein, res.summary.protein);
          carbs = sumNullable(carbs, res.summary.carbs);
          fiber = sumNullable(fiber, res.summary.fiber);
          entryCount += res.entries.length;
          for (const entry of res.entries) {
            if (entry.nova === 4) nova4Count++;
          }
        }

        setSummary({
          days,
          entryCount,
          cal,
          protein,
          carbs,
          fiber,
          upfPercent: entryCount > 0 ? (nova4Count / entryCount) * 100 : null,
        });
        setStatus("ready");
      })
      .catch((err) => {
        setErrorInfo({
          code: err instanceof ApiRequestError ? err.code : "network_error",
          message: err instanceof ApiRequestError ? err.message : String(err),
        });
        setStatus("error");
      });
  }, [period]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  return { status, errorInfo, summary, reload: load };
}
