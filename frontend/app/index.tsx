import { Link } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

export default function Index() {
  return (
    <View style={styles.container}>
      <Text style={styles.logo}>Scanalyze</Text>
      <Text style={styles.tagline}>Scan smarter. Eat better.</Text>

      <Link href="/login" asChild>
        <Pressable style={styles.joinButton}>
          <Text style={styles.joinButtonText}>Join for free</Text>
        </Pressable>
      </Link>

      <Link href="/login" asChild>
        <Pressable>
          <Text style={styles.loginText}>Login</Text>
        </Pressable>
      </Link>

      <Link href="/scan" asChild>
        <Pressable>
          <Text style={styles.loginText}>Test: Open Scanner</Text>
        </Pressable>
      </Link>

      <Link href="/about-you" asChild>
        <Pressable>
          <Text style={styles.loginText}>Test: Open Onboarding</Text>
        </Pressable>
      </Link>

      <Link href="/home" asChild>
        <Pressable>
          <Text style={styles.loginText}>Test: Open Home</Text>
        </Pressable>
      </Link>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#FBF6EE",
    padding: 24,
  },
  logo: {
    fontSize: 32,
    fontWeight: "bold",
    color: "#2A4F4F",
    marginBottom: 8,
  },
  tagline: {
    fontSize: 14,
    color: "#2A4F4F",
    marginBottom: 60,
  },
  joinButton: {
    backgroundColor: "#2A4F4F",
    paddingVertical: 14,
    paddingHorizontal: 40,
    borderRadius: 100,
    marginBottom: 20,
  },
  joinButtonText: {
    color: "#FBF6EE",
    fontSize: 16,
    fontWeight: "600",
  },
  loginText: {
    color: "#2A4F4F",
    fontSize: 14,
  },
});