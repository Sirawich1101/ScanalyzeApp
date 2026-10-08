/**
 * HANDOFF §4, screen 09 — Scanner
 * glass top row (X · Scanner · torch) → glass segmented (Barcode Scan / AI Meal Scan) →
 * viewfinder 301×186 at y=333 → hint line → control cluster (photo 52 · shutter 76 · flip 52)
 *
 * Reskin's viewfinder "spotlight" is a CSS `box-shadow: 0 0 0 2000px rgba(...)` trick (darken
 * everything outside the box) — RN has no such shadow spread, so it's rebuilt here as 4 dark
 * bands framing the clear viewfinder rectangle, same visual result.
 *
 * Camera permission screen is real (existing v1 logic, kept as-is).
 *
 * Wired to the real backend (PROMPT K): barcode auto-detect calls scanBarcode(), the AI Meal
 * Scan shutter calls analyzeLabel() with a real captured photo. Both paths normalize their
 * (differently-shaped) response into one AnalysisResult (lib/types.ts) before navigating to
 * /product-analysis, so that screen only ever handles one shape regardless of source.
 *
 * status ("idle" | "loading" | "error") drives both ScannerChrome's shutter-ring color (via its
 * existing status prop) and a translucent overlay card on top of everything else — colors here
 * are intentionally hardcoded near-white/black rather than theme tokens, matching the existing,
 * deliberate precedent already documented in ScannerChrome.tsx (camera-overlay chrome isn't
 * theme-aware, since a live camera feed underneath makes light/dark app theming meaningless —
 * this is the one screen area exempt from the "no hardcoded colors" rule, not an oversight).
 */
import { CameraView, useCameraPermissions } from "expo-camera";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Alert, Image, Linking, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { ScannerChrome, type ScannerMode } from "@/components/ui/ScannerChrome";
import { analyzeLabel, ApiRequestError, scanBarcode } from "@/lib/api";
import { useLanguage } from "@/lib/i18n";
import { radius, space } from "@/lib/theme/tokens";
import type { AnalysisResult, AnalyzeLabelResponse, ScanResponse } from "@/lib/types";
import { labelAnalysis } from "@/lib/labelAnalysis";


type ScanUiStatus = "idle" | "loading" | "error";

/** ScanResponse (found:true เท่านั้น) → AnalysisResult ที่ /product-analysis ใช้ */
function fromScanResponse(res: ScanResponse): AnalysisResult | null {
  if (!res.found || !res.product) return null;
  const product = res.product;

  return {
    source: "barcode",
    barcode: product.barcode,
    name: product.name,
    // brand/nutriscoreGrade ไม่มีเสมอ (ดูหมายเหตุที่ Product ใน lib/types.ts — cache hit จาก
    // Supabase ไม่มี 2 ฟิลด์นี้เลยตอนนี้) undefined → null ตรงๆ ไม่เดาเป็นค่าอื่น
    brand: product.brand ?? null,
    imageUrl: product.imageUrl,
    ingredients: product.ingredients,
    ingredientsEn: res.ingredientsEn ?? [],
    ingredientsTh: res.ingredientsTh ?? [],
    novaGroup: product.novaGroup,
    trafficLight: product.trafficLight,
    nutriscoreGrade: product.nutriscoreGrade ?? null,
    allergensInProduct: product.allergensInProduct,
    allergensVerified: product.allergensVerified,
    allergenCheckStatus: res.allergenCheckStatus ?? "not_logged_in",
    myAllergenMatches: res.myAllergenMatches ?? null,
    upfExplainerEn: res.upfExplainerEn ?? "",
    upfExplainerTh: res.upfExplainerTh ?? "",
    keyNotes: res.keyNotes ?? [],
    nutrimentsAvailable: res.nutrimentsAvailable ?? false,
  };
}

/** AnalyzeLabelResponse → AnalysisResult — ไม่มี product ห่อ ไม่มีชื่อสินค้า ไม่มี nutriscore เลย */
function fromAnalyzeLabelResponse(res: AnalyzeLabelResponse, unidentifiedLabel: string, context?: AnalysisResult | null): AnalysisResult {
  return labelAnalysis(res, unidentifiedLabel, context);
}

