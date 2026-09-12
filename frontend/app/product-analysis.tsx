/**
 * HANDOFF §4, screens 10 + 11 — Product Analysis (Simple / Explain)
 * nav (back · title · heart) → Segmented (Simple/Explain/Deep Dive) → product + 2 ScoreBadges →
 * [Simple: UPF Level → Key Notes → Allergen Alerts → Goal Match] |
 * [Explain: Why is this UPF? → Ingredient Breakdown (inset tiles) → Key Notes] →
 * Add to Meal Log → Scan Another
 *
 * One route, not two: HANDOFF's own rows for 10 ("nav → Segmented → product + 2 ScoreBadges →
 * UPF Level → ...") and 11 ("identical chrome → Segmented → product + scores → Why is this
 * UPF? → ...") both start with the same Segmented control, and thai-copy-glossary.md confirms
 * "Simple · Explain · Deep Dive" is that control's 3 labels — so Explain is reached by tapping
 * the "Explain" segment on this same screen, not by pushing to a separate route. "Deep Dive" is
 * the paywall tier (screen 17, already built) — tapping it routes to /upgrade instead of
 * switching segments, same "no dead segment" precedent as Settings' own Deep Dive row.
 *
 * PROMPT K.1/K.2 findings baked into this screen (see the PROMPT K chat report for the full
 * writeup):
 *   - allergenCheckStatus/myAllergenMatches are ALREADY resolved server-side by both /api/scan
 *     and /api/analyze-label — this screen never calls GET /api/me/allergens itself.
 *   - There is NO structured per-ingredient breakdown (no name/role/note per ingredient) in
 *     either endpoint's response — only a flat list of ingredient strings plus prose `upfExplainer`
 *     and short `keyNotes: string[]`. Ingredient Breakdown below is built from that flat list,
 *     not invented per-ingredient roles. (Update: the flat list is now bilingual —
 *     ingredientsEn/ingredientsTh, not the single `ingredients` field this note originally
 *     described — see ExplainContent below and ScanResponse.ingredientsEn/Th in lib/types.ts.)
 *   - `nutriscoreGrade`/`brand` are present on live Open Food Facts results but MISSING on
 *     Supabase cache-hit results and always missing on Gemini results (confirmed by reading
 *     productLookup.ts directly) — the Nutri-Score badge below has a real "not available"
 *     state for exactly this reason, not just defensive padding.
 */
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Alert, Image, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Icon } from "@/components/ui/Icon";
import { ListRowIconTile } from "@/components/ui/ListRow";
import { NavBar } from "@/components/ui/NavBar";
import { ScoreBadge } from "@/components/ui/ScoreBadge";
import { Segmented } from "@/components/ui/Segmented";
import { ApiRequestError, getMyProfile } from "@/lib/api";
import { GOALS } from "@/lib/goals";
import { useLanguage } from "@/lib/i18n";
import type { TranslationKey } from "@/lib/i18n/translations";
import { toNutriGrade, type NutriGrade } from "@/lib/nutriGrade";
import { isBrandDerivedName, pickBrandAlias } from "@/lib/productDisplay";
import { useAppearance } from "@/lib/theme/AppearanceProvider";
import { radius, scoreColors, space } from "@/lib/theme/tokens";
import { useType } from "@/lib/theme/useType";
import type { AnalysisResult, NovaGroup, ProfileResponse, TrafficLight } from "@/lib/types";

const NUTRI_DESC_KEY: Record<NutriGrade, TranslationKey> = {
  A: "nutriScoreDescA",
  B: "nutriScoreDescB",
  C: "nutriScoreDescC",
  D: "nutriScoreDescD",
  E: "nutriScoreDescE",
};

const UPF_LEVEL_BY_TRAFFIC: Record<TrafficLight, keyof typeof scoreColors.upf> = {
  green: "low",
  yellow: "moderate",
  red: "high",
};

const UPF_LEVEL_LABEL_KEY: Record<keyof typeof scoreColors.upf, TranslationKey> = {
  low: "upfLevelLow",
  moderate: "upfLevelModerate",
  high: "upfLevelHigh",
};

