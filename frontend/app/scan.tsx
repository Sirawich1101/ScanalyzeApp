import { CameraView, useCameraPermissions } from "expo-camera";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useLanguage } from "@/lib/i18n";

export default function Scan() {
  const { t } = useLanguage();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);

  // Still figuring out if camera permission was granted
  if (!permission) {
    return <View style={styles.screen} />;
  }

  // User hasn't granted camera permission yet - need to ask
  if (!permission.granted) {
    return (
      <View style={[styles.screen, styles.centerContent]}>
        <Text style={styles.permissionTitle}>{t("scanPermissionTitle")}</Text>
        <Text style={styles.permissionText}>{t("scanPermissionBody")}</Text>
        <Pressable style={styles.permissionButton} onPress={requestPermission}>
          <Text style={styles.permissionButtonText}>{t("scanPermissionButton")}</Text>
        </Pressable>
      </View>
    );
  }

  const handleBarcodeScanned = ({ data }: { data: string }) => {
    // Prevent firing multiple times while camera stays pointed at the same barcode
    if (scanned) return;
    setScanned(true);

    // ⚠️ ขั้นต่อไปต้องเรียก scanBarcode(data) จาก @/lib/api ซึ่งยิงไปที่ POST /api/scan
    // **ห้าม** ยิง Open Food Facts ตรงจากแอป — กติกาทีมระบุไว้ใน docs/AI_START_HERE.md หัวข้อ 5.4
    // เพราะ logic ค้นหา 3 ชั้นอยู่ที่ backend ถ้ายิงตรงจะเห็นแค่ Layer 2 (~24% ของสินค้าไทย)
    // และ logic จะแตกเป็นสองที่
    console.log("[scan] barcode:", data);

    // ยังไม่มีหน้าแสดงผล — กลับหน้าเดิมไปก่อน
    router.back();
  };

  return (
    <View style={styles.screen}>
      <CameraView
        style={StyleSheet.absoluteFillObject}
        facing="back"
        barcodeScannerSettings={{
          barcodeTypes: ["ean13", "ean8"],
        }}
        onBarcodeScanned={scanned ? undefined : handleBarcodeScanned}
      />

      <View style={[styles.overlay, { paddingTop: insets.top + 16 }]}>
        <Pressable
          style={styles.closeButton}
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel={t("scanCancel")}
          hitSlop={12}
        >
          <Text style={styles.closeButtonText}>✕</Text>
        </Pressable>
      </View>

      <View style={styles.viewfinderContainer}>
        <View style={styles.viewfinder} />
        <Text style={styles.hintText}>{t("scanHint")}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#000",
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
    marginBottom: 24,
  },
  permissionButton: {
    backgroundColor: "#2C5759",
    borderRadius: 10,
    paddingVertical: 14,
    paddingHorizontal: 24,
  },
  permissionButtonText: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "bold",
  },
  overlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "flex-end",
    paddingHorizontal: 20,
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(0,0,0,0.5)",
    alignItems: "center",
    justifyContent: "center",
  },
  closeButtonText: {
    color: "#fff",
    fontSize: 18,
  },
  viewfinderContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  viewfinder: {
    width: 260,
    height: 160,
    borderRadius: 16,
    borderWidth: 3,
    borderColor: "#fff",
  },
  hintText: {
    color: "#fff",
    fontSize: 14,
    marginTop: 16,
  },
});