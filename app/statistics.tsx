import { useFocusEffect } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    Modal,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import Svg, { Path } from "react-native-svg";
import { supabase } from "../services/supabase";

type Transaction = {
  id: string;
  type: "income" | "expense";
  amount: number | string;
  category: string;
  note: string | null;
  date: string;
};

const MONTHS = [
  "ม.ค.",
  "ก.พ.",
  "มี.ค.",
  "เม.ย.",
  "พ.ค.",
  "มิ.ย.",
  "ก.ค.",
  "ส.ค.",
  "ก.ย.",
  "ต.ค.",
  "พ.ย.",
  "ธ.ค.",
];
const YEARS = [2024, 2025, 2026, 2027];

function toNumber(value: number | string): number {
  return typeof value === "string" ? parseFloat(value) || 0 : value;
}

function isValidDateString(value: string) {
  if (!value) return false;
  const parts = value.split("-");
  if (parts.length !== 3) return false;
  const [year, month, day] = parts.map(Number);
  if (!year || !month || !day) return false;
  const date = new Date(year, month - 1, day);
  return (
    date.getFullYear() === year &&
    date.getMonth() + 1 === month &&
    date.getDate() === day
  );
}

const PIE_COLORS = [
  "#2563EB",
  "#4ADE80",
  "#F87171",
  "#FBBF24",
  "#A78BFA",
  "#38BDF8",
];
const PIE_SIZE = 180;
const PIE_RADIUS = PIE_SIZE / 2;
const CENTER = PIE_SIZE / 2;

function createArcPath(startPercent: number, endPercent: number) {
  if (endPercent - startPercent >= 0.999) {
    return `M ${CENTER} ${CENTER} m 0 -${PIE_RADIUS} a ${PIE_RADIUS} ${PIE_RADIUS} 0 1 1 0 ${PIE_SIZE} a ${PIE_RADIUS} ${PIE_RADIUS} 0 1 1 0 -${PIE_SIZE}`;
  }
  const startAngle = 2 * Math.PI * startPercent - Math.PI / 2;
  const endAngle = 2 * Math.PI * endPercent - Math.PI / 2;
  const x1 = CENTER + PIE_RADIUS * Math.cos(startAngle);
  const y1 = CENTER + PIE_RADIUS * Math.sin(startAngle);
  const x2 = CENTER + PIE_RADIUS * Math.cos(endAngle);
  const y2 = CENTER + PIE_RADIUS * Math.sin(endAngle);
  const largeArcFlag = endPercent - startPercent > 0.5 ? 1 : 0;

  return `M ${CENTER} ${CENTER} L ${x1} ${y1} A ${PIE_RADIUS} ${PIE_RADIUS} 0 ${largeArcFlag} 1 ${x2} ${y2} Z`;
}

