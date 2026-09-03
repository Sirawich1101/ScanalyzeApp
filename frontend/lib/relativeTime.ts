import type { TranslationKey } from "./i18n/translations";

/**
 * "5 hours ago" แบบ Home's recent-scans (K.6) — ไม่เคยมีของแบบนี้ในแอปมาก่อน (meal-log.tsx's
 * timeLabel เป็นเวลาแบบนาฬิกา "2:30 PM" ไม่ใช่เวลาสัมพัทธ์) ระบบ i18n นี้ไม่มี interpolation
 * (t(key) คืน string ตรงๆ ไม่รับพารามิเตอร์) จึงต่อเลข+หน่วยเอาเอง (เลขเป็นสากลอยู่แล้ว ไม่ต้องแปล)
 * แทนที่จะพยายามยัด "5 hours ago" ทั้งประโยคเป็น key เดียว (ทำไม่ได้จริงเพราะเลขไม่คงที่)
 */
export function formatRelativeTime(iso: string, t: (key: TranslationKey) => string, now: Date = new Date()): string {
  const diffMs = now.getTime() - new Date(iso).getTime();
  const diffMin = Math.floor(diffMs / 60000);

  if (diffMin < 1) return t("timeJustNow");
  if (diffMin < 60) return `${diffMin} ${t("timeMinutesAgoSuffix")}`;

  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} ${t("timeHoursAgoSuffix")}`;

  const diffDay = Math.floor(diffHr / 24);
  if (diffDay === 1) return t("timeYesterday");
  if (diffDay < 7) return `${diffDay} ${t("timeDaysAgoSuffix")}`;

  // เกิน 1 สัปดาห์ — ไม่เคยมีเคสจริงตอนนี้ (Home แสดงแค่ 2 แถวล่าสุด) แต่กันไว้ไม่ให้ขึ้นเป็นตัวเลข
  // วันที่ไม่มีที่สิ้นสุด (เช่น "45 days ago") ซึ่งอ่านแปลกกว่าวันที่จริงไปแล้ว
  return new Date(iso).toLocaleDateString();
}
