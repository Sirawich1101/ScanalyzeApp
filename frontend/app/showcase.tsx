/**
 * หน้า QA ภายใน — ไม่ใช่ 1 ใน 14 หน้าจอของ HANDOFF
 * รวมทุก component ทุก variant/state ไว้ที่เดียว พร้อมสลับภาษา/โหมดสีสดๆ ได้เลย
 * ไม่มีลิงก์จากหน้าไหนพาเข้ามา — เปิดตรงที่ /showcase
 *
 * state ที่ต้องกดจริงถึงจะเห็น (pressed, focused) ไม่ได้จำลองไว้แบบนิ่งๆ ในนี้
 * เพราะบนเครื่องจริงกด/โฟกัสของจริงได้อยู่แล้ว เชื่อถือได้กว่าการเลียนแบบ
 */
import { Redirect } from "expo-router";
import { useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Chip } from "@/components/ui/Chip";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Input";
import { ListRow, ListRowDotPill, ListRowIconTile, ListRowScorePair } from "@/components/ui/ListRow";
import { NavBar } from "@/components/ui/NavBar";
import { Icon } from "@/components/ui/Icon";
import { Logo } from "@/components/ui/Logo";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { ScanAction } from "@/components/ui/ScanAction";
import { ScannerChrome } from "@/components/ui/ScannerChrome";
import { ScoreBadge } from "@/components/ui/ScoreBadge";
import { Segmented } from "@/components/ui/Segmented";
import { Sheet } from "@/components/ui/Sheet";
import { Skeleton } from "@/components/ui/Skeleton";
import { Stepper } from "@/components/ui/Stepper";
import { TabBar } from "@/components/ui/TabBar";
import { UnitField } from "@/components/ui/UnitField";
import { useAppearance, type AppearanceMode } from "@/lib/theme/AppearanceProvider";
import { space } from "@/lib/theme/tokens";
import { useType } from "@/lib/theme/useType";
import { useLanguage } from "@/lib/i18n";

export default function Showcase() {
  if (!__DEV__) return <Redirect href="/" />;
  return <DevShowcase />;
}

function DevShowcase() {
  const { colors, mode, setMode } = useAppearance();
  const { language, toggleLanguage } = useLanguage();
  const type = useType();

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: colors.canvas }]} edges={["top", "bottom"]}>
      <Toolbar mode={mode} setMode={setMode} language={language} toggleLanguage={toggleLanguage} />
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Text style={[type("largeTitle"), { color: colors.text1 }]}>Component Showcase</Text>
        <Text style={[type("footnote"), { color: colors.text3, marginBottom: space.xl }]}>
          Phase 1 — foundation only. Not one of the 14 handoff screens.
        </Text>

        <IconSection />
        <ButtonSection />
        <InputSection />
        <UnitFieldSection />
        <ChipSection />
        <SegmentedSection />
        <CardSection />
        <ScoreBadgeSection />
        <ProgressBarSection />
        <ListRowSection />
        <StepperSection />
        <TabBarSection />
        <ScanActionSection />
        <NavBarSection />
        <SheetSection />
        <ScannerChromeSection />
        <EmptyStateSection />
        <SkeletonSection />
      </ScrollView>
    </SafeAreaView>
  );
}

/* ── แถบสลับภาษา/โหมดสี ── */

function Toolbar({
  mode,
  setMode,
  language,
  toggleLanguage,
}: {
  mode: AppearanceMode;
  setMode: (m: AppearanceMode) => void;
  language: string;
  toggleLanguage: () => void;
}) {
  const { colors } = useAppearance();
  const modes: AppearanceMode[] = ["system", "light", "dark"];

  return (
    <View style={[styles.toolbar, { backgroundColor: colors.surface2, borderColor: colors.hairline }]}>
      <View style={styles.toolbarGroup}>
        {modes.map((m) => (
          <Chip key={m} label={m} selected={mode === m} onPress={() => setMode(m)} />
        ))}
      </View>
      <Button title={language === "th" ? "TH" : "EN"} variant="secondary" onPress={toggleLanguage} />
    </View>
  );
}

