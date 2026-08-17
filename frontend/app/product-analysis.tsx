import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AllergenAlert } from "../components/AllergenAlert";
import { ApiRequestError, scanBarcode } from "../lib/api";
import type { NovaGroup, Product, ScanResponse, TrafficLight } from "../lib/types";

type Tab = "simple" | "explain" | "deepdive";

const NOVA_LABEL: Record<NovaGroup, string> = {
  1: "Unprocessed or minimally processed",
  2: "Processed culinary ingredient",
  3: "Processed food",
  4: "Ultra-processed food",
};

// คำอธิบายทั่วไปของแต่ละกลุ่ม NOVA — ไม่ใช่ข้อมูลเฉพาะสินค้า จึงพูดได้แม้ backend ไม่ได้ส่ง novaReason มา
const NOVA_SIMPLE_SUMMARY: Record<NovaGroup, string> = {
  1: "This is a natural or minimally altered food, like a fruit, vegetable, or plain cut of meat, with nothing added.",
  2: "This is a basic ingredient extracted from a whole food or nature, like oil, sugar, or salt, mainly used in cooking rather than eaten on its own.",
  3: "This is made by adding a group 2 ingredient (like oil, sugar, or salt) to a group 1 food, using processes like canning or baking.",
  4: "This is formulated mostly or entirely from substances extracted from foods or synthesized in a lab, with little or no whole food included.",
};

const NOVA_WHY: Record<NovaGroup, string> = {
  1: "It's classified as NOVA group 1 because it's a whole or minimally processed food with no added ingredients that change its basic nature.",
  2: "It's classified as NOVA group 2 because it's a substance derived directly from a whole food or from nature, intended for use in preparing other foods rather than eaten alone.",
  3: "It's classified as NOVA group 3 because it combines a whole food with one or two group 2 ingredients through simple processes like canning, bottling, or baking.",
  4: "It's classified as NOVA group 4 because its ingredient list includes substances not typically used in home cooking, such as additives, preservatives, or industrial formulations, that mark it as industrially formulated.",
};

const TRAFFIC_LIGHT_META: Record<TrafficLight, { label: string; color: string; background: string }> = {
  green: { label: "Green", color: "#2C5759", background: "rgba(44, 87, 89, 0.1)" },
  yellow: { label: "Yellow", color: "#B8860B", background: "rgba(232, 162, 61, 0.15)" },
  red: { label: "Red", color: "#E85D4E", background: "rgba(232, 93, 78, 0.1)" },
};

type UpfLevel = "LOW" | "MEDIUM" | "HIGH";

// ไม่มีฟิลด์ UPF level จาก backend — คำนวณจาก novaGroup ตรงๆ (NOVA 4 = อุตสาหกรรมสูง)
function deriveUpfLevel(novaGroup: NovaGroup): UpfLevel {
  if (novaGroup === 4) return "HIGH";
  if (novaGroup === 3) return "MEDIUM";
  return "LOW";
}

const UPF_LEVEL_META: Record<UpfLevel, { color: string; background: string }> = {
  LOW: { color: "#2C5759", background: "rgba(44, 87, 89, 0.1)" },
  MEDIUM: { color: "#B8860B", background: "rgba(232, 162, 61, 0.15)" },
  HIGH: { color: "#E85D4E", background: "rgba(232, 93, 78, 0.1)" },
};

