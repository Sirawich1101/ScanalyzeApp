import { CameraView, useCameraPermissions } from "expo-camera";
import { useRouter } from "expo-router";
import { useRef, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ApiRequestError, scanBarcode } from "../lib/api";
import type { ScanResponse } from "../lib/types";

export default function Scan() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [permission, requestPermission] = useCameraPermissions();
  const hasScannedRef = useRef(false);
  const [scanned, setScanned] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ScanResponse | null>(null);
  const [error, setError] = useState("");

  if (!permission) {
    return <View style={styles.screen} />;
  }

  if (!permission.granted) {
    return (
      <View style={[styles.screen, styles.centerContent]}>
        <Text style={styles.permissionText}>
          Scanalyze needs camera access to scan product barcodes.
        </Text>
        <Pressable style={styles.permissionButton} onPress={requestPermission}>
          <Text style={styles.permissionButtonText}>Grant Camera Access</Text>
        </Pressable>
      </View>
    );
  }

  const handleBarcodeScanned = async ({ data }: { data: string }) => {
    if (hasScannedRef.current) return;
    hasScannedRef.current = true;
    setScanned(true);
    setLoading(true);
    setError("");

    try {
      const response = await scanBarcode(data);
      if (response.found && response.product) {
        router.replace({ pathname: "/product-analysis", params: { barcode: data } });
        return;
      }
      setResult(response);
    } catch (err) {
      const message = err instanceof ApiRequestError ? err.message : "เกิดข้อผิดพลาดที่ไม่รู้จัก";
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const handleScanAgain = () => {
    hasScannedRef.current = false;
    setScanned(false);
    setResult(null);
    setError("");
  };

  if (scanned) {
    return (
      <View style={[styles.screen, styles.centerContent]}>
        {loading && (
          <>
            <ActivityIndicator size="large" color="#fff" />
            <Text style={styles.permissionText}>Looking up product...</Text>
          </>
        )}

        {!loading && error ? (
          <>
            <Text style={styles.permissionText}>{error}</Text>
            <Pressable style={styles.permissionButton} onPress={handleScanAgain}>
              <Text style={styles.permissionButtonText}>Try Again</Text>
            </Pressable>
          </>
        ) : null}

        {!loading && result && !result.found ? (
          <>
            <Text style={styles.permissionText}>
              {result.message ?? "Product not found in our database."}
            </Text>
            <Pressable style={styles.permissionButton} onPress={handleScanAgain}>
              <Text style={styles.permissionButtonText}>Scan Another</Text>
            </Pressable>
          </>
        ) : null}

        <Pressable style={styles.closeButtonBottom} onPress={() => router.back()}>
          <Text style={styles.permissionButtonText}>Close</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <CameraView
        style={StyleSheet.absoluteFillObject}
        facing="back"
        barcodeScannerSettings={{
          barcodeTypes: ["ean13", "ean8"],
        }}
        onBarcodeScanned={hasScannedRef.current ? undefined : handleBarcodeScanned}
      />

      <View style={[styles.overlay, { paddingTop: insets.top + 16 }]}>
        <Pressable style={styles.closeButton} onPress={() => router.back()}>
          <Text style={styles.closeButtonText}>✕</Text>
        </Pressable>
      </View>

      <View style={styles.viewfinderContainer}>
        <View style={styles.viewfinder} />
        <Text style={styles.hintText}>Center the barcode in the frame</Text>
      </View>

      <View style={[styles.modeToggleRow, { paddingBottom: insets.bottom + 24 }]}>
        <Pressable style={styles.modeToggleButton} onPress={() => router.replace("/label-scan")}>
          <Text style={styles.modeToggleButtonText}>No barcode? Scan the label instead</Text>
        </Pressable>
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
  permissionText: {
    color: "#fff",
    fontSize: 16,
    textAlign: "center",
    marginBottom: 24,
  },
  permissionButton: {
    backgroundColor: "#2C5759",
    borderRadius: 10,
    paddingVertical: 14,
    paddingHorizontal: 24,
    marginBottom: 12,
  },
  closeButtonBottom: {
    borderColor: "#fff",
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 14,
    paddingHorizontal: 24,
    marginTop: 12,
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
  modeToggleRow: {
    alignItems: "center",
  },
  modeToggleButton: {
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  modeToggleButtonText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "600",
    textDecorationLine: "underline",
  },
});