/**
 * Goal Match's first-pass rule (PROMPT K.4): NOVA 1-2 OR Nutri-Score A/B → match; NOVA 3-4 OR
 * Nutri-Score D/E → no match. NOVA alone already partitions every possible value into exactly
 * one of those two buckets (no middle value), so the only real ambiguity is Nutri-Score's own
 * middle grade (C) and "unknown"/"not-applicable" — those never override NOVA because they
 * don't independently signal "good" or "bad" in the rule as stated. That leaves genuine
 * disagreement (e.g. NOVA 4 but Nutri-Score A) as the one case actually needing a resolution:
 * resolved in favor of NOVA, since NOVA is this app's already-established primary signal (the
 * traffic light and UPF Level card on this same screen are NOVA-only) and has no ambiguous
 * middle grade the way Nutri-Score does. Net effect: the boolean below is fully decided by
 * NOVA; Nutri-Score is not looked at at all for the boolean, only NOVA's <=2/>=3 split — stated
 * plainly here rather than pretending Nutri-Score has more influence than it actually does.
 */
function computeGoalMatch(novaGroup: NovaGroup): boolean {
  return novaGroup !== null && novaGroup <= 2;
}

export default function ProductAnalysis() {
  const { result: rawResult } = useLocalSearchParams<{ result: string }>();
  const router = useRouter();
  const { t } = useLanguage();
  const { colors } = useAppearance();
  const type = useType();
  const [segment, setSegment] = useState(0);
  // "unavailable" = เช็คสำเร็จจริง แค่ไม่มี goal ให้เทียบ (ไม่ได้ล็อกอิน/ยังไม่ทำ onboarding/ทำแล้ว
  // แต่ไม่เคยเลือก goal) — เคสปกติ ไม่ใช่ปัญหาอะไร ต่างจาก "error" (เช็คไม่สำเร็จเลย เช่น server พัง/
  // เน็ตหลุด) ที่ต้องอ่านออกว่าไม่ปกติ (ดู PROMPT K.6 ข้อ 4 — ก่อนหน้านี้ทั้งคู่ถูกยุบเป็น "unavailable"
  // เดียวกันหมด ทำให้ GET /api/me พัง 500 จริงในรอบก่อนหน้า (migration 008 ยังไม่ apply) แสดงผลออกมา
  // "เหมือนปกติ" ทุกประการ ซ่อนปัญหาจริงไว้ทั้งรอบทดสอบ)
  // "unauthorized" แยกจาก "error" ธรรมดา — เดิมทั้งคู่ยุบเป็น "error" เดียวกัน ทำให้ session หมดอายุ
  // จริง (401) โชว์ปุ่ม "ลองใหม่" ที่กดยังไงก็ 401 ซ้ำเดิมวนไปเรื่อยๆ เหมือนบั๊กเดียวกับที่แก้ไปแล้วใน
  // home.tsx/meal-log.tsx/ฯลฯ (ดู SessionExpiredNotice) — การ์ดนี้เป็นแค่ส่วนเสริม (ดูคอมเมนต์ที่
  // GoalMatchCard ด้านล่าง) จึงไม่ใช้ SessionExpiredNotice เต็มรูปแบบ แค่สลับปุ่ม "ลองใหม่" เป็นลิงก์
  // ไปหน้า Log In แทน ยังคงขนาด/โทนเดิมของการ์ด
  const [profileState, setProfileState] = useState<"loading" | "unavailable" | "error" | "unauthorized" | ProfileResponse>(
    "loading"
  );

  const result = useMemo<AnalysisResult | null>(() => {
    if (!rawResult) return null;
    try {
      return JSON.parse(rawResult) as AnalysisResult;
    } catch {
      return null;
    }
  }, [rawResult]);

  const mountedRef = useRef(true);
  useEffect(() => {
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const loadProfile = useCallback(() => {
    setProfileState("loading");
    getMyProfile()
      .then((profile) => {
        if (mountedRef.current) setProfileState(profile ?? "unavailable");
      })
      .catch((err) => {
        if (!mountedRef.current) return;
        setProfileState(err instanceof ApiRequestError && err.code === "unauthorized" ? "unauthorized" : "error");
      });
  }, []);

  // useFocusEffect ไม่ใช่ useEffect ธรรมดา — loadProfile() เรียก setProfileState("loading") เป็น
  // บรรทัดแรกแบบ synchronous ซึ่ง react-hooks/set-state-in-effect กันไม่ให้ทำใน useEffect ตรงๆ
  // (เดียวกับที่ lib/useDailyTargets.ts และ meal-log.tsx ใช้ useFocusEffect แก้ปัญหาเดียวกันนี้อยู่แล้ว)
  useFocusEffect(
    useCallback(() => {
      loadProfile();
    }, [loadProfile])
  );

  function notAvailableYet() {
    Alert.alert(t("notAvailableYet"));
  }

  function handleSegmentChange(index: number) {
    if (index === 2) {
      router.push("/upgrade");
      return;
    }
    setSegment(index);
  }

  if (!result) {
    // ปกติมาจาก scan.tsx เสมอพร้อม result จริง — กันไว้เฉยๆ ไม่ควรเกิดขึ้นจริงในเส้นทางปกติ
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }} edges={["top"]}>
        <NavBar variant="pushed" title={t("productAnalysisTitle")} back={() => router.back()} />
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: space.xl }}>
          <Text style={[type("body"), { color: colors.text2, textAlign: "center" }]}>{t("scanErrorTitle")}</Text>
        </View>
      </SafeAreaView>
    );
  }

  function handleAddToMealLog() {
    // TS doesn't carry the outer `if (!result) return` narrowing into this nested function
    // declaration's closure — redundant at runtime (this is only ever called after that render
    // guard already passed) but needed for the type checker.
    if (!result) return;

    // POST /api/meal-log requires a barcode already in the products catalog (API_CONTRACT.md
    // §8) — a photo-only scan (AI Meal Scan, no barcode) can never satisfy that, so this isn't
    // "not available yet" (which implies it'll work later for this same item) — it's a real,
    // permanent constraint for this specific product. Different message, not the generic stub.
    if (!result.barcode) {
      Alert.alert(t("mealLogNeedsBarcodeTitle"), t("mealLogNeedsBarcodeBody"));
      return;
    }
    // ส่ง brand ดิบต่อไปเสมอ (ไม่ตัดทิ้งตรงนี้) — จอ 12 เลือก alias ตามภาษาปัจจุบันเองตอน render
    // (ดู isBrandDerivedName ใน add-to-meal-log.tsx) เพราะการตัดสินใจ "ซ้ำกับ name ไหม" ขึ้นกับ
    // ภาษา ถ้าตัดสินใจค้างไว้ตรงนี้ตอน push ค่าจะไม่สลับตามภาษาอีกฝั่งอีกเลย
    router.push({
      pathname: "/add-to-meal-log",
      params: { barcode: result.barcode, name: result.name, brand: result.brand ?? "" },
    });
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }} edges={["top"]}>
      <NavBar
        variant="pushed"
        title={t("productAnalysisTitle")}
        back={() => router.back()}
        trailing={
          // ยังไม่มีฟีเจอร์บันทึกสินค้าโปรด (favorite) ที่ backend เลย — ปุ่มมีจริงตาม HANDOFF
          // แต่ยังไม่ทำอะไรจริง แสดง "ยังไม่เปิดให้ใช้งาน" แทนการแกล้งทำเป็นบันทึกสำเร็จ
          <Pressable onPress={notAvailableYet} hitSlop={8} accessibilityRole="button">
            <Icon name="heart" size={22} color={colors.text2} />
          </Pressable>
        }
      />

      <ScrollView contentContainerStyle={{ paddingHorizontal: space.xl, paddingBottom: space.xxl, gap: space.lg }}>
        <Segmented
          items={[
            { label: t("segmentSimple") },
            { label: t("segmentExplain") },
            { label: t("segmentDeepDive"), badge: true },
          ]}
          index={segment}
          onChange={handleSegmentChange}
        />

        <ProductHeader result={result} />

        {result.confidence === "low" ? (
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: space.sm,
              backgroundColor: colors.surface2,
              borderRadius: radius.card,
              padding: space.md,
            }}
          >
            <Icon name="exclamationmark.triangle" size={18} color={colors.warning} />
            <Text style={[type("footnote"), { color: colors.text2, flex: 1 }]}>{t("lowConfidenceWarning")}</Text>
          </View>
        ) : null}

        {segment === 0 ? (
          <>
            <UpfLevelCard trafficLight={result.trafficLight} />
            <KeyNotesCard keyNotes={result.keyNotes} nutrimentsAvailable={result.nutrimentsAvailable} />
            <AllergenAlertsCard result={result} />
            <GoalMatchCard novaGroup={result.novaGroup} profileState={profileState} onRetry={loadProfile} />
          </>
        ) : (
          <ExplainContent result={result} />
        )}

        <View style={{ gap: space.sm, marginTop: space.sm }}>
          <Button title={t("addToMealLogButton")} variant="primary" onPress={handleAddToMealLog} />
          <Button title={t("scanAnotherButton")} variant="secondary" onPress={() => router.back()} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function ProductHeader({ result }: { result: AnalysisResult }) {
  const { t, language } = useLanguage();
  const { colors } = useAppearance();
  const type = useType();
  const nutriGrade = toNutriGrade(result.nutriscoreGrade);
  // brand ที่ backend ส่งมาเป็นค่าดิบ (อาจมีหลายชื่อคั่นด้วยจุลภาค เช่น "Nestlé, เนสเล่") ตั้งใจไม่
  // ตัดทิ้งไว้ก่อน — เลือกชื่อที่ตรงภาษาปัจจุบันตรงนี้ ณ เวลา render แทน เพราะ `language` มาจาก
  // useLanguage() (context, re-render สดตอนสลับภาษา) ถ้าไปเลือกทิ้งที่ backend ตอน fetch สลับภาษา
  // จะไม่เห็นชื่ออีกแบบจนกว่าจะสแกนใหม่
  const displayBrand = pickBrandAlias(result.brand, language);

  return (
    <View>
      <View style={{ flexDirection: "row", gap: space.md, alignItems: "flex-start" }}>
        {result.imageUrl ? (
          <Image source={{ uri: result.imageUrl }} style={{ width: 64, height: 64, borderRadius: radius.tile }} />
        ) : (
          <View
            style={{
              width: 64,
              height: 64,
              borderRadius: radius.tile,
              backgroundColor: colors.surface2,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Icon name="cube" size={26} color={colors.text3} />
          </View>
        )}
        <View style={{ flex: 1 }}>
          <Text style={[type("title3"), { color: colors.text1 }]} numberOfLines={2}>
            {result.name}
          </Text>
          {displayBrand && !isBrandDerivedName(result.name, displayBrand) ? (
            <Text style={[type("subhead"), { color: colors.text2 }]} numberOfLines={1}>
              {displayBrand}
            </Text>
          ) : null}
          {/* ผลจาก /api/analyze-label ไม่มีชื่อสินค้าจริงเลย (ดูหมายเหตุที่ AnalysisResult ใน
              lib/types.ts) — rawText (ข้อความดิบที่ AI อ่านได้จากฉลาก) มีประโยชน์กว่าไม่แสดงอะไรเลย */}
          {!result.barcode && result.rawText ? (
            <Text style={[type("footnote"), { color: colors.text3 }]} numberOfLines={2}>
              {result.rawText}
            </Text>
          ) : null}
        </View>
      </View>

      <View style={{ flexDirection: "row", gap: space.xl, marginTop: space.md }}>
        <View style={{ alignItems: "center", gap: 4 }}>
          {result.novaGroup !== null ? <ScoreBadge kind="nova" value={result.novaGroup} /> : <Text style={[type("title2"), { color: colors.text2 }]}>—</Text>}
          <Text style={[type("caption", "600"), { color: colors.text2 }]}>NOVA</Text>
        </View>
        <View style={{ alignItems: "center", gap: 4 }}>
          {nutriGrade ? (
            <>
              <ScoreBadge kind="nutri" value={nutriGrade} />
              <Text style={[type("caption", "600"), { color: colors.text2 }]}>{t("nutritionScoreLabel")}</Text>
            </>
          ) : (
            <>
              <View
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: 28,
                  backgroundColor: colors.surface2,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Text style={[type("title2"), { color: colors.text3, fontWeight: "700" }]}>?</Text>
              </View>
              <Text style={[type("caption", "600"), { color: colors.text3 }]}>{t("nutritionScoreLabel")}</Text>
            </>
          )}
        </View>
      </View>

      <Text style={[type("footnote"), { color: colors.text2, marginTop: space.sm }]}>
        {nutriGrade ? t(NUTRI_DESC_KEY[nutriGrade]) : t("nutriScoreUnavailable")}
      </Text>
      {/* nutriscoreGrade มาจาก field แยกต่างหากของ Open Food Facts เอง ไม่ได้คำนวณจาก nutriments
          column ของเรา — เจอจริงว่าสินค้าหนึ่งมีเกรดนี้ (เช่น "A") แต่ nutrimentsAvailable เป็น false
          พร้อมกันได้ (KeyNotesCard ด้านล่างขึ้น "ยังไม่มีข้อมูลโภชนาการให้ตรวจสอบ") — ทั้งสองข้อความ
          ถูกทั้งคู่แยกกัน แต่อ่านพร้อมกันแล้วดูขัดแย้งกับผู้ใช้ทั่วไป จึงต้องบอกที่มา/ข้อจำกัดของเกรดนี้
          ตรงๆ แทนที่จะซ่อนเกรดไป (เกรดนี้เป็นข้อมูลจริงที่มีแหล่งที่มา ไม่ควรซ่อน) */}
      {nutriGrade && !result.nutrimentsAvailable ? (
        <Text style={[type("caption"), { color: colors.text3, marginTop: 2 }]}>
          {t("nutriScoreProvenanceDisclaimer")}
        </Text>
      ) : null}
    </View>
  );
}

function UpfLevelCard({ trafficLight }: { trafficLight: TrafficLight | null }) {
  const { t } = useLanguage();
  const { colors } = useAppearance();
  const type = useType();
  if (trafficLight == null) return <Card><Text style={[type("body"), { color: colors.text2 }]}>{t("upfLevelLabel")}: —</Text></Card>;
  const level = UPF_LEVEL_BY_TRAFFIC[trafficLight];
  const color = colors[scoreColors.upf[level]];

  return (
    <Card>
      <View style={{ flexDirection: "row", alignItems: "center", gap: space.md }}>
        <ListRowIconTile icon="gauge" hue={color} />
        <View style={{ flex: 1 }}>
          <Text style={[type("footnote", "600"), { color: colors.text2 }]}>{t("upfLevelLabel")}</Text>
          <Text style={[type("headline"), { color }]}>{t(UPF_LEVEL_LABEL_KEY[level])}</Text>
        </View>
      </View>
    </Card>
  );
}

/**
 * `keyNotes: []` is genuinely ambiguous — it means either "checked, nothing notable" or
 * "no nutriment data to check", and the backend now says which via `nutrimentsAvailable`
 * (docs/API_CONTRACT.md §1). Previously this was inferred as `Boolean(result.barcode)`
 * (assuming any barcode-sourced result has real nutriments), which is wrong: a real scanned
 * product can still have `nutriments: null` at the source (confirmed on-device with a Nestlé
 * water bottle — NutriScore showed "no data" while Key Notes showed "no notable concerns" for
 * the same product, an outright contradiction). Must read the real signal, not infer one.
 */
function KeyNotesCard({ keyNotes, nutrimentsAvailable }: { keyNotes: string[]; nutrimentsAvailable: boolean }) {
  const { t } = useLanguage();
  const { colors } = useAppearance();
  const type = useType();

  return (
    <Card>
      <Text style={[type("headline"), { color: colors.text1, marginBottom: space.sm }]}>{t("keyNotesLabel")}</Text>
      {keyNotes.length === 0 ? (
        <Text style={[type("subhead"), { color: colors.text2 }]}>
          {nutrimentsAvailable ? t("keyNotesEmpty") : t("keyNotesUnavailable")}
        </Text>
      ) : (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: space.sm }}>
          {/* keyNotes เป็นรหัส (TranslationKey) ตั้งแต่ backend แล้ว ไม่ใช่ข้อความไทยสำเร็จรูป —
              t() ตรงนี้ ไม่ใช่แค่โชว์ note ดิบๆ (ก่อนหน้านี้เป็นบั๊ก: ตั้งแอปเป็นอังกฤษแต่ป้ายพวกนี้
              ยังเป็นไทยเพราะ backend ส่งข้อความไทยสำเร็จรูปมาตรงๆ) */}
          {keyNotes.map((note, i) => (
            <NoteTag key={`${note}-${i}`} label={t(note as TranslationKey)} />
          ))}
        </View>
      )}
    </Card>
  );
}

