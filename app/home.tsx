import { useFocusEffect } from "@react-navigation/native";
import { useRouter } from "expo-router";
import { useCallback, useState } from "react";
import {
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { supabase } from "../services/supabase";

type Transaction = {
  id: string;
  type: "income" | "expense";
  amount: number;
  category: string;
  note: string;
  date: string;
};

export default function HomeScreen() {
  const router = useRouter();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [balance, setBalance] = useState<number>(0); // เปลี่ยนมาใช้ State จัดการยอดเงินคงเหลือแทน
  const [loading, setLoading] = useState(true);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      // 1. ดึงรายการล่าสุด 20 รายการเพื่อโชว์บนหน้าจอ
      const { data: txData, error: txError } = await supabase
        .from("transactions")
        .select("*")
        .order("date", { ascending: false })
        .limit(20);

      if (txError) throw txError;
      if (txData) setTransactions(txData);

      // 2. คิวรีข้อมูลทั้งหมดมาคำนวณ Balance ที่ถูกต้องจริง ๆ จากระบบ (แก้ปัญหาจุดที่ 1)
      const { data: allData, error: allError } = await supabase
        .from("transactions")
        .select("type, amount");

      if (allError) throw allError;

      if (allData) {
        const total = allData.reduce((acc, curr) => {
          const amt =
            typeof curr.amount === "string"
              ? parseFloat(curr.amount)
              : curr.amount;
          return curr.type === "income" ? acc + amt : acc - amt;
        }, 0);
        setBalance(total);
      }
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchDashboardData();
    }, []),
  );

  return (
    <View style={styles.container}>
      {/* Total Balance Card */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>ยอดเงินคงเหลือทั้งหมด</Text>
        <Text style={styles.cardAmount}>
          ฿
          {balance.toLocaleString(undefined, {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}
        </Text>
        <View style={styles.cardPulse} />
      </View>

      {/* Action Buttons */}
      <View style={styles.actionRow}>
        <TouchableOpacity
          style={[
            styles.actionButton,
            { backgroundColor: "#14532D", borderColor: "#22C55E" },
          ]}
          onPress={() => router.push("/income")}
        >
          <Text style={[styles.actionText, { color: "#4ADE80" }]}>
            + รายรับ
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.actionButton,
            { backgroundColor: "#7F1D1D", borderColor: "#EF4444" },
          ]}
          onPress={() => router.push("/expenses")}
        >
          <Text style={[styles.actionText, { color: "#F87171" }]}>
            - รายจ่าย
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.statsRow}>
        <TouchableOpacity
          style={styles.statsButton}
          onPress={() => router.push("/statistics" as any)}
        >
          <Text style={styles.statsButtonText}>ดูสถิติรายรับ-รายจ่าย</Text>
        </TouchableOpacity>
      </View>

      {/* Transaction History List */}
      <Text style={styles.sectionTitle}>รายการล่าสุด</Text>
      <FlatList
        data={transactions}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={fetchDashboardData}
            tintColor="#6366F1"
          />
        }
        // แก้ไขจุดที่ 2: ถอดปีกกาตัวนอกสุดออกเพื่อแก้ Syntax Error
        ListEmptyComponent={
          !loading ? (
            <Text style={styles.emptyText}>
              ยังไม่มีรายการในขณะนี้ สไลด์ลงเพื่อรีเฟรช
            </Text>
          ) : null
        }
        renderItem={({ item }) => {
          // ป้องกันสัญกรณ์ที่เป็น String จาก DB
          const itemAmount =
            typeof item.amount === "string"
              ? parseFloat(item.amount)
              : item.amount;

          return (
            <View style={styles.txRow}>
              <View style={styles.txLeft}>
                <View
                  style={[
                    styles.avatar,
                    {
                      backgroundColor:
                        item.type === "income" ? "#14532D" : "#7F1D1D",
                    },
                  ]}
                >
                  <Text style={styles.avatarText}>
                    {item.category ? item.category.substring(0, 1) : "?"}
                  </Text>
                </View>
                <View style={styles.txInfo}>
                  <Text style={styles.txCategory}>{item.category}</Text>
                  <Text style={styles.txNote} numberOfLines={1}>
                    {item.note || item.date}
                  </Text>
                </View>
              </View>
              <Text
                style={[
                  styles.txAmount,
                  { color: item.type === "income" ? "#4ADE80" : "#F87171" },
                ]}
              >
                {item.type === "income" ? "+" : "-"}฿
                {/* แก้ไขจุดที่ 4: ใส่คู่กำหนดทศนิยมให้ครบถ้วน */}
                {itemAmount.toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </Text>
            </View>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 20, paddingTop: 20 },
  card: {
    backgroundColor: "#1E1E1E",
    borderRadius: 28,
    padding: 32,
    alignItems: "center",
    marginBottom: 24,
    borderWidth: 1,
    borderColor: "#2E2E2E",
    position: "relative",
    overflow: "hidden",
  },
  cardTitle: {
    color: "#A3A3A3",
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 8,
    letterSpacing: 0.5,
  },
  cardAmount: {
    color: "#fff",
    fontSize: 38,
    fontWeight: "900",
    letterSpacing: -0.5,
  },
  cardPulse: {
    position: "absolute",
    top: -20,
    right: -20,
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "#6366F1",
    opacity: 0.1,
  },
  actionRow: { flexDirection: "row", gap: 16, marginBottom: 16 },
  actionButton: {
    flex: 1,
    paddingVertical: 18,
    borderRadius: 20,
    alignItems: "center",
    borderWidth: 1,
  },
  actionText: { fontSize: 16, fontWeight: "bold", letterSpacing: 0.5 },
  statsRow: { marginBottom: 28 },
  statsButton: {
    backgroundColor: "#2563EB",
    paddingVertical: 16,
    borderRadius: 20,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#1D4ED8",
    shadowColor: "#2563EB",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 14,
  },
  statsButtonText: { color: "#D6E4FF", fontSize: 16, fontWeight: "700" },
  sectionTitle: {
    color: "#fff",
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 16,
    letterSpacing: 0.3,
  },
  txRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#1E1E1E",
    padding: 14,
    borderRadius: 20,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#2A2A2A",
  },
  txLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    marginRight: 16,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
  },
  avatarText: { color: "#fff", fontSize: 16, fontWeight: "bold" },
  txInfo: { marginLeft: 14, flex: 1 },
  txCategory: { color: "#fff", fontSize: 16, fontWeight: "600" },
  txNote: { color: "#A3A3A3", fontSize: 12, marginTop: 4 },
  txAmount: { fontSize: 16, fontWeight: "bold" },
  emptyText: {
    color: "#525252",
    textAlign: "center",
    marginTop: 40,
    fontSize: 14,
  },
});
