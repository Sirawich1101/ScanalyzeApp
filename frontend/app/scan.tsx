/**
 * HANDOFF §4, screen 09 — Scanner
 * glass top row (X · Scanner · torch) → glass segmented (Barcode Scan / AI Meal Scan) →
 * viewfinder 301×186 at y=333 → hint line → control cluster (photo 52 · shutter 76 · flip 52)
 *
 * Reskin's viewfinder "spotlight" is a CSS `box-shadow: 0 0 0 2000px rgba(...)` trick (darken
 * everything outside the box) — RN has no such shadow spread, so it's rebuilt here as 4 dark
 * bands framing the clear viewfinder rectangle, same visual result.
 *
 * Camera permission screen is real (existing v1 logic, kept as-is). Capture/photo-pick/flip
 * are mocked — no Product Analysis screen exists yet (Group 4) to hand a real scan off to;
 * capture logs and returns, matching "no dead-end screens" without a real backend call.
 */
import { CameraView, useCameraPermissions } from "expo-camera";
import { useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Button } from "@/components/ui/Button";
import { ScannerChrome, type ScannerMode } from "@/components/ui/ScannerChrome";
import { useLanguage } from "@/lib/i18n";
import { radius, space } from "@/lib/theme/tokens";

const VIEWFINDER = { top: 333, left: 46, width: 301, height: 186 };

export default function Scan() {
  const { t } = useLanguage();
  const router = useRouter();
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [mode, setMode] = useState<ScannerMode>("barcode");
  const [torch, setTorch] = useState(false);
  const [facing, setFacing] = useState<"back" | "front">("back");

  // Still figuring out if camera permission was granted
  if (!permission) {
    return <View style={styles.screen} />;
  }

  // User hasn't granted camera permission yet - need to ask
  if (!permission.granted) {
    return (
      <SafeAreaView style={[styles.screen, styles.centerContent]}>
        <Text style={styles.permissionTitle}>{t("scanPermissionTitle")}</Text>
        <Text style={styles.permissionText}>{t("scanPermissionBody")}</Text>
        <Button title={t("scanPermissionButton")} variant="primary" onPress={requestPermission} />
      </SafeAreaView>
    );
  }

  function handleBarcodeScanned({ data }: { data: string }) {
    // Prevent firing multiple times while camera stays pointed at the same barcode
    if (scanned) return;
    setScanned(true);

    // ⚠️ ขั้นต่อไปต้องเรียก scanBarcode(data) จาก @/lib/api ซึ่งยิงไปที่ POST /api/scan
    // **ห้าม** ยิง Open Food Facts ตรงจากแอป — กติกาทีมระบุไว้ใน docs/AI_START_HERE.md หัวข้อ 5.4
    // เพราะ logic ค้นหา 3 ชั้นอยู่ที่ backend ถ้ายิงตรงจะเห็นแค่ Layer 2 (~24% ของสินค้าไทย)
    // และ logic จะแตกเป็นสองที่
    console.log("[scan] barcode:", data);

    // ยังไม่มีหน้าแสดงผล (Product Analysis เป็น Group 4) — กลับหน้าเดิมไปก่อน
    router.back();
  }

  function handleCapture() {
    console.log("[scan] capture pressed, mode:", mode);
    router.back();
  }

  return (
    <View style={styles.screen}>
      <CameraView
        style={StyleSheet.absoluteFill}
        facing={facing}
        enableTorch={torch}
        barcodeScannerSettings={{ barcodeTypes: ["ean13", "ean8"] }}
        onBarcodeScanned={mode === "barcode" && !scanned ? handleBarcodeScanned : undefined}
      />

      {/* 4-band spotlight scrim around the viewfinder — see file header note */}
      <View style={[styles.scrimBand, { top: 0, left: 0, right: 0, height: VIEWFINDER.top }]} />
      <View
        style={[
          styles.scrimBand,
          { top: VIEWFINDER.top + VIEWFINDER.height, left: 0, right: 0, bottom: 0 },
        ]}
      />
      <View
        style={[
          styles.scrimBand,
          { top: VIEWFINDER.top, left: 0, width: VIEWFINDER.left, height: VIEWFINDER.height },
        ]}
      />
      <View
        style={[
          styles.scrimBand,
          { top: VIEWFINDER.top, right: 0, width: VIEWFINDER.left, height: VIEWFINDER.height },
        ]}
      />

      <View style={[styles.viewfinder, VIEWFINDER]} pointerEvents="none">
        <View style={[styles.corner, styles.cornerTL]} />
        <View style={[styles.corner, styles.cornerTR]} />
        <View style={[styles.corner, styles.cornerBL]} />
        <View style={[styles.corner, styles.cornerBR]} />
      </View>

      {/* reskin: bottom:196 relative to the 852-tall canvas — below the viewfinder
          (viewfinder bottom is 333+186=519), not above it as an earlier pass had it.
          Not in the reskin: the dark pill behind the text — plain white text directly on a
          live feed (rather than the reskin's flat mock backdrop) reads poorly depending on
          what's behind it, so it gets the standard barcode-scanner-hint pill treatment
          instead of relying on a text shadow alone. */}
      <View style={[styles.hintWrap, { bottom: 196 }]} pointerEvents="none">
        <Text style={styles.hint}>{t("scanHint")}</Text>
      </View>

      <ScannerChrome
        mode={mode}
        onModeChange={setMode}
        torch={torch}
        onTorchToggle={() => setTorch((v) => !v)}
        onCapture={handleCapture}
        onClose={() => router.back()}
        onFlipCamera={() => setFacing((f) => (f === "back" ? "front" : "back"))}
        onPickPhoto={() => console.log("[scan] pick photo pressed")}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#0B0F0E",
  },
  centerContent: {
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  permissionTitle: {
    color: "#fff",
    fontSize: 19,
    fontWeight: "700",
    lineHeight: 30,
    textAlign: "center",
    marginBottom: 8,
  },
  permissionText: {
    color: "rgba(255,255,255,0.8)",
    lineHeight: 24,
    fontSize: 16,
    textAlign: "center",
    marginBottom: space.xl,
  },
  scrimBand: {
    position: "absolute",
    backgroundColor: "rgba(6,10,9,0.34)",
  },
  viewfinder: {
    position: "absolute",
  },
  corner: {
    position: "absolute",
    width: 44,
    height: 44,
    borderColor: "#fff",
  },
  cornerTL: { top: 0, left: 0, borderTopWidth: 3, borderLeftWidth: 3, borderTopLeftRadius: 22 },
  cornerTR: { top: 0, right: 0, borderTopWidth: 3, borderRightWidth: 3, borderTopRightRadius: 22 },
  cornerBL: { bottom: 0, left: 0, borderBottomWidth: 3, borderLeftWidth: 3, borderBottomLeftRadius: 22 },
  cornerBR: { bottom: 0, right: 0, borderBottomWidth: 3, borderRightWidth: 3, borderBottomRightRadius: 22 },
  hintWrap: {
    position: "absolute",
    left: 0,
    right: 0,
    alignItems: "center",
  },
  hint: {
    textAlign: "center",
    fontSize: 17,
    fontWeight: "600",
    color: "rgba(255,255,255,0.92)",
    backgroundColor: "rgba(11,15,14,0.55)",
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
    borderRadius: radius.pill,
    overflow: "hidden",
  },
});
