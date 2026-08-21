import { CameraView, useCameraPermissions } from "expo-camera";
import { useRouter } from "expo-router";
import { useRef, useState } from "react";
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AnalysisResult } from "../components/AnalysisResult";
import { labelToAnalysisView } from "../lib/analysisView";
import { ApiRequestError, analyzeLabel } from "../lib/api";
import type { AnalyzeLabelResponse } from "../lib/types";

type Stage = "camera" | "preview" | "submitting" | "result" | "error";

export default function LabelScan() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);

  const [facing, setFacing] = useState<"front" | "back">("back");
  const [stage, setStage] = useState<Stage>("camera");
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [result, setResult] = useState<AnalyzeLabelResponse | null>(null);
  const [error, setError] = useState("");

  if (!permission) {
    return <View style={styles.screen} />;
  }

  if (!permission.granted) {
    return (
      <View style={[styles.screen, styles.centerContent]}>
        <Text style={styles.permissionText}>
          Scanalyze needs camera access to scan product labels.
        </Text>
        <Pressable style={styles.permissionButton} onPress={requestPermission}>
          <Text style={styles.permissionButtonText}>Grant Camera Access</Text>
        </Pressable>
      </View>
    );
  }

  const handleCapture = async () => {
    if (!cameraRef.current) return;
    try {
      const photo = await cameraRef.current.takePictureAsync({ quality: 0.7 });
      setPhotoUri(photo.uri);
      setStage("preview");
    } catch {
      setError("Couldn't take the photo — please try again.");
      setStage("error");
    }
  };

  const handleRetake = () => {
    setPhotoUri(null);
    setStage("camera");
  };

  const handleUsePhoto = async () => {
    if (!photoUri) return;
    setStage("submitting");
    setError("");

    try {
      const response = await analyzeLabel({ uri: photoUri, name: "label.jpg", type: "image/jpeg" });
      setResult(response);
      setStage("result");
    } catch (err) {
      const message = err instanceof ApiRequestError ? err.message : "เกิดข้อผิดพลาดที่ไม่รู้จัก";
      setError(message);
      setStage("error");
    }
  };

  if (stage === "result" && result) {
    return (
      <AnalysisResult
        view={labelToAnalysisView(result)}
        onBack={() => router.back()}
        onScanAnother={() => {
          setResult(null);
          setPhotoUri(null);
          setStage("camera");
        }}
      />
    );
  }

  if (stage === "submitting") {
    return (
      <View style={[styles.screen, styles.centerContent]}>
        <ActivityIndicator size="large" color="#fff" />
        <Text style={styles.permissionText}>Reading the label...</Text>
      </View>
    );
  }

  if (stage === "error") {
    return (
      <View style={[styles.screen, styles.centerContent]}>
        <Text style={styles.permissionText}>{error}</Text>
        <Pressable style={styles.permissionButton} onPress={handleRetake}>
          <Text style={styles.permissionButtonText}>Try Again</Text>
        </Pressable>
        <Pressable style={styles.closeButtonBottom} onPress={() => router.back()}>
          <Text style={styles.permissionButtonText}>Close</Text>
        </Pressable>
      </View>
    );
  }

  if (stage === "preview" && photoUri) {
    return (
      <View style={styles.screen}>
        <Image source={{ uri: photoUri }} style={StyleSheet.absoluteFillObject} resizeMode="cover" />

        <View style={[styles.overlay, { paddingTop: insets.top + 16 }]}>
          <Pressable style={styles.closeButton} onPress={() => router.back()}>
            <Text style={styles.closeButtonText}>✕</Text>
          </Pressable>
        </View>

        <View style={[styles.previewActions, { paddingBottom: insets.bottom + 24 }]}>
          <Pressable style={styles.retakeButton} onPress={handleRetake}>
            <Text style={styles.retakeButtonText}>Retake</Text>
          </Pressable>
          <Pressable style={styles.usePhotoButton} onPress={handleUsePhoto}>
            <Text style={styles.usePhotoButtonText}>Use Photo</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <CameraView ref={cameraRef} style={StyleSheet.absoluteFillObject} facing={facing} mode="picture" />

      <View style={[styles.overlay, { paddingTop: insets.top + 16 }]}>
        <Pressable style={styles.closeButton} onPress={() => router.back()}>
          <Text style={styles.closeButtonText}>✕</Text>
        </Pressable>
        <Pressable
          style={styles.closeButton}
          onPress={() => setFacing((f) => (f === "back" ? "front" : "back"))}
        >
          <Text style={styles.closeButtonText}>⟲</Text>
        </Pressable>
      </View>

      <View style={styles.viewfinderContainer}>
        <View style={styles.viewfinder} />
        <Text style={styles.hintText}>Fit the whole ingredients label in the frame</Text>
      </View>

      <View style={[styles.captureRow, { paddingBottom: insets.bottom + 24 }]}>
        <Pressable style={styles.captureButton} onPress={handleCapture}>
          <View style={styles.captureButtonInner} />
        </Pressable>
        <Pressable style={styles.modeToggleButton} onPress={() => router.replace("/scan")}>
          <Text style={styles.modeToggleButtonText}>Scan a barcode instead</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#000",
  },
  centerContent: {
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  permissionText: {
    color: "#fff",
    fontSize: 16,
    textAlign: "center",
    marginBottom: 24,
  },
  permissionButton: {
    backgroundColor: "#2C5759",
    borderRadius: 10,
    paddingVertical: 14,
    paddingHorizontal: 24,
    marginBottom: 12,
  },
  closeButtonBottom: {
    borderColor: "#fff",
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 14,
    paddingHorizontal: 24,
    marginTop: 12,
  },
  permissionButtonText: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "bold",
  },
  overlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 20,
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(0,0,0,0.5)",
    alignItems: "center",
    justifyContent: "center",
  },
  closeButtonText: {
    color: "#fff",
    fontSize: 18,
  },
  viewfinderContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  viewfinder: {
    width: 280,
    height: 200,
    borderRadius: 16,
    borderWidth: 3,
    borderColor: "#fff",
  },
  hintText: {
    color: "#fff",
    fontSize: 14,
    marginTop: 16,
    paddingHorizontal: 32,
    textAlign: "center",
  },
  captureRow: {
    alignItems: "center",
  },
  captureButton: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 4,
    borderColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
  },
  captureButtonInner: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "#fff",
  },
  previewActions: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "center",
    gap: 12,
    paddingHorizontal: 20,
  },
  retakeButton: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#fff",
    borderRadius: 10,
    paddingVertical: 16,
    alignItems: "center",
  },
  retakeButtonText: { color: "#fff", fontSize: 15, fontWeight: "bold" },
  usePhotoButton: {
    flex: 1,
    backgroundColor: "#2C5759",
    borderRadius: 10,
    paddingVertical: 16,
    alignItems: "center",
  },
  usePhotoButtonText: { color: "#fff", fontSize: 15, fontWeight: "bold" },
  modeToggleButton: {
    marginTop: 16,
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  modeToggleButtonText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "600",
    textDecorationLine: "underline",
  },
});
