import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AnalysisResult } from "../components/AnalysisResult";
import { ApiRequestError, scanBarcode } from "../lib/api";
import { productToAnalysisView } from "../lib/analysisView";
import type { ScanResponse } from "../lib/types";

export default function ProductAnalysis() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { barcode } = useLocalSearchParams<{ barcode: string }>();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [result, setResult] = useState<ScanResponse | null>(null);

  useEffect(() => {
    if (!barcode) {
      setLoading(false);
      setError("No barcode provided.");
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError("");

    scanBarcode(barcode)
      .then((response) => {
        if (!cancelled) setResult(response);
      })
      .catch((err) => {
        if (cancelled) return;
        const message = err instanceof ApiRequestError ? err.message : "เกิดข้อผิดพลาดที่ไม่รู้จัก";
        setError(message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [barcode]);

  if (loading) {
    return (
      <View style={[styles.screen, styles.centerContent]}>
        <ActivityIndicator size="large" color="#2C5759" />
        <Text style={styles.loadingText}>Looking up product...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={[styles.screen, styles.centerContent, { paddingTop: insets.top }]}>
        <Text style={styles.errorText}>{error}</Text>
        <Pressable style={styles.primaryButton} onPress={() => router.back()}>
          <Text style={styles.primaryButtonText}>Go Back</Text>
        </Pressable>
      </View>
    );
  }

  if (!result?.found || !result.product) {
    return (
      <View style={[styles.screen, styles.centerContent, { paddingTop: insets.top }]}>
        <Text style={styles.errorText}>
          {result?.message ?? "Product not found in our database."}
        </Text>
        <Pressable style={styles.primaryButton} onPress={() => router.back()}>
          <Text style={styles.primaryButtonText}>Go Back</Text>
        </Pressable>
      </View>
    );
  }

  const view = productToAnalysisView(result.product, result.allergenCheckStatus, result.myAllergenMatches);

  return (
    <AnalysisResult
      view={view}
      onBack={() => router.back()}
      onScanAnother={() => router.replace("/scan")}
    />
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#FAF4EE" },
  centerContent: { justifyContent: "center", alignItems: "center", padding: 24 },
  loadingText: { marginTop: 12, fontSize: 15, color: "#2C5759" },
  errorText: { fontSize: 16, textAlign: "center", color: "#2C5759", marginBottom: 20 },
  primaryButton: {
    backgroundColor: "#2C5759",
    borderRadius: 10,
    paddingVertical: 14,
    paddingHorizontal: 24,
  },
  primaryButtonText: { color: "#fff", fontSize: 15, fontWeight: "bold" },
});
