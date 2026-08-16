import { StyleSheet, Text, View } from "react-native";
import type { AllergenCheckStatus } from "../lib/types";

interface AllergenAlertProps {
  allergenCheckStatus: AllergenCheckStatus | undefined;
  /** ⚠️ null = ตรวจไม่ได้, [] = ตรวจแล้วไม่พบ — ห้ามปนกัน */
  myAllergenMatches: string[] | null | undefined;
}

/**
 * แสดงผลการตรวจสารก่อภูมิแพ้ของผู้ใช้
 * ต้องเช็ก allergenCheckStatus ก่อนเสมอ — myAllergenMatches เชื่อได้ก็ต่อเมื่อ status === "checked"
 * null และ [] ของ myAllergenMatches มีความหมายต่างกัน (ตรวจไม่ได้ vs ตรวจแล้วไม่พบ) ห้ามปนกัน
 */
export function AllergenAlert({ allergenCheckStatus, myAllergenMatches }: AllergenAlertProps) {
  if (allergenCheckStatus !== "checked") {
    const reason =
      allergenCheckStatus === "not_logged_in"
        ? "Log in to check this product against your allergens."
        : allergenCheckStatus === "source_unreliable"
          ? "This product's source didn't list allergens, so we couldn't verify it."
          : "We couldn't verify allergens for this product.";

    return (
      <View style={[styles.card, styles.neutralCard]}>
        <Text style={styles.icon}>❔</Text>
        <View style={styles.textContainer}>
          <Text style={styles.neutralTitle}>Couldn't verify allergens</Text>
          <Text style={styles.neutralBody}>{reason}</Text>
        </View>
      </View>
    );
  }

  // status === "checked" past this point — myAllergenMatches should be an array,
  // but if the backend ever sends null here, treat it as unverifiable rather than "safe"
  if (myAllergenMatches == null) {
    return (
      <View style={[styles.card, styles.neutralCard]}>
        <Text style={styles.icon}>❔</Text>
        <View style={styles.textContainer}>
          <Text style={styles.neutralTitle}>Couldn't verify allergens</Text>
          <Text style={styles.neutralBody}>We couldn't verify allergens for this product.</Text>
        </View>
      </View>
    );
  }

  if (myAllergenMatches.length === 0) {
    return (
      <View style={[styles.card, styles.safeCard]}>
        <Text style={styles.icon}>✓</Text>
        <View style={styles.textContainer}>
          <Text style={styles.safeTitle}>No allergens matched</Text>
          <Text style={styles.safeBody}>None of your allergens were found in this product.</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.card, styles.warningCard]}>
      <Text style={styles.icon}>⚠️</Text>
      <View style={styles.textContainer}>
        <Text style={styles.warningTitle}>Allergen warning</Text>
        <Text style={styles.warningBody}>
          This product contains allergens you've flagged: {myAllergenMatches.join(", ")}.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "flex-start",
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  icon: {
    fontSize: 20,
    lineHeight: 24,
  },
  textContainer: {
    flex: 1,
  },

  neutralCard: {
    backgroundColor: "#FAF4EE",
    borderColor: "rgba(44, 87, 89, 0.3)",
  },
  neutralTitle: {
    color: "#2C5759",
    fontSize: 15,
    fontWeight: "bold",
    marginBottom: 4,
  },
  neutralBody: {
    color: "rgba(44, 87, 89, 0.8)",
    fontSize: 13,
    lineHeight: 18,
  },

  safeCard: {
    backgroundColor: "rgba(44, 87, 89, 0.08)",
    borderColor: "#2C5759",
  },
  safeTitle: {
    color: "#2C5759",
    fontSize: 15,
    fontWeight: "bold",
    marginBottom: 4,
  },
  safeBody: {
    color: "rgba(44, 87, 89, 0.8)",
    fontSize: 13,
    lineHeight: 18,
  },

  warningCard: {
    backgroundColor: "rgba(232, 93, 78, 0.1)",
    borderColor: "#E85D4E",
  },
  warningTitle: {
    color: "#E85D4E",
    fontSize: 15,
    fontWeight: "bold",
    marginBottom: 4,
  },
  warningBody: {
    color: "#B84335",
    fontSize: 13,
    lineHeight: 18,
  },
});
