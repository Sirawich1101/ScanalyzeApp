import AsyncStorage from "@react-native-async-storage/async-storage";
import { getSupabase } from "./supabase";

export type PortionPreference = "package" | "serving";
async function key() {
  const { data } = await getSupabase().auth.getSession();
  return `scanalyze.portion.v1:${data.session?.user.id ?? "guest"}`;
}
export async function readPortionPreference(): Promise<PortionPreference> {
  try { return await AsyncStorage.getItem(await key()) === "serving" ? "serving" : "package"; }
  catch { return "package"; }
}
export async function savePortionPreference(value: PortionPreference) {
  await AsyncStorage.setItem(await key(), value);
}
