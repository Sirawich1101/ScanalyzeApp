import AsyncStorage from "@react-native-async-storage/async-storage";
import { getLocalAccount } from "./localAccount";

export type PortionPreference = "package" | "serving";
function key() {
  // A local display preference must never wait for token refresh/network connectivity.
  return `scanalyze.portion.v1:${getLocalAccount()?.id ?? "guest"}`;
}
export async function readPortionPreference(): Promise<PortionPreference> {
  try { return await AsyncStorage.getItem(key()) === "serving" ? "serving" : "package"; }
  catch { return "package"; }
}
export async function savePortionPreference(value: PortionPreference) {
  await AsyncStorage.setItem(key(), value);
}
