import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";

export default function RootLayout() {
  return (
    <>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: "#121212" },
          headerTintColor: "#fff",
          headerTitleStyle: { fontWeight: "bold" },
          contentStyle: { backgroundColor: "#121212" },
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="welcome" options={{ headerShown: false }} />
        <Stack.Screen
          name="home"
          options={{ title: "Dashboard", headerBackVisible: false }}
        />
        <Stack.Screen name="statistics" options={{ title: "สถิติ" }} />
        <Stack.Screen
          name="income"
          options={{ title: "บันทึกรายรับ", presentation: "modal" }}
        />
        <Stack.Screen
          name="expenses"
          options={{ title: "บันทึกรายจ่าย", presentation: "modal" }}
        />
      </Stack>
    </>
  );
}