/**
 * Visually matches Chip's unselected pill styling, but a plain non-interactive View —
 * key notes aren't selectable, so a Pressable with accessibilityRole="button" here would
 * be a dead button (announced as tappable to screen readers, does nothing on press).
 */
function NoteTag({ label }: { label: string }) {
  const { colors } = useAppearance();
  const type = useType();

  return (
    <View
      style={{
        minHeight: 44,
        paddingHorizontal: space.lg,
        paddingVertical: space.xs,
        borderRadius: radius.pill,
        borderWidth: 1,
        borderColor: colors.hairline,
        backgroundColor: colors.surface2,
        justifyContent: "center",
      }}
    >
      <Text style={[type("subhead", "600"), { color: colors.text1, textAlign: "center" }]}>{label}</Text>
    </View>
  );
}

function AllergenAlertsCard({ result }: { result: AnalysisResult }) {
  const { t } = useLanguage();
  const { colors } = useAppearance();
  const type = useType();

  const { status, matches } = { status: result.allergenCheckStatus, matches: result.myAllergenMatches };

  // ⚠️ ต้องดู allergenCheckStatus ก่อนเสมอ (ดู docs/API_CONTRACT.md) — "No allergens detected"
  // แสดงได้ก็ต่อเมื่อ "checked" เท่านั้น ห้ามแสดงข้อความเดียวกันตอน not_logged_in/no_allergen_profile/
  // source_unreliable เพราะนั่นจะกลายเป็นการบอกว่าปลอดภัยทั้งที่ไม่เคยตรวจจริง (เคสจริงที่เคยเกิดกับ
  // no_allergen_profile: สินค้านมขึ้นเครื่องหมายถูกสีเขียวให้ผู้ใช้ที่ไม่เคยตั้งรายการสารก่อภูมิแพ้เลย —
  // ดู lib/api.ts และ docs/API_CONTRACT.md's no_allergen_profile)
  let body: string;
  let tint: string;
  let icon: Parameters<typeof Icon>[0]["name"] = "exclamationmark.triangle";

  if (status === "checked" && matches !== null && matches.length === 0) {
    body = t("noAllergensDetected");
    tint = colors.success;
    icon = "checkmark";
  } else if (status === "checked" && matches !== null && matches.length > 0) {
    body = t("youAreAllergicToPrefix") + matches.join(", ");
    tint = colors.danger;
  } else if (status === "not_logged_in") {
    body = t("allergenCheckLoginPrompt");
    tint = colors.text3;
  } else if (status === "no_allergen_profile") {
    // ล็อกอินแล้วแต่ยังไม่เคยตั้งรายการสารก่อภูมิแพ้เลย — เทียบสินค้ากับรายการว่างเปล่าได้ [] เสมอ
    // โดยไม่มีความหมายอะไรเลย ต้องไม่ปนกับ "checked" (เคสจริงที่พบ: สินค้านมขึ้นเครื่องหมายถูกสีเขียว
    // "ไม่พบสารก่อภูมิแพ้" ทั้งที่ผู้ใช้ไม่เคยตั้งรายการอะไรเลยให้เทียบ) ไม่มีปุ่มลิงก์ไปตั้งค่า — หน้า
    // ตั้งค่าสารก่อภูมิแพ้ยังเขียนแค่ AsyncStorage ไม่เคยเขียนขึ้น user_allergens เลย ลิงก์ไปกดแล้วจะ
    // วนกลับมาสถานะนี้เหมือนเดิม (เหมือน not_logged_in/source_unreliable ด้านบน — ข้อความอย่างเดียว)
    body = t("allergenCheckNoProfile");
    tint = colors.warning;
  } else {
    // source_unreliable
    body = t("allergenCheckUnreliable");
    tint = colors.warning;
  }

  return (
    <Card>
      <View style={{ flexDirection: "row", alignItems: "flex-start", gap: space.md }}>
        <ListRowIconTile icon={icon} hue={tint} />
        <View style={{ flex: 1 }}>
          <Text style={[type("footnote", "600"), { color: colors.text2 }]}>{t("allergenAlertsLabel")}</Text>
          <Text style={[type("body"), { color: colors.text1 }]}>{body}</Text>
        </View>
      </View>
    </Card>
  );
}