/* ── ส่วนหัวของแต่ละ component ── */

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const { colors } = useAppearance();
  const type = useType();

  return (
    <View style={styles.section}>
      <Text style={[type("title3"), { color: colors.text1, marginBottom: space.md }]}>{title}</Text>
      <View style={{ gap: space.md }}>{children}</View>
    </View>
  );
}

function Row({ children }: { children: React.ReactNode }) {
  return <View style={styles.row}>{children}</View>;
}

/* ── Icon: HANDOFF §6's 4 custom vectors + brand mark, not a §3 component
   itself (same non-row status as Icon.tsx/CustomIcon.tsx/Logo.tsx) ── */
function IconSection() {
  const { colors } = useAppearance();
  return (
    <Section title="Icon (custom vectors)">
      <Row>
        <Icon name="i-wheat" size={32} color={colors.text1} />
        <Icon name="i-frown" size={32} color={colors.text1} />
        <Icon name="i-apple" size={32} color={colors.text1} />
        <Icon name="i-flask" size={32} color={colors.text1} />
        <Logo size={44} primaryColor={colors.brandPrimary} accentColor={colors.accentMint} />
      </Row>
    </Section>
  );
}

/* ── Button: 3 variant × (default/disabled/loading) ── */
function ButtonSection() {
  return (
    <Section title="Button">
      <Row>
        <Button title="Primary" variant="primary" onPress={() => {}} />
        <Button title="Disabled" variant="primary" disabled onPress={() => {}} />
        <Button title="Loading" variant="primary" loading onPress={() => {}} />
      </Row>
      <Row>
        <Button title="Secondary" variant="secondary" onPress={() => {}} />
        <Button title="Disabled" variant="secondary" disabled onPress={() => {}} />
      </Row>
      <Row>
        <Button title="Text button" variant="text" onPress={() => {}} />
        <Button title="With icon" variant="primary" icon="checkmark" onPress={() => {}} />
      </Row>
    </Section>
  );
}

/* ── Input: 4 variant × (default/error/disabled) ── */
function InputSection() {
  const [text, setText] = useState("");
  const [password, setPassword] = useState("hunter2");
  const [notes, setNotes] = useState("");

  return (
    <Section title="Input">
      <Input value={text} onChangeText={setText} placeholder="Email" />
      <Input value="" onChangeText={() => {}} placeholder="Required field" error="This field is required" />
      <Input value="Can't touch this" onChangeText={() => {}} disabled />
      <Input value={password} onChangeText={setPassword} variant="password" placeholder="Password" />
      <Input value="Moderately Active" onChangeText={() => {}} variant="select" onPress={() => {}} />
      <Input value={notes} onChangeText={setNotes} variant="textarea" placeholder="Notes" />
    </Section>
  );
}

/* ── UnitField: default/disabled ── */
function UnitFieldSection() {
  const [height, setHeight] = useState("170");

  return (
    <Section title="UnitField">
      <UnitField value={height} unit="cm" onChange={setHeight} />
      <UnitField value="65" unit="kg" disabled />
    </Section>
  );
}

/* ── Chip: default/selected/disabled ── */
function ChipSection() {
  const [selected, setSelected] = useState<string[]>(["Milk"]);
  const labels = ["Milk", "Eggs", "Peanuts", "Shellfish"];

  return (
    <Section title="Chip">
      <Row>
        {labels.map((l) => (
          <Chip
            key={l}
            label={l}
            selected={selected.includes(l)}
            onPress={() => setSelected((s) => (s.includes(l) ? s.filter((x) => x !== l) : [...s, l]))}
          />
        ))}
        <Chip label="Disabled" disabled />
      </Row>
    </Section>
  );
}

/* ── Segmented: 2 กับ 3 ช่อง + badge ── */
function SegmentedSection() {
  const [i2, setI2] = useState(0);
  const [i3, setI3] = useState(1);

  return (
    <Section title="Segmented">
      <Segmented items={[{ label: "Simple" }, { label: "Explain" }]} index={i2} onChange={setI2} />
      <Segmented
        items={[{ label: "All" }, { label: "Breakfast" }, { label: "Deep Dive", badge: true }]}
        index={i3}
        onChange={setI3}
      />
      <Segmented items={[{ label: "Disabled" }, { label: "Segmented" }]} index={0} onChange={() => {}} disabled />
    </Section>
  );
}