export default function StatisticsScreen() {
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [rangeStart, setRangeStart] = useState("");
  const [rangeEnd, setRangeEnd] = useState("");
  const [rangeError, setRangeError] = useState("");
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [selectedTx, setSelectedTx] = useState<Transaction | null>(null);
  const [editAmount, setEditAmount] = useState("");
  const [editCategory, setEditCategory] = useState("");
  const [editNote, setEditNote] = useState("");
  const [editDate, setEditDate] = useState("");

  const fetchTransactions = useCallback(async () => {
    setLoading(true);
    let start = "";
    let end = "";

    if (rangeStart || rangeEnd) {
      if (!isValidDateString(rangeStart) || !isValidDateString(rangeEnd)) {
        setRangeError("รูปแบบวันที่ต้องเป็น YYYY-MM-DD");
        setTransactions([]);
        setLoading(false);
        return;
      }
      if (new Date(rangeStart) > new Date(rangeEnd)) {
        setRangeError("วันที่เริ่มต้นต้องไม่อยู่หลังวันที่สิ้นสุด");
        setTransactions([]);
        setLoading(false);
        return;
      }
      setRangeError("");
      start = rangeStart;
      end = rangeEnd;
    } else {
      setRangeError("");
      const startDate = new Date(selectedYear, selectedMonth, 1);
      const endDate = new Date(selectedYear, selectedMonth + 1, 0);

      const pad = (n: number) => (n < 10 ? "0" + n : n);
      start = `${startDate.getFullYear()}-${pad(startDate.getMonth() + 1)}-01`;
      end = `${endDate.getFullYear()}-${pad(endDate.getMonth() + 1)}-${pad(endDate.getDate())}`;
    }

    const { data, error } = await supabase
      .from("transactions")
      .select("*")
      .gte("date", start)
      .lte("date", end)
      .order("date", { ascending: true });

    if (error) {
      console.error("Supabase fetch error:", error.message);
      setTransactions([]);
    } else if (data) {
      setTransactions(data as Transaction[]);
    }
    setLoading(false);
  }, [rangeStart, rangeEnd, selectedMonth, selectedYear]);

  useFocusEffect(
    useCallback(() => {
      fetchTransactions();
    }, [fetchTransactions]),
  );

  const summary = useMemo(() => {
    return transactions.reduce(
      (acc, item) => {
        const amount = toNumber(item.amount);
        if (item.type === "income") acc.income += amount;
        if (item.type === "expense") acc.expense += amount;
        return acc;
      },
      { income: 0, expense: 0 },
    );
  }, [transactions]);

  const balance = summary.income - summary.expense;

  const dailyStats = useMemo(() => {
    const daysInMonth = new Date(selectedYear, selectedMonth + 1, 0).getDate();
    const result = Array.from({ length: daysInMonth }, (_, index) => ({
      day: index + 1,
      income: 0,
      expense: 0,
    }));

    transactions.forEach((item) => {
      const amount = toNumber(item.amount);
      const dayPart = parseInt(item.date.split("-")[2], 10);
      const dayIndex = dayPart - 1;

      if (result[dayIndex]) {
        if (item.type === "income") result[dayIndex].income += amount;
        if (item.type === "expense") result[dayIndex].expense += amount;
      }
    });

    return result;
  }, [selectedMonth, selectedYear, transactions]);

  const maxDaily = Math.max(
    ...dailyStats.map((item) => Math.max(item.income, item.expense)),
    100,
  );

  const categoryStats = useMemo(() => {
    const map = new Map<string, number>();

    transactions.forEach((item) => {
      const amount = toNumber(item.amount);
      map.set(item.category, (map.get(item.category) || 0) + amount);
    });

    return Array.from(map.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);
  }, [transactions]);

  const openEditModal = (item: Transaction) => {
    setSelectedTx(item);
    setEditAmount(String(item.amount));
    setEditCategory(item.category);
    setEditNote(item.note || "");
    setEditDate(item.date);
    setEditModalVisible(true);
  };

  const closeEditModal = () => {
    setEditModalVisible(false);
    setSelectedTx(null);
  };

  const handleUpdateTransaction = async () => {
    if (!selectedTx) return;
    if (!editAmount || !editCategory || !isValidDateString(editDate)) {
      return Alert.alert(
        "ข้อมูลไม่ครบ",
        "กรุณากรอกจำนวนเงิน หมวดหมู่ และวันที่ให้ถูกต้อง",
      );
    }

    const { error } = await supabase
      .from("transactions")
      .update({
        amount: parseFloat(editAmount),
        category: editCategory,
        note: editNote || null,
        date: editDate,
      })
      .eq("id", selectedTx.id);

    if (error) {
      return Alert.alert("เกิดข้อผิดพลาด", error.message);
    }

    closeEditModal();
    fetchTransactions();
  };

  const handleDeleteTransaction = async (item: Transaction) => {
    Alert.alert("ยืนยันการลบ", "คุณต้องการลบรายการนี้หรือไม่?", [
      { text: "ยกเลิก", style: "cancel" },
      {
        text: "ลบ",
        style: "destructive",
        onPress: async () => {
          const { error } = await supabase
            .from("transactions")
            .delete()
            .eq("id", item.id);

          if (error) {
            return Alert.alert("เกิดข้อผิดพลาด", error.message);
          }

          fetchTransactions();
        },
      },
    ]);
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.contentContainer}
    >
      <Text style={styles.heading}>สถิติรายรับ-รายจ่าย</Text>
      <Text style={styles.subheading}>
        {rangeStart && rangeEnd
          ? `${rangeStart} ถึง ${rangeEnd}`
          : `${MONTHS[selectedMonth]} ${selectedYear}`}
      </Text>

      <View style={styles.filtersRow}>
        {MONTHS.map((month, index) => (
          <TouchableOpacity
            key={`month-${index}`}
            style={[
              styles.filterChip,
              selectedMonth === index && !rangeStart && styles.filterChipActive,
            ]}
            onPress={() => {
              setSelectedMonth(index);
              setRangeStart("");
              setRangeEnd("");
            }}
          >
            <Text
              style={[
                styles.filterText,
                selectedMonth === index &&
                  !rangeStart &&
                  styles.filterTextActive,
              ]}
            >
              {month}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.filtersRowSmall}>
        {YEARS.map((year) => (
          <TouchableOpacity
            key={`year-${year}`}
            style={[
              styles.filterChipSmall,
              selectedYear === year &&
                !rangeStart &&
                styles.filterChipSmallActive,
            ]}
            onPress={() => {
              setSelectedYear(year);
              setRangeStart("");
              setRangeEnd("");
            }}
          >
            <Text
              style={[
                styles.filterTextSmall,
                selectedYear === year &&
                  !rangeStart &&
                  styles.filterTextSmallActive,
              ]}
            >
              {year}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.dateRangeCard}>
        <Text style={styles.sectionTitle}>กรองตามช่วงวันที่</Text>
        <View style={styles.dateRow}>
          <View style={styles.dateInputGroup}>
            <Text style={styles.dateLabel}>เริ่มต้น</Text>
            <TextInput
              style={styles.dateInput}
              placeholder="YYYY-MM-DD"
              placeholderTextColor="#6B7280"
              value={rangeStart}
              onChangeText={setRangeStart}
            />
          </View>
          <View style={styles.dateInputGroup}>
            <Text style={styles.dateLabel}>สิ้นสุด</Text>
            <TextInput
              style={styles.dateInput}
              placeholder="YYYY-MM-DD"
              placeholderTextColor="#6B7280"
              value={rangeEnd}
              onChangeText={setRangeEnd}
            />
          </View>
        </View>
        {rangeError ? (
          <Text style={styles.rangeError}>{rangeError}</Text>
        ) : null}
        <TouchableOpacity
          style={styles.clearButton}
          onPress={() => {
            setRangeStart("");
            setRangeEnd("");
            setRangeError("");
          }}
        >
          <Text style={styles.clearButtonText}>ล้างตัวกรองช่วงวันที่</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.summaryCard}>
        <View style={styles.summaryRow}>
          <View>
            <Text style={styles.summaryLabel}>รายรับทั้งหมด</Text>
            <Text style={[styles.summaryValue, styles.incomeValue]}>
              ฿
              {summary.income.toLocaleString(undefined, {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </Text>
          </View>
          <View>
            <Text style={styles.summaryLabel}>รายจ่ายทั้งหมด</Text>
            <Text style={[styles.summaryValue, styles.expenseValue]}>
              ฿
              {summary.expense.toLocaleString(undefined, {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </Text>
          </View>
        </View>
        <View style={styles.balanceBox}>
          <Text style={styles.balanceLabel}>ยอดคงเหลือ</Text>
          <Text
            style={[
              styles.balanceValue,
              balance >= 0 ? styles.incomeValue : styles.expenseValue,
            ]}
          >
            ฿
            {balance.toLocaleString(undefined, {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </Text>
        </View>
      </View>

      <View style={styles.chartCard}>
        <Text style={styles.chartTitle}>กราฟรายรับ-รายจ่ายตามวัน</Text>
        <View style={styles.chartLegend}>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: "#4ADE80" }]} />
            <Text style={styles.legendLabel}>รายรับ</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: "#F87171" }]} />
            <Text style={styles.legendLabel}>รายจ่าย</Text>
          </View>
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.chartScroll}
          contentContainerStyle={styles.chartScrollContent}
        >
          {dailyStats.map((item) => {
            const incomeHeight = (item.income / maxDaily) * 120;
            const expenseHeight = (item.expense / maxDaily) * 120;
            return (
              <View key={`bar-${item.day}`} style={styles.chartBarGroup}>
                <View style={styles.barStack}>
                  <View
                    style={[styles.expenseBar, { height: expenseHeight || 4 }]}
                  />
                  <View
                    style={[styles.incomeBar, { height: incomeHeight || 4 }]}
                  />
                </View>
                <Text style={styles.barLabel}>{item.day}</Text>
              </View>
            );
          })}
        </ScrollView>
      </View>

      <View style={styles.pieCard}>
        <Text style={styles.sectionTitle}>กราฟวงกลมหมวดหมู่</Text>
        {categoryStats.length === 0 ? (
          <Text style={styles.emptyText}>ยังไม่มีหมวดหมู่ให้แสดง</Text>
        ) : (
          <View style={styles.pieWrapper}>
            <Svg width={PIE_SIZE} height={PIE_SIZE} style={styles.pieChart}>
              {
                categoryStats.reduce(
                  (acc, [category, amount], index) => {
                    const total = categoryStats.reduce(
                      (sum, [, value]) => sum + toNumber(value),
                      0,
                    );
                    const previous = acc.total;
                    const slice = total > 0 ? toNumber(amount) / total : 0;
                    const path = createArcPath(previous, previous + slice);
                    acc.total += slice;
                    acc.paths.push(
                      <Path
                        key={`pie-slice-${index}`}
                        d={path}
                        fill={PIE_COLORS[index % PIE_COLORS.length]}
                      />,
                    );
                    return acc;
                  },
                  { total: 0, paths: [] as any[] },
                ).paths
              }
            </Svg>
            <View style={styles.pieLegend}>
              {categoryStats.map(([category, amount], index) => (
                <View key={`legend-${category}`} style={styles.legendRow}>
                  <View
                    style={[
                      styles.legendDot,
                      {
                        backgroundColor: PIE_COLORS[index % PIE_COLORS.length],
                      },
                    ]}
                  />
                  <Text style={styles.legendText} numberOfLines={1}>
                    {category}
                  </Text>
                  <Text style={styles.legendAmount}>
                    ฿
                    {toNumber(amount).toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}
      </View>

      <View style={styles.categoryCard}>
        <Text style={styles.sectionTitle}>หมวดหมู่ยอดนิยม</Text>
        {categoryStats.length === 0 ? (
          <Text style={styles.emptyText}>ยังไม่มีรายการในเดือนนี้</Text>
        ) : (
          categoryStats.map(([category, amount]) => (
            <View style={styles.categoryRow} key={`top-cat-${category}`}>
              <Text style={styles.categoryName}>{category}</Text>
              <Text style={styles.categoryAmount}>
                ฿
                {toNumber(amount).toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </Text>
            </View>
          ))
        )}
      </View>

      <View style={styles.historyCard}>
        <Text style={styles.sectionTitle}>รายการในเดือนนี้</Text>
        {loading ? (
          <ActivityIndicator
            color="#6366F1"
            size="large"
            style={{ marginTop: 24 }}
          />
        ) : transactions.length === 0 ? (
          <Text style={styles.emptyText}>ไม่มีรายการสำหรับเดือนนี้</Text>
        ) : (
          transactions.map((item) => (
            <View key={`tx-history-${item.id}`} style={styles.historyRow}>
              <View style={styles.historyLeft}>
                <Text style={styles.historyCategory}>{item.category}</Text>
                <Text style={styles.historyNote}>
                  {item.note || "-"} • {item.date}
                </Text>
              </View>
              <View style={styles.historyRight}>
                <Text
                  style={[
                    styles.historyAmount,
                    item.type === "income"
                      ? styles.incomeValue
                      : styles.expenseValue,
                  ]}
                >
                  {item.type === "income" ? "+" : "-"}฿
                  {toNumber(item.amount).toLocaleString(undefined, {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </Text>
                <View style={styles.actionButtonsRow}>
                  <TouchableOpacity
                    style={styles.editButton}
                    onPress={() => openEditModal(item)}
                  >
                    <Text style={styles.editButtonText}>แก้ไข</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.deleteButton}
                    onPress={() => handleDeleteTransaction(item)}
                  >
                    <Text style={styles.deleteButtonText}>ลบ</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          ))
        )}
      </View>

      <Modal
        visible={editModalVisible}
        animationType="slide"
        transparent
        onRequestClose={closeEditModal}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>แก้ไขรายการ</Text>
            <View style={styles.modalField}>
              <Text style={styles.modalLabel}>จำนวนเงิน</Text>
              <TextInput
                style={styles.modalInput}
                keyboardType="numeric"
                value={editAmount}
                onChangeText={setEditAmount}
              />
            </View>
            <View style={styles.modalField}>
              <Text style={styles.modalLabel}>หมวดหมู่</Text>
              <TextInput
                style={styles.modalInput}
                value={editCategory}
                onChangeText={setEditCategory}
              />
            </View>
            <View style={styles.modalField}>
              <Text style={styles.modalLabel}>วันที่</Text>
              <TextInput
                style={styles.modalInput}
                placeholder="YYYY-MM-DD"
                placeholderTextColor="#6B7280"
                value={editDate}
                onChangeText={setEditDate}
              />
            </View>
            <View style={styles.modalField}>
              <Text style={styles.modalLabel}>บันทึกเพิ่มเติม</Text>
              <TextInput
                style={[styles.modalInput, styles.modalTextarea]}
                value={editNote}
                onChangeText={setEditNote}
                multiline
              />
            </View>
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancel}
                onPress={closeEditModal}
              >
                <Text style={styles.modalCancelText}>ยกเลิก</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalSave}
                onPress={handleUpdateTransaction}
              >
                <Text style={styles.modalSaveText}>บันทึก</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F3F4F6",
  },
  contentContainer: {
    padding: 16,
  },
  heading: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#1F2937",
    marginBottom: 4,
  },
  subheading: {
    fontSize: 16,
    color: "#4B5563",
    marginBottom: 16,
  },
  filtersRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 8,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: "#E5E7EB",
  },
  filterChipActive: {
    backgroundColor: "#6366F1",
  },
  filterText: {
    fontSize: 14,
    color: "#374151",
  },
  filterTextActive: {
    color: "#FFFFFF",
    fontWeight: "600",
  },
  filtersRowSmall: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 16,
  },
  filterChipSmall: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: "#E5E7EB",
  },
  filterChipSmallActive: {
    backgroundColor: "#4B5563",
  },
  filterTextSmall: {
    fontSize: 12,
    color: "#374151",
  },
  filterTextSmallActive: {
    color: "#FFFFFF",
  },
  dateRangeCard: {
    backgroundColor: "#FFFFFF",
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#374151",
    marginBottom: 12,
  },
  dateRow: {
    flexDirection: "row",
    gap: 12,
  },
  dateInputGroup: {
    flex: 1,
  },
  dateLabel: {
    fontSize: 12,
    color: "#6B7280",
    marginBottom: 4,
  },
  dateInput: {
    backgroundColor: "#F9FAFB",
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 14,
    color: "#1F2937",
  },
  rangeError: {
    color: "#EF4444",
    fontSize: 12,
    marginTop: 8,
  },
  clearButton: {
    marginTop: 12,
    alignItems: "center",
  },
  clearButtonText: {
    fontSize: 14,
    color: "#6366F1",
    fontWeight: "500",
  },
  summaryCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  summaryLabel: {
    fontSize: 14,
    color: "#6B7280",
    marginBottom: 4,
  },
  summaryValue: {
    fontSize: 18,
    fontWeight: "bold",
  },
  incomeValue: {
    color: "#10B981",
  },
  expenseValue: {
    color: "#EF4444",
  },
  balanceBox: {
    borderTopWidth: 1,
    borderTopColor: "#F3F4F6",
    paddingTop: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  balanceLabel: {
    fontSize: 14,
    fontWeight: "500",
    color: "#374151",
  },
  balanceValue: {
    fontSize: 20,
    fontWeight: "bold",
  },
  chartCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  chartTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#374151",
    marginBottom: 8,
  },
  chartLegend: {
    flexDirection: "row",
    gap: 16,
    marginBottom: 16,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  legendLabel: {
    fontSize: 12,
    color: "#6B7280",
  },
  chartScroll: {
    marginTop: 8,
  },
  chartScrollContent: {
    paddingBottom: 8,
  },
  chartBarGroup: {
    alignItems: "center",
    marginRight: 12,
    width: 24,
  },
  barStack: {
    height: 120,
    width: 8,
    backgroundColor: "#F3F4F6",
    borderRadius: 4,
    justifyContent: "flex-end",
    overflow: "hidden",
    gap: 2,
  },
  incomeBar: {
    backgroundColor: "#4ADE80",
    width: "100%",
    borderRadius: 2,
  },
  expenseBar: {
    backgroundColor: "#F87171",
    width: "100%",
    borderRadius: 2,
  },
  barLabel: {
    fontSize: 10,
    color: "#9CA3AF",
    marginTop: 6,
  },
  pieCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  pieWrapper: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    marginTop: 8,
  },
  pieChart: {
    transform: [{ rotate: "-90deg" }],
  },
  pieLegend: {
    flex: 1,
    marginLeft: 16,
    gap: 8,
  },
  legendRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  legendText: {
    fontSize: 13,
    color: "#4B5563",
    marginLeft: 8,
    flex: 1,
  },
  legendAmount: {
    fontSize: 13,
    fontWeight: "500",
    color: "#1F2937",
  },
  categoryCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  categoryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  categoryName: {
    fontSize: 14,
    color: "#374151",
  },
  categoryAmount: {
    fontSize: 14,
    fontWeight: "600",
    color: "#1F2937",
  },
  historyCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 16,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  historyRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  historyLeft: {
    flex: 1,
    paddingRight: 8,
  },
  historyCategory: {
    fontSize: 15,
    fontWeight: "500",
    color: "#1F2937",
  },
  historyNote: {
    fontSize: 12,
    color: "#9CA3AF",
    marginTop: 2,
  },
  historyRight: {
    alignItems: "flex-end",
  },
  historyAmount: {
    fontSize: 15,
    fontWeight: "600",
    marginBottom: 6,
  },
  actionButtonsRow: {
    flexDirection: "row",
    gap: 12,
  },
  editButton: {
    paddingVertical: 2,
  },
  editButtonText: {
    fontSize: 12,
    color: "#6366F1",
  },
  deleteButton: {
    paddingVertical: 2,
  },
  deleteButtonText: {
    fontSize: 12,
    color: "#EF4444",
  },
  emptyText: {
    textAlign: "center",
    color: "#9CA3AF",
    marginVertical: 16,
    fontSize: 14,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    padding: 20,
  },
  modalContent: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 20,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#1F2937",
    marginBottom: 16,
  },
  modalField: {
    marginBottom: 12,
  },
  modalLabel: {
    fontSize: 14,
    color: "#4B5563",
    marginBottom: 4,
  },
  modalInput: {
    backgroundColor: "#F9FAFB",
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 15,
    color: "#1F2937",
  },
  modalTextarea: {
    height: 60,
    textAlignVertical: "top",
  },
  modalActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 12,
    marginTop: 16,
  },
  modalCancel: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  modalCancelText: {
    fontSize: 15,
    color: "#4B5563",
  },
  modalSave: {
    backgroundColor: "#6366F1",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  modalSaveText: {
    fontSize: 15,
    color: "#FFFFFF",
    fontWeight: "500",
  },
});
