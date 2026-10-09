import { useLocalSearchParams, useRouter } from "expo-router";
import { Alert, Linking, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { NavBar } from "@/components/ui/NavBar";
import { useLanguage } from "@/lib/i18n";
import { useAppearance } from "@/lib/theme/AppearanceProvider";
import { useType } from "@/lib/theme/useType";

export default function Legal() {
  const { kind } = useLocalSearchParams<{ kind?: string }>();
  const privacy = kind !== "terms";
  const { language } = useLanguage();
  const th = language === "th";
  const { colors } = useAppearance();
  const type = useType();
  const router = useRouter();
  const title = privacy ? (th ? "ความเป็นส่วนตัว" : "Privacy") : (th ? "ข้อกำหนดการใช้งาน" : "Terms of use");
  const body = privacy ? (th
    ? "Scanalyze เก็บบัญชีผ่าน Supabase Auth และเก็บโปรไฟล์ เป้าหมาย สารก่อภูมิแพ้ ประวัติสแกน และบันทึกอาหารใน Supabase เพื่อให้บริการแก่คุณ\n\nเมื่อคุณยินยอมใช้ AI ภาพฉลากจะส่งผ่าน backend ไปยัง OpenAI พร้อมคำสั่งวิเคราะห์ โดยไม่แนบโปรไฟล์หรือรายการแพ้อาหาร Scanalyze ไม่บันทึกไฟล์ภาพลงฐานข้อมูลหรือดิสก์ OpenAI ประมวลผลตามเงื่อนไขของบริการ ผลวิเคราะห์อาจแสดงและบันทึกในประวัติเมื่อมีบาร์โค้ด\n\nการค้นหาสินค้าส่งบาร์โค้ดไป Open Food Facts และอาจเก็บข้อมูลสินค้าไว้เป็นแคช\n\nข้อมูลบัญชีคงอยู่จนคุณลบบัญชีจากการตั้งค่า การลบจะลบบัญชี โปรไฟล์ สารก่อภูมิแพ้ ประวัติ และบันทึกอาหารที่เชื่อมกับบัญชี ข้อมูลสินค้าส่วนกลางไม่ถูกลบ ระยะเวลาจัดเก็บในระบบสำรองและผู้ให้บริการภายนอกขึ้นกับนโยบายของผู้ให้บริการ\n\nคุณปฏิเสธการส่งภาพให้ AI ได้ทุกครั้งและยังสแกนบาร์โค้ดได้ หากต้องการสอบถามหรือใช้สิทธิด้านข้อมูล ติดต่อ sirawich.ing@gmail.com"
    : "Scanalyze uses Supabase Auth for accounts and Supabase for your profile, goals, declared allergens, scan history and meal log.\n\nWith your permission, label images and an analysis prompt are sent through our backend to OpenAI, without your profile or declared allergens. Scanalyze does not save image files to disk or database. OpenAI processes data under its service terms. Analysis may be included in history when a barcode is supplied.\n\nBarcode lookups send barcodes to Open Food Facts; product facts may be cached.\n\nAccount data remains until deletion. Delete Account in Settings removes your account and linked profile, allergens, history and meals, but not shared product facts. Provider backups and third-party retention follow their policies.\n\nYou can decline AI image sharing on each use and continue barcode scanning. Contact sirawich.ing@gmail.com for privacy questions or requests.") : (th
    ? "Scanalyze เป็นแอปทดลองเพื่อช่วยอ่านข้อมูลอาหาร ไม่ใช่เครื่องมือวินิจฉัยหรือคำแนะนำทางการแพทย์\n\nข้อมูล Open Food Facts และผล AI อาจผิด ไม่ครบ หรือล้าสมัย โปรดตรวจฉลากจริง โดยเฉพาะสารก่อภูมิแพ้และขนาดหน่วยบริโภค อย่าใช้ผลจากแอปเพียงอย่างเดียวในการตัดสินใจเกี่ยวกับการแพ้อาหาร\n\nห้ามเข้าถึงข้อมูลผู้อื่นหรือรบกวนบริการ กรุณาดูแลบัญชีของคุณ คุณสามารถหยุดใช้และลบบัญชีได้จากการตั้งค่า\n\nรุ่น Beta ไม่มีการเรียกเก็บค่าสมาชิก ฟีเจอร์และความพร้อมให้บริการอาจเปลี่ยนแปลง ติดต่อ sirawich.ing@gmail.com"
    : "Scanalyze is a beta food-information tool, not medical advice or a diagnostic device.\n\nOpen Food Facts and AI results may be incorrect, incomplete or outdated. Check the original label, especially allergens and serving sizes. Never rely on the app alone for allergy decisions.\n\nDo not access other users’ data or disrupt the service. Protect your account. You may stop using the app and delete your account in Settings.\n\nThis beta has no subscription charges. Features and availability may change. Contact sirawich.ing@gmail.com.");
  return <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }}>
    <NavBar variant="pushed" title={title} back={() => router.back()} />
    <ScrollView contentContainerStyle={{ padding: 24, paddingBottom: 48, gap: 24 }}>
      {body.split("\n\n").map((paragraph, index) => <View key={index} style={{ gap: 8 }}>
        <Text style={[type("headline"), { color: colors.brandPrimary }]}>{(privacy
          ? (th ? ["บัญชีและข้อมูลของคุณ", "ภาพที่ส่งให้ AI", "ข้อมูลสินค้า", "การเก็บและลบข้อมูล", "สิทธิและการติดต่อ"] : ["Your account and data", "Photos shared with AI", "Product data", "Retention and deletion", "Your choices and contact"])
          : (th ? ["แอปนี้ใช้เพื่ออะไร", "ตรวจฉลากจริงเสมอ", "การใช้บัญชี", "รุ่นทดลอง"] : ["What Scanalyze does", "Always check the label", "Using your account", "Beta access"]))[index]}</Text>
        <Text selectable style={[type("body"), { color: colors.text1 }]}>{paragraph}</Text>
      </View>)}
      {privacy ? <View style={{ gap: 8 }}>
        <Text style={[type("headline"), { color: colors.brandPrimary }]}>{th ? "สินค้าทางเลือก" : "Product suggestions"}</Text>
        <Text selectable style={[type("body"), { color: colors.text1 }]}>{th ? "การค้นหาทางเลือกส่งหมวดอาหารและช่วงคะแนนไป Open Food Facts ไม่ส่งโปรไฟล์ บันทึกอาหาร หรือรายการที่คุณแพ้" : "Alternative searches send food categories and rating filters to Open Food Facts, not your profile, food log or declared allergens."}</Text>
      </View> : null}
      {privacy ? <Text style={[type("headline"), { color: colors.brandPrimary }]}>{th ? "Apple และโควตา AI" : "Apple and AI usage limits"}</Text> : null}
      {privacy ? <View style={{ gap: 8 }}>
        <Text style={[type("headline"), { color: colors.brandPrimary }]}>{th ? "อาหารจากฉลาก" : "Food logged from labels"}</Text>
        <Text selectable style={[type("body"), { color: colors.text1 }]}>{th ? "เมื่อคุณยืนยันบันทึก เราเก็บชื่อ ปริมาณ และค่าที่อ่านจากฉลากในบันทึกอาหารของบัญชีคุณ ไม่เขียนทับฐานสินค้าร่วม และไม่เก็บไฟล์ภาพ ค่าที่ไม่ทราบจะไม่ถือเป็นศูนย์" : "When you confirm a label meal, its name, quantity and available label values are saved to your account’s food log, not the shared catalog. Image files are not saved. Unknown values are not treated as zero."}</Text>
      </View> : null}
      {privacy && <Text selectable style={[type("body"), { color: colors.text1, marginTop: 24 }]}>{th
        ? "Apple login (เมื่อเปิดใช้) ส่ง identity token ไป Supabase และอาจให้ชื่อกับอีเมลแบบซ่อนอีเมลจริง ตอนลบบัญชีต้องยืนยันกับ Apple เพื่อเพิกถอนสิทธิ์ก่อนลบ backend ไม่เก็บ token ที่แลกได้ ตัวนับโควตา AI เก็บจำนวนคำขอรายวัน ข้อมูลเก่ากว่าวันปัจจุบันและสองวันก่อนหน้าจะถูกลบเมื่อมีคำขอโควตาถัดไป และลบตัวนับผู้ใช้เมื่อลบบัญชี"
        : "When enabled, Apple login sends an identity token to Supabase and may provide your name and private relay email. Account deletion requires Apple reauthentication and revocation first; exchange tokens are not stored. Daily AI quota counters older than today and the previous two UTC days are purged on the next quota request. User counters are deleted with the account."}</Text>}
      {!privacy ? <View style={{ gap: 8 }}>
        <Text style={[type("headline"), { color: colors.brandPrimary }]}>{th ? "แหล่งข้อมูลและสัญญาอนุญาต" : "Data sources and licences"}</Text>
        <Text selectable style={[type("body"), { color: colors.text1 }]}>{th ? "ข้อมูลสินค้า: Open Food Facts และผู้ร่วมให้ข้อมูล · ODbL / Database Contents License\nภาพสินค้า: ผู้ร่วมให้ข้อมูล Open Food Facts · CC BY-SA" : "Product data: Open Food Facts and its contributors · ODbL / Database Contents License\nProduct images: Open Food Facts contributors · CC BY-SA"}</Text>
        {[
          { title: "Open Food Facts ↗", url: "https://openfoodfacts.org" },
          { title: th ? "สัญญาอนุญาตข้อมูลและภาพ ↗" : "Data and image licences ↗", url: "https://openfoodfacts.github.io/documentation/docs/Product-Opener/api/tutorials/license-be-on-the-legal-side/" },
        ].map(link => <Pressable key={link.url} accessibilityRole="link" onPress={() => {
          void Linking.openURL(link.url).catch(() => Alert.alert(th ? "เปิดลิงก์ไม่ได้" : "Unable to open link"));
        }} style={{ minHeight: 44, justifyContent: "center" }}>
          <Text style={[type("footnote", "600"), { color: colors.brandPrimary }]}>{link.title}</Text>
        </Pressable>)}
      </View> : null}
    </ScrollView>
  </SafeAreaView>;
}
