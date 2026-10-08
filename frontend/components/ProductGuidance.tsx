import { useCallback, useEffect, useRef, useState } from "react";
import { useFocusEffect, useRouter } from "expo-router";
import { Alert, Image, Linking, Pressable, ScrollView, Text, View } from "react-native";
import { getMealLog, getMyAllergens, getProductGuidance, getProductScores, scanBarcode, type ProductScoreData } from "@/lib/api";
import { alternativeAnalysis, dailyNutritionContext, filterForAllergies, rememberImage, summaryCopy, type DailyNutritionContext, type ProductAlternative, type ProductGuidanceData } from "@/lib/productGuidance";
import { getLocalAccount, useLocalAccount } from "@/lib/localAccount";
import { mealLogResource } from "@/lib/readCache";
import { useCachedResource } from "@/lib/useCachedResource";
import { useLanguage } from "@/lib/i18n";
import { useAppearance } from "@/lib/theme/AppearanceProvider";
import { useType } from "@/lib/theme/useType";
import { radius, scoreColors, space } from "@/lib/theme/tokens";
import type { AnalysisResult } from "@/lib/types";
import { ProductScores } from "./ProductScores";
import { Card } from "./ui/Card";
import { Button } from "./ui/Button";
import { DetailsDisclosure } from "./ui/DetailsDisclosure";

export type GuidanceDemo = { guidance: ProductGuidanceData; daily: DailyNutritionContext };