export default function ProductAnalysis() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { barcode } = useLocalSearchParams<{ barcode: string }>();

  const [activeTab, setActiveTab] = useState<Tab>("simple");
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

  const product = result.product;
  const trafficLight = TRAFFIC_LIGHT_META[product.trafficLight];
  const upfLevel = deriveUpfLevel(product.novaGroup);
  const upfLevelMeta = UPF_LEVEL_META[upfLevel];

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[styles.container, { paddingTop: insets.top + 16 }]}
    >
      <View style={styles.topBar}>
        <Pressable style={styles.iconButton} onPress={() => router.back()}>
          <Text style={styles.iconButtonText}>‹</Text>
        </Pressable>
        <Text style={styles.topBarTitle}>Product Analysis</Text>
        <Pressable style={styles.iconButton} disabled>
          <Text style={styles.iconButtonText}>♡</Text>
        </Pressable>
      </View>

      <View style={styles.productCard}>
        <Text style={styles.productName}>{product.name}</Text>
        <Text style={styles.novaLabel}>{NOVA_LABEL[product.novaGroup]}</Text>

        <View style={styles.circleBadgeRow}>
          <View style={styles.circleBadgeItem}>
            <View
              style={[
                styles.circleBadge,
                { backgroundColor: trafficLight.background, borderColor: trafficLight.color },
              ]}
            >
              <View style={[styles.circleDot, { backgroundColor: trafficLight.color }]} />
            </View>
            <Text style={styles.circleBadgeLabel}>Nutrition Score</Text>
            <Text style={[styles.circleBadgeSub, { color: trafficLight.color }]}>
              {trafficLight.label}
            </Text>
          </View>

          <View style={styles.circleBadgeItem}>
            <View style={[styles.circleBadge, styles.novaCircle]}>
              <Text style={styles.novaCircleText}>{product.novaGroup}</Text>
            </View>
            <Text style={styles.circleBadgeLabel}>NOVA Group</Text>
          </View>
        </View>
      </View>

      <View style={styles.upfCard}>
        <Text style={styles.cardTitle}>UPF Level</Text>
        <View style={[styles.upfBadge, { backgroundColor: upfLevelMeta.background }]}>
          <Text style={[styles.upfBadgeText, { color: upfLevelMeta.color }]}>{upfLevel}</Text>
        </View>
      </View>

      <View style={styles.tabBar}>
        <TabButton label="Simple" active={activeTab === "simple"} onPress={() => setActiveTab("simple")} />
        <TabButton label="Explain" active={activeTab === "explain"} onPress={() => setActiveTab("explain")} />
        <TabButton label="Deep Dive" active={activeTab === "deepdive"} onPress={() => setActiveTab("deepdive")} />
      </View>

      <View style={styles.tabContent}>
        {activeTab === "simple" && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>What this means</Text>
            <Text style={styles.cardBody}>{NOVA_SIMPLE_SUMMARY[product.novaGroup]}</Text>
          </View>
        )}

        {activeTab === "explain" && (
          <>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>
                Why is this considered {NOVA_LABEL[product.novaGroup]}?
              </Text>
              <Text style={styles.cardBody}>{NOVA_WHY[product.novaGroup]}</Text>
            </View>

            <Text style={styles.sectionTitle}>Ingredient Breakdown</Text>
            {product.ingredients.length > 0 ? (
              product.ingredients.map((ingredient, index) => (
                <View key={`${ingredient}-${index}`} style={styles.ingredientCard}>
                  <Text style={styles.ingredientName}>{ingredient}</Text>
                </View>
              ))
            ) : (
              <View style={styles.card}>
                <Text style={styles.cardBodyMuted}>No ingredient list available for this product.</Text>
              </View>
            )}
          </>
        )}

        {activeTab === "deepdive" && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Full ingredient breakdown</Text>
            {product.ingredients.length > 0 ? (
              product.ingredients.map((ingredient, index) => (
                <View key={`${ingredient}-${index}`} style={styles.ingredientRow}>
                  <Text style={styles.ingredientName}>{ingredient}</Text>
                  {/* backend ไม่ได้ส่งข้อมูลบทบาทของแต่ละสารมา (เช่น preservative, emulsifier)
                      จึงแสดงแค่รายชื่อเฉยๆ ห้ามเดาบทบาทเอง */}
                </View>
              ))
            ) : (
              <Text style={styles.cardBodyMuted}>No ingredient list available for this product.</Text>
            )}
          </View>
        )}
      </View>

      <View style={styles.allergenWrapper}>
        <AllergenAlert
          allergenCheckStatus={result.allergenCheckStatus}
          myAllergenMatches={result.myAllergenMatches}
        />
      </View>

      <View style={styles.bottomButtonRow}>
        <Pressable style={styles.mealLogButton} disabled>
          <Text style={styles.mealLogButtonText}>Add to Meal Log</Text>
        </Pressable>
        <Pressable style={styles.scanAnotherButton} onPress={() => router.replace("/scan")}>
          <Text style={styles.scanAnotherButtonText}>Scan Another</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