/* ── Card: default/brand/inset, มี onPress ตัวอย่างหนึ่งใบ, loading ── */
function CardSection() {
  const { colors } = useAppearance();
  const type = useType();

  return (
    <Section title="Card">
      <Card>
        <Text style={[type("body"), { color: colors.text1 }]}>Default card — surface-1 + E1</Text>
      </Card>
      <Card variant="brand">
        <Text style={[type("body"), { color: colors.brandPrimary }]}>Brand tint card</Text>
      </Card>
      <Card variant="inset">
        <Text style={[type("body"), { color: colors.text1 }]}>Inset card — no shadow</Text>
      </Card>
      <Card onPress={() => {}}>
        <Text style={[type("body"), { color: colors.text1 }]}>Pressable card (try pressing it)</Text>
      </Card>
      <Card loading>
        <Text>hidden while loading</Text>
      </Card>
      <Card variant="brand" selected>
        <Text style={[type("body"), { color: colors.brandPrimary }]}>Selected (brandBorder ring) — HANDOFF §4</Text>
      </Card>
    </Section>
  );
}

/* ── ScoreBadge: nutri A–E, nova 1–4, lg/sm, solid/tint, reveal ── */
function ScoreBadgeSection() {
  return (
    <Section title="ScoreBadge">
      <Row>
        {(["A", "B", "C", "D", "E"] as const).map((v) => (
          <ScoreBadge key={v} kind="nutri" value={v} />
        ))}
      </Row>
      <Row>
        {([1, 2, 3, 4] as const).map((v) => (
          <ScoreBadge key={v} kind="nova" value={v} />
        ))}
      </Row>
      <Row>
        <ScoreBadge kind="nutri" value="A" size="sm" />
        <ScoreBadge kind="nutri" value="D" fill="tint" />
        <ScoreBadge kind="nova" value={3} reveal />
      </Row>
    </Section>
  );
}

/* ── ProgressBar: label ปกติ, over-target, label-less standalone, loading ── */
function ProgressBarSection() {
  return (
    <Section title="ProgressBar">
      <ProgressBar value={1450} target={2000} unit="kcal" label="Calories" showRemaining />
      <ProgressBar value={95} target={80} unit="g" label="Protein (over target)" />
      <ProgressBar value={40} target={70} unit="g" fill="progressFillStandalone" />
      <ProgressBar value={0} target={100} unit="kcal" label="Loading…" loading />
    </Section>
  );
}

/* ── ListRow: icon-tile leading, dot+pill trailing, score-pair trailing, empty, loading ── */
function ListRowSection() {
  const { colors } = useAppearance();

  return (
    <Section title="ListRow">
      <ListRow
        title="Maggi Soy Sauce"
        subtitle="Scanned 2 hours ago"
        leading={<ListRowIconTile icon="house" hue={colors.brandPrimary} />}
        trailing={<ListRowDotPill dotColor={colors.danger} label="NOVA 4" />}
        onPress={() => {}}
      />
      <ListRow
        title="Instant noodles"
        subtitle="High in sodium"
        leading={<ListRowIconTile icon="chart.bar" hue={colors.warning} />}
        trailing={
          <ListRowScorePair
            left={<ScoreBadge kind="nutri" value="D" size="sm" />}
            right={<ScoreBadge kind="nova" value={4} size="sm" />}
          />
        }
      />
      <ListRow title="No subtitle — empty state" />
      <ListRow title="Loading…" loading />
    </Section>
  );
}

/* ── Stepper ── */
function StepperSection() {
  const [portion, setPortion] = useState(1);

  return (
    <Section title="Stepper">
      <Stepper value={portion} min={0} max={5} onChange={setPortion} unit="serving" />
    </Section>
  );
}