function GoalMatchCard({
  novaGroup,
  profileState,
  onRetry,
}: {
  novaGroup: NovaGroup;
  profileState: "loading" | "unavailable" | "error" | "unauthorized" | ProfileResponse;
  onRetry: () => void;
}) {
  const { t } = useLanguage();
  const { colors } = useAppearance();
  const type = useType();
  const router = useRouter();

  if (profileState === "loading") {
    return <Card loading>{null}</Card>;
  }
  if (novaGroup === null) return <Card><Text style={[type("body"), { color: colors.text2 }]}>{t("keyNotesUnavailable")}</Text></Card>;

  // "error" (เช็คไม่สำเร็จเลย) ต้องอ่านต่างจาก "ไม่มี goal ตั้งไว้" ให้เห็น — ก่อนหน้านี้ทั้งสองเคส
  // ยุบเป็นข้อความเดียวกัน ("ยังไม่มีข้อมูลเป้าหมาย") ทำให้ GET /api/me ที่พังจริง (500 เพราะ migration
  // 008 ยังไม่ apply) ดูเหมือนบัญชีที่แค่ยังไม่เคยตั้งเป้าหมาย — ซ่อนปัญหาจริงไว้ทั้งรอบทดสอบอุปกรณ์
  // (ดู PROMPT K.6 ข้อ 4) ยังตั้งใจให้ไม่ดูตื่นตระหนกเกินไป (การ์ดนี้เป็นแค่ส่วนเสริม) แค่ข้อความ+ปุ่ม
  // ลองใหม่เล็กๆ พอให้สังเกตออกว่าไม่ปกติ ไม่ใช่การ์ด error เต็มรูปแบบ
  // "unauthorized" (401 จริง — session หมดอายุ) ต้องอ่านต่างจาก "error" ทั่วไปด้วย: ปุ่ม "ลองใหม่"
  // เดิมเรียก onRetry() ซึ่งก็คือ getMyProfile() ซ้ำด้วย token เดิมที่หมดอายุแล้ว — 401 ซ้ำเดิมทุกครั้ง
  // ไม่มีทางสำเร็จ ต้องพาไปหน้า Log In จริงๆ แทน ไม่ใช่ปุ่ม retry ที่ตายตั้งแต่ต้น (เหมือนบั๊กเดียวกับที่
  // home.tsx/meal-log.tsx เพิ่งแก้) — ยังคงขนาด/โทนการ์ดเดิม (ส่วนเสริม ไม่ใช่ error เต็มจอ) ตามคอมเมนต์
  // ด้านบน แค่สลับข้อความ+ปลายทางของลิงก์
  if (profileState === "unauthorized") {
    return (
      <Card>
        <View style={{ flexDirection: "row", alignItems: "center", gap: space.md }}>
          <ListRowIconTile icon="target" hue={colors.text3} />
          <View style={{ flex: 1 }}>
            <Text style={[type("footnote", "600"), { color: colors.text2 }]}>{t("goalMatchLabel")}</Text>
            <Text style={[type("body"), { color: colors.text2 }]}>{t("sessionExpiredTitle")}</Text>
          </View>
          <Pressable onPress={() => router.push("/login")} hitSlop={8}>
            <Text style={[type("subhead", "600"), { color: colors.brandPrimary }]}>{t("logIn")}</Text>
          </Pressable>
        </View>
      </Card>
    );
  }

  if (profileState === "error") {
    return (
      <Card>
        <View style={{ flexDirection: "row", alignItems: "center", gap: space.md }}>
          <ListRowIconTile icon="target" hue={colors.text3} />
          <View style={{ flex: 1 }}>
            <Text style={[type("footnote", "600"), { color: colors.text2 }]}>{t("goalMatchLabel")}</Text>
            <Text style={[type("body"), { color: colors.text2 }]}>{t("goalMatchCheckFailed")}</Text>
          </View>
          <Pressable onPress={onRetry} hitSlop={8}>
            <Text style={[type("subhead", "600"), { color: colors.brandPrimary }]}>{t("retry")}</Text>
          </Pressable>
        </View>
      </Card>
    );
  }

  const goalId = profileState === "unavailable" ? null : profileState.goal;

  if (!goalId) {
    return (
      <Card>
        <View style={{ flexDirection: "row", alignItems: "center", gap: space.md }}>
          <ListRowIconTile icon="target" hue={colors.text3} />
          <View style={{ flex: 1 }}>
            <Text style={[type("footnote", "600"), { color: colors.text2 }]}>{t("goalMatchLabel")}</Text>
            <Text style={[type("body"), { color: colors.text2 }]}>{t("goalMatchNotAvailable")}</Text>
          </View>
        </View>
      </Card>
    );
  }

  const goal = GOALS.find((g) => g.id === goalId);
  const matched = computeGoalMatch(novaGroup);
  const tint = matched ? colors.success : colors.danger;

  return (
    // แตะได้ (เดิมเป็นแค่การ์ดโชว์เฉยๆ) — พาไป Goal Overview (screen 14, PROMPT K.6) หน้ารายละเอียด
    // เป้าหมายนี้เป้าหมายเดียว มี Daily Targets/Progress/Recommended Foods จริงให้ดูต่อ ก่อนหน้านี้
    // จอ 14 ไม่มีทางเข้าถึงเลยจากที่ไหนในแอปทั้งที่สร้างไว้แล้ว — เป็นการ์ดที่เหมาะที่สุด (พูดเรื่อง
    // เป้าหมายเดียวกันอยู่แล้ว) ต่างจากกรณี "ยังไม่ตั้งเป้าหมาย" ด้านบนที่ไม่มีจอเป้าหมายเฉพาะให้ไปต่อ
    <Card onPress={goal ? () => router.push("/goal-overview") : undefined}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: space.md }}>
        <ListRowIconTile icon={goal?.icon ?? "target"} hue={goal?.hue ?? colors.text3} />
        <View style={{ flex: 1 }}>
          <Text style={[type("footnote", "600"), { color: colors.text2 }]}>{t("goalMatchLabel")}</Text>
          <Text style={[type("body"), { color: colors.text1 }]}>
            {matched ? t("goalMatchesGoalPrefix") : t("goalDoesNotMatchGoalPrefix")}
            {goal ? t(goal.titleKey) : goalId}
          </Text>
        </View>
        <Icon name={matched ? "checkmark" : "xmark"} size={20} color={tint} />
        {goal ? <Icon name="chevron.right" size={15} color={colors.text3} /> : null}
      </View>
      <Text style={[type("caption"), { color: colors.text3, marginTop: space.sm }]}>{t("goalMatchDisclaimer")}</Text>
    </Card>
  );
}

