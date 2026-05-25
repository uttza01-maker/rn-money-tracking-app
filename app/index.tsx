// app/index.tsx
import { useRouter } from "expo-router";
import { useEffect } from "react";
// 1. เพิ่ม Image เข้ามาใน import
import { ActivityIndicator, Image, StyleSheet, Text, View } from "react-native";

export default function Index() {
  const router = useRouter();

  useEffect(() => {
    // หน่วงเวลา 2500 มิลลิวินาที (2.5 วินาที) แล้วค่อยรีไดเรคไปหน้า welcome
    const timer = setTimeout(() => {
      router.replace("/welcome");
    }, 2500);

    // ล้าง timer เมื่อ component ถูก unmount เพื่อป้องกัน memory leak
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <View style={styles.container}>
      <View style={styles.logoContainer}>
        {/* 2. เปลี่ยนจาก Text อิโมจิ เป็น Component Image */}
        <Image
          source={require("../assets/images/money-bag.png")}
          style={styles.logoImage}
          resizeMode="contain" // ปรับรูปให้อยู่ในกรอบพอดี ไม่บิดเบี้ยว
        />
      </View>

      <Text style={styles.appName}>money tracking</Text>
      <Text style={styles.appSubtitle}>FINTECH ECOSYSTEM</Text>

      {/* Loading Indicator แบบล้ำๆ */}
      <View style={styles.loadingBox}>
        <ActivityIndicator size="small" color="#6366F1" />
        <Text style={styles.loadingText}>INITIALIZING SYSTEM...</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#121212",
    justifyContent: "center",
    alignItems: "center",
  },
  logoContainer: {
    width: 90,
    height: 90,
    borderRadius: 30,
    backgroundColor: "#1E1E1E",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#333",
    shadowColor: "#6366F1",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 5,
    marginBottom: 24,
    overflow: "hidden", // บังคับให้รูปไม่ทะลุขอบมนของกล่อง
  },
  // 3. เพิ่มสไตล์สำหรับจัดการขนาดของรูปโลโก้
  logoImage: {
    width: "70%", // ปรับขนาดความกว้างตามความเหมาะสมของดีไซน์
    height: "70%", // ปรับขนาดความสูงตามความเหมาะสมของดีไซน์
  },
  appName: {
    color: "#fff",
    fontSize: 28,
    fontWeight: "900",
    letterSpacing: 4,
  },
  appSubtitle: {
    color: "#6366F1",
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 6,
    marginTop: 8,
    opacity: 0.8,
  },
  loadingBox: {
    position: "absolute",
    bottom: 60,
    alignItems: "center",
    flexDirection: "row",
    gap: 10,
  },
  loadingText: {
    color: "#525252",
    fontSize: 11,
    fontWeight: "600",
    letterSpacing: 2,
  },
});
