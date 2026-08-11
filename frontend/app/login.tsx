import { Link } from "expo-router";
import { useState } from "react";
import { Keyboard, Pressable, StyleSheet, Text, TextInput, View } from "react-native";

export default function Login() {
  const [email, setEmail] = useState("");
  

  return (
    <Pressable style={{ flex: 1 }} onPress={Keyboard.dismiss}>
      <View style={styles.container}>
      <Text style={styles.title}>Log In to Scanalyze</Text>
      <Text style={styles.label}>Email</Text>
      <TextInput
        style={styles.input}
        placeholder="Email"
        placeholderTextColor="rgba(0,0,0,0.5)"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
      />

      <Link href="/about-you" asChild>
        <Pressable
          style={[styles.loginButton, { backgroundColor: email ? "#2C5759" : "#C7C7C7" }]}
          disabled={!email}
        >
          <Text style={styles.loginButtonText}>Log In</Text>
        </Pressable>
      </Link>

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
    </View>
  </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FAF4EE",
    padding: 20,
    paddingTop: 100,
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
    color: "#2C5759",
    fontSize: 15,
    fontWeight: "bold",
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