function errorMessageOf(err: unknown): string {
  if (err instanceof ApiRequestError) return err.message;
  if (err instanceof Error) return err.message;
  return String(err);
}

export default function Scan() {
  const params = useLocalSearchParams<{ labelContext?: string; mode?: string }>();
  const initialContext = useMemo<AnalysisResult | null>(() => {
    try { return params.labelContext ? JSON.parse(params.labelContext) : null; } catch { return null; }
  }, [params.labelContext]);
  const { width, height } = useWindowDimensions();
  const frameWidth = Math.min(340, width - 64);
  const VIEWFINDER = { top: Math.max(200, height * 0.39), left: (width - frameWidth) / 2, width: frameWidth, height: Math.min(186, height * 0.22) };
  const { t, language } = useLanguage();
  const th = language === "th";
  const router = useRouter();
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [mode, setMode] = useState<ScannerMode>(params.mode === "label" ? "aiMeal" : "barcode");
  const [labelContext, setLabelContext] = useState<AnalysisResult | null>(initialContext);
  const [lastBarcode, setLastBarcode] = useState<string | null>(initialContext?.barcode ?? null);
  const [torch, setTorch] = useState(false);
  const [facing, setFacing] = useState<"back" | "front">("back");
  const [status, setStatus] = useState<ScanUiStatus>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [productMissing, setProductMissing] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const generation = useRef(0);
  const [focused, setFocused] = useState(false);
  useEffect(() => {
    if (status !== "loading") return;
    const start = Date.now();
    const timer = setInterval(() => setElapsed(Math.floor((Date.now() - start) / 1000)), 1000);
    return () => clearInterval(timer);
  }, [status]);
  const cameraRef = useRef<CameraView>(null);
  // guard ด้วย ref ไม่ใช่ state เพราะ setState ไม่ sync — กดชัตเตอร์รัวๆ สองครั้งในติ๊กเดียวกัน
  // จะอ่าน status เดิม (ยังเป็น "idle") ได้ทั้งคู่ ยิง analyzeLabel() ซ้อนกันสองคำขอ
  const inFlightRef = useRef(false);

  // กลับมาจอนี้ทุกครั้ง (เช่นกด "Scan Another" ที่ product-analysis แล้ว router.back() มา) ต้อง
  // เคลียร์ scanned/status ให้กลับมาสแกนต่อได้จริง — ไม่งั้น scanned ที่ค้างเป็น true จากรอบก่อน
  // จะปิด onBarcodeScanned ตลอดไป เพราะ Stack navigator ไม่ remount component เดิมตอน back()
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      setScanned(false);
      setPreview(null);
      setStatus("idle");
      setErrorMessage(null);
      setProductMissing(false);
      setLabelContext(initialContext);
      setLastBarcode(initialContext?.barcode ?? null);
      setMode(params.mode === "label" ? "aiMeal" : "barcode");
      inFlightRef.current = false;
      return () => { generation.current += 1; setFocused(false); };
    }, [initialContext, params.mode])
  );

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
        <Button title={permission.canAskAgain ? t("scanPermissionButton") : (th ? "เปิดการตั้งค่า" : "Open settings")} variant="primary" onPress={permission.canAskAgain ? requestPermission : () => Linking.openSettings()} />
      </SafeAreaView>
    );
  }

  function goToAnalysis(result: AnalysisResult) {
    router.push({ pathname: "/product-analysis", params: { result: JSON.stringify(result) } });
  }

  function resetAfterError() {
    setProductMissing(false);
    setStatus("idle");
    setErrorMessage(null);
    setScanned(false);
    setPreview(null);
  }

  async function handleBarcodeScanned({ data }: { data: string }) {
    // Prevent firing multiple times while camera stays pointed at the same barcode
    if (scanned || inFlightRef.current) return;
    inFlightRef.current = true;
    setScanned(true);
    setElapsed(0);
    setStatus("loading");
    const requestGeneration = generation.current;

    try {
      const response = await scanBarcode(data);
      if (requestGeneration !== generation.current) return;
      const result = fromScanResponse(response);

      if (!result) {
        setLastBarcode(data);
        setProductMissing(true);
        // found:false ไม่ใช่ error ตาม API_CONTRACT.md — แต่ยังไม่มีที่ให้ไปต่อ (Product Analysis
        // ต้องมีผลจริงถึงจะเปิดได้) ใช้ overlay เดียวกับ error เพื่อความสม่ำเสมอของ UI ผู้ใช้เห็น
        // แค่ "ทำต่อไม่ได้ ลองใหม่ได้" — response.message เป็นภาษาไทยพร้อมแสดงผลอยู่แล้ว
        setStatus("error");
        setErrorMessage(response.message ?? null);
        return;
      }

      setStatus("idle");
      goToAnalysis(result);
    } catch (err) {
      if (requestGeneration !== generation.current) return;
      setStatus("error");
      setErrorMessage(errorMessageOf(err));
    } finally {
      if (requestGeneration === generation.current) inFlightRef.current = false;
    }
  }

  async function handleCapture() {
    if (inFlightRef.current) return;
    Alert.alert(
      th ? "ส่งภาพให้ OpenAI?" : "Send this photo to OpenAI?",
      th ? "ส่งภาพฉลากผ่าน Scanalyze ให้ OpenAI วิเคราะห์ตามเงื่อนไขบริการ เราไม่เก็บไฟล์ภาพ หลีกเลี่ยงใบหน้าและข้อมูลส่วนตัว AI อาจผิด ตรวจฉลากจริงเสมอ" : "Scanalyze sends your label photo to OpenAI under its service terms. We do not store the photo. Avoid faces and personal data. AI can be wrong; check the label.",
      [{ text: th ? "ยกเลิก" : "Cancel", style: "cancel" }, { text: th ? "ยินยอมและถ่ายภาพ" : "Agree and capture", onPress: captureWithConsent }],
    );
  }

  async function captureWithConsent() {
    // ScannerChrome เองปิดปุ่มชัตเตอร์ (disabled + ไม่ยิง onPress) ตอนโหมด barcode อยู่แล้ว —
    // ฟังก์ชันนี้จึงไม่ต้องเช็ค mode ซ้ำอีกชั้น เหลือแค่ guard คำขอซ้อนที่ยังจำเป็นจริง
    // guard ด้วย inFlightRef ไม่ใช่ status === "loading" — สองแตะเร็วๆ ในติ๊กเดียวกันอ่าน status
    // ที่ยังไม่ re-render ได้ทั้งคู่ ต้องใช้ ref ที่ set แบบ synchronous กันคำขอซ้อน
    if (inFlightRef.current) return;
    inFlightRef.current = true;

    setElapsed(0);
    setStatus("loading");
    const requestGeneration = generation.current;
    try {
      const photo = await cameraRef.current?.takePictureAsync({ quality: 0.7 });
      if (!photo) throw new Error("ถ่ายรูปไม่สำเร็จ กรุณาลองใหม่");
      if (requestGeneration !== generation.current) return;
      setPreview(photo.uri);

      const barcode = labelContext?.barcode ?? lastBarcode;
      const response = await analyzeLabel({ uri: photo.uri, name: "label.jpg", type: "image/jpeg" }, barcode ?? undefined);
      if (requestGeneration !== generation.current) return;
      const result = fromAnalyzeLabelResponse(response, t("unidentifiedProductFromPhoto"), labelContext);
      result.barcode = barcode;
      setStatus("idle");
      goToAnalysis(result);
    } catch (err) {
      if (requestGeneration !== generation.current) return;
      setStatus("error");
      setErrorMessage(errorMessageOf(err));
    } finally {
      if (requestGeneration === generation.current) inFlightRef.current = false;
    }
  }

  return (
    <View style={styles.screen}>
      <CameraView
        ref={cameraRef}
        active={focused && !preview}
        style={StyleSheet.absoluteFill}
        facing={facing}
        enableTorch={torch}
        barcodeScannerSettings={{ barcodeTypes: ["ean13", "ean8"] }}
        onBarcodeScanned={mode === "barcode" && !scanned && status === "idle" ? handleBarcodeScanned : undefined}
      />
      {preview ? <Image source={{ uri: preview }} style={StyleSheet.absoluteFill} resizeMode="cover" accessibilityLabel={th ? "ภาพฉลากที่กำลังวิเคราะห์" : "Captured label"} /> : null}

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
        <Text style={[styles.hint, { lineHeight: 26, marginHorizontal: 24 }]}>{mode === "barcode" ? (th ? "เล็งบาร์โค้ดในกรอบ • สแกนอัตโนมัติ" : "Align the barcode • Scans automatically") : (th ? "ถ่ายส่วนผสมและตารางโภชนาการให้ชัด\nไม่มีตารางก็บันทึกอาหารได้" : "Capture ingredients and nutrition clearly\nNo nutrition panel? You can still log it.")}</Text>
      </View>

      <ScannerChrome
        mode={mode}
        onModeChange={(next) => { if (inFlightRef.current) return; resetAfterError(); if (next === "barcode") { setLastBarcode(null); setLabelContext(null); } setMode(next); }}
        torch={torch}
        onTorchToggle={() => setTorch((v) => !v)}
        onCapture={handleCapture}
        onClose={() => router.back()}
        onFlipCamera={() => setFacing((f) => (f === "back" ? "front" : "back"))}
        // Photo-library control is hidden until a real picker is connected.
        status={status === "error" ? "error" : status === "loading" ? "scanning" : "idle"}
      />

      {status === "loading" ? (
        <View style={styles.overlayCenter} pointerEvents="none">
          <View style={styles.overlayCard}>
            <ActivityIndicator color="#FAFAF8" size="large" />
            <Text style={styles.overlayText}>{t("scanAnalyzing")}</Text>
            <Text style={[styles.overlayText, { fontSize: 14, lineHeight: 22 }]}>{th ? `รอแล้ว ${elapsed} วินาที • ไม่ต้องถ่ายซ้ำ` : `${elapsed}s elapsed • No need to capture again`}</Text>
            {elapsed >= 15 ? <Text style={[styles.overlayText, { fontSize: 14 }]}>{th ? "ยังรอผลจากเซิร์ฟเวอร์ คุณสามารถปิดหน้านี้ได้" : "Still waiting for the server. You can close this screen."}</Text> : null}
          </View>
        </View>
      ) : null}

      {status === "error" ? (
        <View style={styles.overlayCenter}>
          <View style={[styles.overlayCard, { backgroundColor: "rgba(11,15,14,0.9)" }]}>
            <Icon name="exclamationmark.triangle" size={32} color="#FF6B57" />
            <Text style={styles.overlayTitle}>{productMissing ? (th ? "ยังไม่มีข้อมูลสินค้านี้" : "Product not found") : t("scanErrorTitle")}</Text>
            {errorMessage ? <Text style={styles.overlayText}>{errorMessage}</Text> : null}
            <View style={styles.overlayButtonRow}>
              <View style={{ width: "100%" }}>
                <Button title={t("back")} variant="secondary" onPress={() => router.back()} />
              </View>
              <View style={{ width: "100%" }}>
                <Button title={productMissing ? (th ? "ถ่ายฉลากด้วย AI" : "Scan label with AI") : t("retry")} variant="primary" onPress={() => { resetAfterError(); if (productMissing) setMode("aiMeal"); }} />
              </View>
            </View>
          </View>
        </View>
      ) : null}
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
  overlayCenter: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: space.xl,
  },
  overlayCard: {
    width: "100%",
    maxWidth: 320,
    alignItems: "center",
    gap: space.sm,
    padding: space.xl,
    borderRadius: radius.card,
    backgroundColor: "rgba(11,15,14,0.72)",
  },
  overlayTitle: {
    lineHeight: 28,
    color: "#FAFAF8",
    fontSize: 17,
    fontWeight: "700",
    textAlign: "center",
  },
  overlayText: {
    lineHeight: 24,
    color: "rgba(250,250,248,0.85)",
    fontSize: 15,
    textAlign: "center",
  },
  overlayButtonRow: {
    flexDirection: "column",
    gap: space.sm,
    marginTop: space.sm,
    alignSelf: "stretch",
  },
});
