import { useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { supabase } from "../services/supabase";

export default function ExpensesScreen() {
  const router = useRouter();
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("");
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSave = async () => {
    if (!amount || !category)
      return Alert.alert("Error", "กรุณากรอกจำนวนเงินและหมวดหมู่ให้ครบถ้วน");

    setLoading(true);
    const { error } = await supabase.from("transactions").insert({
      type: "expense",
      amount: parseFloat(amount),
      category,
      note: note || null,
    });
    setLoading(false);

    if (error) {
      Alert.alert("เกิดข้อผิดพลาด", error.message);
    } else {
      router.back();
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.formGroup}>
        <Text style={styles.label}>จำนวนเงินรายจ่าย (฿)</Text>
        <TextInput
          style={[styles.input, styles.amountInput]}
          keyboardType="numeric"
          placeholder="0.00"
          placeholderTextColor="#333"
          value={amount}
          onChangeText={setAmount}
          autoFocus
        />

        <Text style={styles.label}>หมวดหมู่</Text>
        <TextInput
          style={styles.input}
          placeholder="เช่น ค่าอาหาร, เดินทาง, ช้อปปิ้ง"
          placeholderTextColor="#444"
          value={category}
          onChangeText={setCategory}
        />

        <Text style={styles.label}>บันทึกเพิ่มเติม</Text>
        <TextInput
          style={styles.input}
          placeholder="รายละเอียดเพิ่มเติม..."
          placeholderTextColor="#444"
          value={note}
          onChangeText={setNote}
        />
      </View>

      <TouchableOpacity
        style={[styles.button, loading && styles.buttonDisabled]}
        onPress={handleSave}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.buttonText}>บันทึกรายจ่าย</Text>
        )}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, justifyContent: "space-between" },
  formGroup: { flex: 1 },
  label: {
    color: "#A3A3A3",
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 10,
    marginTop: 20,
  },
  input: {
    backgroundColor: "#1E1E1E",
    color: "#fff",
    padding: 18,
    borderRadius: 18,
    fontSize: 16,
    borderWidth: 1,
    borderColor: "#2E2E2E",
  },
  amountInput: {
    fontSize: 36,
    fontWeight: "900",
    color: "#F87171",
    textAlign: "center",
    paddingVertical: 20,
    borderColor: "#7F1D1D",
  },
  button: {
    backgroundColor: "#EF4444",
    padding: 18,
    borderRadius: 20,
    alignItems: "center",
    marginBottom: 20,
    shadowColor: "#EF4444",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
  },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: "#fff", fontSize: 18, fontWeight: "bold" },
});