export function ProductGuidance({ result, demo }: { result: AnalysisResult; demo?: GuidanceDemo }) {
  const photo = result.source === "label" || !!result.labelLogToken || !result.barcode;
  const { language } = useLanguage();
  const th = language === "th";
  const { colors } = useAppearance();
  const type = useType();
  const router = useRouter();
  const account = useLocalAccount();
  const [attempt, setAttempt] = useState(0);
  const [scores, setScores] = useState<ProductScoreData>();
  const [scoreError, setScoreError] = useState(false);
  const [guidance, setGuidance] = useState<ProductGuidanceData>();
  const [guidanceError, setGuidanceError] = useState(false);
  const [allergyState, setAllergyState] = useState<{ owner?: string; ready: boolean; error: boolean; allergens: string[] | null }>({ ready: false, error: false, allergens: null });
  const [opening, setOpening] = useState<string | null>(null);
  const openingLock = useRef(false);
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  useEffect(() => {
    if (demo || photo || !result.barcode) return;
    let active = true;
    // Scores arrive independently; slow/unavailable search never blocks them.
    void getProductScores(result.barcode).then(data => { if (active) setScores(data); }).catch(() => { if (active) setScoreError(true); });
    void getProductGuidance(result.barcode).then(data => { if (active) setGuidance(data); }).catch(() => { if (active) setGuidanceError(true); });
    return () => { active = false; };
  }, [result.barcode, attempt, demo, photo]);

  useFocusEffect(useCallback(() => {
    void attempt;
    if (demo || photo) return;
    const owner = account?.id;
    let active = true;
    setAllergyState({ owner, ready: !owner, error: false, allergens: null });
    if (owner) void getMyAllergens().then(allergens => {
      if (active) setAllergyState({ owner, ready: allergens !== null, error: allergens === null, allergens });
    }).catch(() => { if (active) setAllergyState({ owner, ready: false, error: true, allergens: null }); });
    return () => { active = false; };
  }, [account?.id, attempt, demo, photo]));

  const currentScores = demo?.guidance.scores ?? scores;
  const currentGuidance = demo?.guidance ?? guidance;
  const copy = summaryCopy(currentScores, th);
  const scoresLoading = !photo && !currentScores && !scoreError;
  const canShow = !!demo || (allergyState.owner === account?.id && allergyState.ready);
  const alternatives = canShow ? filterForAllergies(currentGuidance?.alternatives ?? [], demo ? null : allergyState.allergens) : [];
  const retry = () => {
    setScores(undefined); setScoreError(false); setGuidance(undefined); setGuidanceError(false);
    setAttempt(value => value + 1);
  };

  async function openAlternative(p: ProductAlternative) {
    if (openingLock.current) return;
    if (demo) {
      try { await Linking.openURL(`https://world.openfoodfacts.org/product/${p.barcode}`); }
      catch { Alert.alert(th ? "เปิดลิงก์ไม่ได้" : "Unable to open link"); }
      return;
    }
    const owner = getLocalAccount()?.id;
    openingLock.current = true; setOpening(p.barcode);
    try {
      const response = await scanBarcode(p.barcode);
      if (!mounted.current || owner !== getLocalAccount()?.id) return;
      const analysis = alternativeAnalysis(response);
      if (!analysis) throw new Error("not_found");
      // Explicit choice only; a suggestion is never added to the food log.
      router.push({ pathname: "/product-analysis", params: { result: JSON.stringify(analysis) } });
    } catch {
      if (mounted.current && owner === getLocalAccount()?.id) Alert.alert(th ? "เปิดสินค้าไม่ได้" : "Unable to open product", th ? "กรุณาลองใหม่ ข้อมูลสินค้าหรือเครือข่ายอาจไม่พร้อม" : "Please retry. Product data or the network may be unavailable.");
    } finally {
      openingLock.current = false;
      if (mounted.current) setOpening(null);
    }
  }

  let empty = th ? "ยังไม่พบตัวเลือกที่เทียบได้ในข้อมูลนี้" : "No comparable option found in this sample.";
  if (currentGuidance?.status === "unsupported_category") empty = th ? "ยังไม่มีคำแนะนำสำหรับอาหารประเภทนี้" : "Suggestions are not available for this food category yet.";
  if (currentGuidance?.status === "unknown_score" || photo) empty = th ? "คะแนนไม่ครบ จึงยังเทียบตัวเลือกไม่ได้" : "Incomplete ratings. Alternatives cannot be compared.";
  if (currentGuidance?.status === "unavailable" || guidanceError) empty = th ? "ค้นหาตัวเลือกไม่ได้ชั่วคราว" : "Alternative search is temporarily unavailable.";
  if (!canShow && allergyState.error) empty = th ? "โหลดรายการสารที่คุณแพ้ไม่ได้ จึงพักคำแนะนำไว้ก่อน" : "Your allergy profile could not be loaded. Suggestions are withheld for now.";
  if (canShow && currentGuidance?.alternatives.length && !alternatives.length) empty = th ? "ยังไม่มีตัวเลือกที่ผ่านตัวกรองสารก่อภูมิแพ้ของคุณ" : "No available suggestions passed your allergy filter.";

  if (photo) return <View style={{ gap: space.md }}>
    <Text style={[type("footnote"), { color: colors.text2 }]}>{th ? "จากฉลาก · AI อาจอ่านผิด ตรวจฉลากจริง" : "From label · AI can misread; check the label"}</Text>
    <ProductScores result={result} />
  </View>;
  return <View style={{ gap: space.lg }}>
    <Card variant="brand">
      <View style={{ gap: space.sm }}>
        <Text style={[type("caption", "600"), { color: colors.brandPrimary }]}>{th ? "สรุป" : "AT A GLANCE"}</Text>
        <Text style={[type("title2"), { color: colors.text1 }]}>{scoresLoading ? (th ? "กำลังอ่านคะแนนสินค้า…" : "Reading this product’s ratings…") : copy.headline}</Text>
        <Text style={[type("body"), { color: colors.text2 }]}>{scoresLoading ? (th ? "บันทึกสินค้าได้ระหว่างรอ" : "You can log this product while waiting.") : copy.brief}</Text>
        {!scoresLoading ? <DetailsDisclosure title={th ? "คะแนนหมายถึงอะไร?" : "What do the ratings mean?"}>
          <Text style={[type("footnote"), { color: colors.text2 }]}>{copy.nutrition}</Text>
          <Text style={[type("footnote", "600"), { color: colors.text1 }]}>{photo ? (th ? result.upfExplainerTh : result.upfExplainerEn) || copy.processing : copy.processing}</Text>
          <Text style={[type("footnote"), { color: colors.text2 }]}>{copy.environment}</Text>
          {copy.balance ? <Text style={[type("footnote"), { color: colors.text1, borderTopWidth: 1, borderTopColor: colors.brandBorder, paddingTop: space.sm }]}>{copy.balance}</Text> : null}
        </DetailsDisclosure> : null}
      </View>
    </Card>
    {demo ? <DailyNutritionNote context={demo.daily} demo /> : account ? <LiveDailyNutritionNote /> : null}
    <ProductScores result={result} resource={photo ? undefined : { data: currentScores, error: scoreError, retry }} />
    <View style={{ gap: space.md }}>
      <View style={{ gap: space.xs }}>
        <Text style={[type("title2"), { color: colors.text1 }]}>{th ? "ตัวเลือกอื่น" : "Other options"}</Text>
        <Text style={[type("footnote"), { color: colors.text2 }]}>{currentGuidance?.category ? `${th ? currentGuidance.category.th : currentGuidance.category.en} · ${th ? "Nutri-Score ดีกว่า" : "better Nutri-Score"}` : (th ? "อาหารประเภทเดียวกัน · Nutri-Score ดีกว่า" : "Similar foods · better Nutri-Score")}</Text>
      </View>
      {alternatives.length ? <RecommendationCards key={`${result.barcode}:${attempt}:${account?.id ?? "guest"}`} products={alternatives} currentGrade={currentScores?.nutriGrade ?? "—"} opening={opening} onOpen={openAlternative} />
        : <Card variant="inset"><Text style={[type("body"), { color: colors.text2 }]}>{!photo && !currentGuidance && !guidanceError ? (th ? "กำลังค้นหาตัวเลือก…" : "Looking for alternatives…") : !canShow && !allergyState.error ? (th ? "กำลังตรวจรายการสารที่คุณแพ้…" : "Checking your allergy profile…") : empty}</Text></Card>}
      {(guidanceError || currentGuidance?.status === "unavailable" || allergyState.error) && !demo ? <Button title={th ? "ลองค้นหาอีกครั้ง" : "Retry suggestions"} variant="secondary" onPress={retry} /> : null}
      <Text style={[type("footnote"), { color: colors.text2 }]}>{th ? "ตรวจฉลากและสารก่อภูมิแพ้ก่อนเลือก" : "Check labels and allergens before choosing."}</Text>
      <DetailsDisclosure title={th ? "เกี่ยวกับคำแนะนำ" : "About suggestions"}>
        <Text style={[type("footnote"), { color: colors.text2 }]}>{th ? "คำแนะนำเป็นทางเลือกเสริม คุณยังบันทึกสินค้าเดิมได้ เปรียบเทียบ Nutri-Score รุ่นเดียวกันจากข้อมูลบางส่วน ไม่รวมการแปรรูปหรือสิ่งแวดล้อม ไม่รับรองความปลอดภัยด้านการแพ้หรือว่ามีขายใกล้คุณ" : "Suggestions are optional. You can still log your original choice. We compare the same Nutri-Score version within a limited sample, not processing or environmental ratings. Allergy safety and local availability are not guaranteed."}</Text>
      </DetailsDisclosure>
      <Pressable accessibilityRole="link" onPress={() => void Linking.openURL("https://openfoodfacts.org")} style={{ minHeight: 44, justifyContent: "center" }}>
        <Text style={[type("caption"), { color: colors.brandPrimary }]}>{th ? "ข้อมูล: Open Food Facts (ODbL) · ภาพ: CC BY-SA ↗" : "Data: Open Food Facts (ODbL) · Images: CC BY-SA ↗"}</Text>
      </Pressable>
    </View>
  </View>;
}

