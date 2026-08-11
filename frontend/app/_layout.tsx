import { Stack } from "expo-router";

export default function RootLayout() {
  // ทุกหน้าวาดหัวข้อของตัวเองอยู่แล้ว ถ้าเปิด header ของ Stack ไว้
  // จะขึ้นแถบชื่อไฟล์ ("index", "about-you", ...) ทับซ้อนกับหัวข้อในหน้า
  return <Stack screenOptions={{ headerShown: false }} />;
}