function ExplainContent({ result }: { result: AnalysisResult }) {
  const { t, language } = useLanguage();
  const { colors } = useAppearance();
  const type = useType();
  // เดิม backend ส่งมาเป็น string เดียวภาษาไทยตายตัว (พบบั๊กจริง: แอปตั้งเป็นอังกฤษแต่ย่อหน้านี้
  // ยังเป็นไทยล้วน) — ตอนนี้ backend ส่งมาสองภาษาเสมอ เลือกที่นี่ตาม useLanguage() ปัจจุบัน ณ เวลา
  // render เพื่อให้สลับภาษาสดได้ ไม่ต้องสแกนใหม่ (แบบเดียวกับ pickBrandAlias)
  const upfExplainer = language === "th" ? result.upfExplainerTh : result.upfExplainerEn;
  // เหตุผลเดียวกับ upfExplainer ด้านบน — ดูหมายเหตุที่ ScanResponse.ingredientsEn/Th ใน lib/types.ts
  const ingredients = language === "th" ? result.ingredientsTh : result.ingredientsEn;

  return (
    <>
      <Card>
        <Text style={[type("headline"), { color: colors.text1, marginBottom: space.sm }]}>
          {t("whyThisNovaClassification")}
        </Text>
        <Text style={[type("body"), { color: colors.text1 }]}>{upfExplainer}</Text>
      </Card>

      <Card>
        <Text style={[type("headline"), { color: colors.text1, marginBottom: space.sm }]}>
          {t("ingredientBreakdownLabel")}
        </Text>
        {ingredients.length === 0 ? (
          <Text style={[type("subhead"), { color: colors.text2 }]}>{t("noIngredientData")}</Text>
        ) : (
          <View style={{ gap: space.sm }}>
            {ingredients.map((ingredient, i) => (
              <Card key={`${ingredient}-${i}`} variant="inset">
                <Text style={[type("body"), { color: colors.text1 }]}>{ingredient}</Text>
              </Card>
            ))}
          </View>
        )}
      </Card>

      <KeyNotesCard keyNotes={result.keyNotes} nutrimentsAvailable={result.nutrimentsAvailable} />
    </>
  );
}