function LiveDailyNutritionNote() {
  const account = useLocalAccount();
  const resource = mealLogResource();
  const date = resource.slice("meal-log.".length);
  const loader = useCallback(() => getMealLog(date), [date]);
  const daily = useCachedResource(resource, loader);
  // No other account's log, expired session, or cached previous-day data.
  if (!account || !daily.data || !daily.data.entries.length || daily.data.date !== date || daily.errorInfo?.code === "unauthorized") return null;
  return <DailyNutritionNote context={dailyNutritionContext(daily.data.entries)} stale={!!daily.errorInfo || daily.refreshing} />;
}

export function DailyNutritionNote({ context, demo, stale }: { context: DailyNutritionContext; demo?: boolean; stale?: boolean }) {
  const { language } = useLanguage(); const th = language === "th";
  const { colors } = useAppearance(); const type = useType();
  return <Card variant="inset"><View style={{ gap: space.sm }}>
    <Text style={[type("caption", "600"), { color: colors.text2 }]}>{demo ? (th ? "ตัวอย่างรายวัน · ข้อมูลสมมติ" : "TODAY · DEMO LOG, NOT YOUR DATA") : (th ? "จากรายการที่บันทึกวันนี้" : "FROM TODAY’S FOOD LOG")}</Text>
    <View style={{ flexDirection: "row", alignItems: "center", gap: space.md }}>
      <Text style={[type("largeTitle"), { color: colors.brandPrimary }]}>{context.lessFavorable}</Text>
      <Text style={[type("headline"), { flex: 1, color: colors.text1 }]}>{th ? "รายการ Nutri-Score D/E วันนี้" : "Nutri-Score D/E entries today"}</Text>
    </View>
    <Text style={[type("caption"), { color: colors.text2 }]}>{th ? `ทราบคะแนน ${context.known}/${context.total} รายการ · ไม่ทราบ ${context.unknown}` : `Ratings known for ${context.known}/${context.total} entries · ${context.unknown} unknown`}{stale ? (th ? " · กำลังอัปเดต/ใช้ข้อมูลที่บันทึกไว้" : " · refreshing / saved data") : ""}</Text>
    <DetailsDisclosure title={th ? "นับอย่างไร?" : "How is this counted?"}>
      <Text style={[type("footnote"), { color: colors.text2 }]}>{th ? "นับรายการที่บันทึก ไม่ใช่จำนวนชิ้นหรือเสิร์ฟ และไม่ใช่การตัดสินอาหารทั้งวันหรือเกณฑ์ความเสี่ยงทางการแพทย์" : "Counts log entries, not packages or servings. This is not a verdict on your whole diet or a medical risk threshold."}</Text>
    </DetailsDisclosure>
  </View></Card>;
}