function TabButton({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable style={[styles.tabButton, active && styles.tabButtonActive]} onPress={onPress}>
      <Text style={[styles.tabButtonText, active && styles.tabButtonTextActive]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#FAF4EE" },
  container: { padding: 20, paddingBottom: 40 },
  centerContent: { justifyContent: "center", alignItems: "center", padding: 24 },
  loadingText: { marginTop: 12, fontSize: 15, color: "#2C5759" },
  errorText: { fontSize: 16, textAlign: "center", color: "#2C5759", marginBottom: 20 },

  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  iconButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(0,0,0,0.06)",
    alignItems: "center",
    justifyContent: "center",
  },
  iconButtonText: { fontSize: 18, color: "#2C5759" },
  topBarTitle: { fontSize: 17, fontWeight: "bold", color: "#2C5759" },

  productCard: {
    backgroundColor: "#fff",
    borderWidth: 2,
    borderColor: "rgba(0,0,0,0.1)",
    borderRadius: 20,
    padding: 16,
    marginBottom: 16,
  },
  productName: { fontSize: 22, fontWeight: "bold", color: "#2C5759", marginBottom: 4 },
  novaLabel: { fontSize: 14, color: "rgba(44, 87, 89, 0.7)", marginBottom: 16 },

  circleBadgeRow: { flexDirection: "row", justifyContent: "center", gap: 32 },
  circleBadgeItem: { alignItems: "center" },
  circleBadge: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 6,
  },
  circleDot: { width: 20, height: 20, borderRadius: 10 },
  novaCircle: { backgroundColor: "#2C5759", borderColor: "#2C5759" },
  novaCircleText: { color: "#fff", fontSize: 22, fontWeight: "bold" },
  circleBadgeLabel: { fontSize: 12, color: "#2C5759", fontWeight: "500" },
  circleBadgeSub: { fontSize: 12, fontWeight: "bold" },

  upfCard: {
    backgroundColor: "#fff",
    borderWidth: 2,
    borderColor: "rgba(0,0,0,0.1)",
    borderRadius: 20,
    padding: 16,
    marginBottom: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  upfBadge: {
    borderRadius: 20,
    paddingVertical: 6,
    paddingHorizontal: 16,
  },
  upfBadgeText: { fontWeight: "bold", fontSize: 13 },

  tabBar: {
    flexDirection: "row",
    backgroundColor: "#fff",
    borderRadius: 20,
    borderWidth: 2,
    borderColor: "rgba(0,0,0,0.1)",
    padding: 4,
    marginBottom: 16,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 16,
    alignItems: "center",
  },
  tabButtonActive: { backgroundColor: "#2C5759" },
  tabButtonText: { fontSize: 13, fontWeight: "600", color: "#2C5759" },
  tabButtonTextActive: { color: "#fff" },

  tabContent: { marginBottom: 16 },
  card: {
    backgroundColor: "#fff",
    borderWidth: 2,
    borderColor: "rgba(0,0,0,0.1)",
    borderRadius: 20,
    padding: 16,
  },
  cardTitle: { fontSize: 15, fontWeight: "bold", color: "#2C5759", marginBottom: 8 },
  cardTitleSpaced: { marginTop: 16 },
  cardBody: { fontSize: 14, lineHeight: 20, color: "rgba(44, 87, 89, 0.85)" },
  cardBodyMuted: { fontSize: 14, lineHeight: 20, color: "rgba(44, 87, 89, 0.5)", fontStyle: "italic" },

  ingredientRow: {
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(0,0,0,0.08)",
  },
  ingredientName: { fontSize: 14, color: "#2C5759", fontWeight: "500" },

  sectionTitle: { fontSize: 15, fontWeight: "bold", color: "#2C5759", marginBottom: 10 },
  ingredientCard: {
    backgroundColor: "#fff",
    borderWidth: 2,
    borderColor: "rgba(0,0,0,0.1)",
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
  },

  allergenWrapper: { marginBottom: 20 },

  bottomButtonRow: { flexDirection: "row", gap: 12 },
  mealLogButton: {
    flex: 1,
    backgroundColor: "rgba(44, 87, 89, 0.4)",
    borderRadius: 10,
    paddingVertical: 16,
    alignItems: "center",
  },
  mealLogButtonText: { color: "#fff", fontWeight: "600", fontSize: 16 },
  scanAnotherButton: {
    flex: 1,
    borderWidth: 2,
    borderColor: "#2C5759",
    borderRadius: 10,
    paddingVertical: 16,
    alignItems: "center",
  },
  scanAnotherButtonText: { color: "#2C5759", fontWeight: "600", fontSize: 16 },

  primaryButton: {
    backgroundColor: "#2C5759",
    borderRadius: 10,
    paddingVertical: 14,
    paddingHorizontal: 24,
  },
  primaryButtonText: { color: "#fff", fontSize: 15, fontWeight: "bold" },
});
