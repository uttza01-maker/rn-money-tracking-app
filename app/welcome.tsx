import { useRouter } from "expo-router";
import { Image, StyleSheet, Text, TouchableOpacity, View } from "react-native";

export default function WelcomeScreen() {
  const router = useRouter();

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <View style={styles.logoContainer}>
          {/* เปลี่ยนมาดึงภาพจากโฟลเดอร์ assets ในเครื่อง แก้ปัญหาโหลด URL ไม่ขึ้น */}
          <Image
            source={require("../assets/images/images.jpg")}
            style={styles.logoImage}
            resizeMode="contain"
          />
        </View>
        <Text style={styles.title}>Track. Manage.{"\n"}Grow.</Text>
        <Text style={styles.subtitle}>
          ปฏิวัติการจัดการเงินของคุณด้วยระบบบันทึกรายรับ-รายจ่ายที่ล้ำสมัย
          ปลอดภัย และใช้งานง่ายที่สุด
        </Text>
      </View>

      <TouchableOpacity
        style={styles.button}
        onPress={() => router.replace("/home")}
      >
        <Text style={styles.buttonText}>เริ่มต้นใช้งาน</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#121212",
    justifyContent: "space-between",
    padding: 24,
  },
  content: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 8,
  },
  logoContainer: {
    width: 95,
    height: 95,
    borderRadius: 28,
    backgroundColor: "#1E1E1E",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 32,
    borderWidth: 1.5,
    borderColor: "#6366F1",
    overflow: "hidden",
    shadowColor: "#6366F1",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 4,
  },
  logoImage: {
    width: "100%",
    height: "100%",
  },
  title: {
    fontSize: 44,
    fontWeight: "900",
    color: "#fff",
    textAlign: "center",
    marginBottom: 16,
    lineHeight: 52,
    letterSpacing: -1,
  },
  subtitle: {
    fontSize: 16,
    color: "#A0A0A0",
    textAlign: "center",
    lineHeight: 26,
    paddingHorizontal: 12,
  },
  button: {
    backgroundColor: "#6366F1",
    paddingVertical: 18,
    borderRadius: 20,
    alignItems: "center",
    marginBottom: 20,
    shadowColor: "#6366F1",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 5,
  },
  buttonText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
    letterSpacing: 0.5,
  },
});
