import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { supabase } from "../lib/supabase";

export default function Login() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [linkSent, setLinkSent] = useState(false);
  
  const handleLogin = async () => {
    setError("");
    setLoading(true);

    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: {
        emailRedirectTo: "scanalyze://login",
      },
    });

    setLoading(false);

    if (error) {
      setError(error.message);
      return;
    }

    setLinkSent(true);
  };


  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[styles.container, { paddingTop: insets.top + 40 }]}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      automaticallyAdjustKeyboardInsets
    >
      <Text style={styles.title}>Log In to Scanalyze</Text>

      {linkSent ? (
        // ส่งลิงก์สำเร็จ - บอกผู้ใช้ให้ไปเช็คอีเมล
        <Text style={styles.successText}>
          Check your email! We sent a login link to {email}.
        </Text>
      ) : (
        <>
          <Text style={styles.label}>Email</Text>
          <TextInput
            style={styles.input}
            placeholder="Email"
            placeholderTextColor="rgba(0,0,0,0.5)"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            editable={!loading}
          />

          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          <Pressable
            style={[styles.loginButton, { backgroundColor: email && !loading ? "#2C5759" : "#C7C7C7" }]}
            disabled={!email || loading}
            onPress={handleLogin}
          >
            <Text style={styles.loginButtonText}>{loading ? "Sending..." : "Log In"}</Text>
          </Pressable>
        </>
      )}

      <View style={styles.dividerRow}>
        <View style={styles.line} />
        <Text style={styles.orText}>Or</Text>
        <View style={styles.line} />
      </View>

      <Pressable style={styles.socialButton}>
        <Text style={styles.socialButtonText}>Continue with Google</Text>
      </Pressable>
      <Pressable style={styles.socialButton}>
        <Text style={styles.socialButtonText}>Continue with Facebook</Text>
      </Pressable>
      <Pressable style={styles.socialButton}>
        <Text style={styles.socialButtonText}>Continue with Apple</Text>
      </Pressable>

      <Text style={styles.terms}>
        By continuing, you are agreeing to our Terms of Service and Privacy Policy.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#FAF4EE" },
  container: {
    padding: 20,
    paddingBottom: 40,
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#2C5759",
    marginBottom: 24,
  },
  label: {
    fontSize: 14,
    color: "rgba(0,0,0,0.8)",
    marginBottom: 8,
  },
  input: {
    backgroundColor: "rgba(146, 191, 179, 0.4)",
    borderRadius: 8,
    padding: 16,
    fontSize: 15,
    marginBottom: 24,
  },
  loginButton: {
    backgroundColor: "#2C5759",
    borderRadius: 10,
    paddingVertical: 16,
    alignItems: "center",
    marginBottom: 24,
  },
  loginButtonText: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "bold",
  },
  errorText: {
    color: "#E85D4E",
    fontSize: 13,
    marginBottom: 12,
  },
  successText: {
    fontSize: 15,
    color: "#2C5759",
    marginBottom: 24,
    lineHeight: 22,
  },
  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 24,
  },
  line: {
    flex: 1,
    height: 1,
    backgroundColor: "#000",
  },
  orText: {
    marginHorizontal: 12,
    fontWeight: "bold",
  },
  socialButton: {
    borderWidth: 2,
    borderColor: "#2C5759",
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: "center",
    marginBottom: 12,
  },
  socialButtonText: {
    color: "#2C5759",
    fontSize: 15,
    fontWeight: "600",
  },
  terms: {
    textAlign: "center",
    fontSize: 12,
    color: "rgba(0,0,0,0.7)",
    marginTop: 24,
  },
});