function RecommendationCards({ products, currentGrade, opening, onOpen }: { products: ProductAlternative[]; currentGrade: string; opening: string | null; onOpen: (p: ProductAlternative) => void }) {
  const { language } = useLanguage(); const th = language === "th";
  const { colors } = useAppearance(); const type = useType();
  const [failed, setFailed] = useState<string[]>([]);
  const [loaded, setLoaded] = useState<string[]>([]);
  const visible = products.filter(p => !failed.includes(p.barcode));
  if (!visible.length) return <Text style={[type("footnote"), { color: colors.text2 }]}>{th ? "โหลดรูปสินค้าไม่ได้ จึงซ่อนคำแนะนำไว้" : "Product images could not be loaded, so these suggestions are hidden."}</Text>;
  return <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.md, paddingBottom: space.sm }}>
    {visible.map(p => {
      const imageReady = loaded.includes(p.barcode);
      const grade = scoreColors.nutri[p.nutriGrade as keyof typeof scoreColors.nutri];
      return <View key={p.barcode} style={{ width: 210, minHeight: 280, backgroundColor: colors.surface1, borderRadius: radius.card, padding: space.lg, borderWidth: 1, borderColor: colors.hairline }}>
        {!imageReady ? <Text style={[type("caption"), { position: "absolute", top: 60, left: 16, right: 16, textAlign: "center", color: colors.text2 }]}>{th ? "กำลังโหลดรูป…" : "Loading image…"}</Text> : null}
        <View style={{ gap: space.sm, opacity: imageReady ? 1 : 0 }} accessibilityElementsHidden={!imageReady} importantForAccessibility={imageReady ? "auto" : "no-hide-descendants"}>
          <Image source={{ uri: p.imageUrl }} resizeMode="contain" style={{ height: 110, width: "100%" }} accessibilityLabel={p.name} onLoad={() => setLoaded(v => rememberImage(v, p.barcode))} onError={() => setFailed(v => rememberImage(v, p.barcode))} />
          <Text style={[type("headline"), { color: colors.text1 }]} numberOfLines={3}>{p.name}</Text>
          {p.brand ? <Text style={[type("caption"), { color: colors.text2 }]} numberOfLines={1}>{p.brand}</Text> : null}
          <View style={{ alignSelf: "flex-start", backgroundColor: grade?.fill ?? colors.surface2, borderRadius: 8, paddingVertical: 5, paddingHorizontal: 8 }}><Text style={[type("footnote", "600"), { color: grade?.on ?? colors.text1 }]}>Nutri-Score {currentGrade} → {p.nutriGrade}</Text></View>
          <Button title={opening === p.barcode ? (th ? "กำลังเปิด…" : "Opening…") : (th ? "ดูสินค้า" : "View product")} variant="secondary" disabled={!!opening || !imageReady} onPress={() => onOpen(p)} />
        </View>
      </View>;
    })}
  </ScrollView>;
}