/* ── TabBar (โชว์กลางบล็อกเปรียบเทียบ ไม่ได้ fix ที่ก้นจอจริงในหน้านี้) ── */
function TabBarSection() {
  const [active, setActive] = useState(0);

  return (
    <Section title="TabBar">
      <View style={{ height: 110, justifyContent: "flex-end" }}>
        <TabBar
          tabs={[
            { label: "Home", icon: "house" },
            { label: "Overview", icon: "chart.bar" },
            { label: "Meal Log", icon: "calendar" },
          ]}
          active={active}
          onChange={setActive}
        />
      </View>
    </Section>
  );
}

/* ── ScanAction ── */
function ScanActionSection() {
  return (
    <Section title="ScanAction">
      <View style={{ height: 90, alignItems: "flex-end", justifyContent: "center", paddingRight: space.xl }}>
        <ScanAction onPress={() => {}} />
      </View>
    </Section>
  );
}

/* ── NavBar: root(large title, มี scrollY จำลอง)/pushed/modal ── */
function NavBarSection() {
  const { colors } = useAppearance();

  return (
    <Section title="NavBar">
      <Text style={{ color: colors.text3, fontSize: 12 }}>root — large title</Text>
      <View style={{ borderWidth: 1, borderColor: colors.hairline, borderRadius: 12, overflow: "hidden" }}>
        <NavBar title="Home" variant="root" largeTitle />
      </View>
      <Text style={{ color: colors.text3, fontSize: 12 }}>pushed — back chevron + inline title</Text>
      <View style={{ borderWidth: 1, borderColor: colors.hairline, borderRadius: 12, overflow: "hidden" }}>
        <NavBar title="Health Goal" variant="pushed" back={() => {}} />
      </View>
      <Text style={{ color: colors.text3, fontSize: 12 }}>modal — close X</Text>
      <View style={{ borderWidth: 1, borderColor: colors.hairline, borderRadius: 12, overflow: "hidden" }}>
        <NavBar title="Log In" variant="modal" back={() => {}} />
      </View>
    </Section>
  );
}

/* ── Sheet: กดเปิดจริง ── */
function SheetSection() {
  const [open, setOpen] = useState(false);
  const { colors } = useAppearance();
  const type = useType();

  return (
    <Section title="Sheet">
      <Button title="Open sheet" variant="secondary" onPress={() => setOpen(true)} />
      <Sheet visible={open} onDismiss={() => setOpen(false)}>
        <Text style={[type("title3"), { color: colors.text1, marginBottom: space.sm }]}>Add to Meal Log</Text>
        <Text style={[type("body"), { color: colors.text2 }]}>Sample sheet content — tap outside or the grabber area to dismiss.</Text>
      </Sheet>
    </Section>
  );
}

/* ── ScannerChrome: บนพื้นเข้มจำลองกล้อง ── */
function ScannerChromeSection() {
  const [mode, setModeS] = useState<"barcode" | "aiMeal">("barcode");
  const [torch, setTorch] = useState(false);

  return (
    <Section title="ScannerChrome">
      <View style={{ height: 320, backgroundColor: "#000", borderRadius: 16, overflow: "hidden" }}>
        <ScannerChrome
          mode={mode}
          onModeChange={setModeS}
          torch={torch}
          onTorchToggle={() => setTorch((t) => !t)}
          onCapture={() => {}}
          onClose={() => {}}
          onFlipCamera={() => {}}
          onPickPhoto={() => {}}
        />
      </View>
    </Section>
  );
}

/* ── EmptyState ── */
function EmptyStateSection() {
  return (
    <Section title="EmptyState">
      <EmptyState glyph="tray" line="No scans yet today" actionTitle="Scan a product" onPress={() => {}} />
    </Section>
  );
}

/* ── Skeleton ── */
function SkeletonSection() {
  return (
    <Section title="Skeleton">
      <Skeleton width="70%" height={16} />
      <Skeleton width={44} height={44} radius={12} />
    </Section>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  toolbar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: space.md,
    borderBottomWidth: 1,
    gap: space.sm,
  },
  toolbarGroup: { flexDirection: "row", gap: space.xs },
  scrollContent: { padding: space.xl, paddingBottom: space.xxl * 2 },
  section: { marginBottom: space.xxl },
  row: { flexDirection: "row", flexWrap: "wrap", gap: space.sm, alignItems: "center" },
});
