import { useAuth } from "@clerk/expo";
import {
  IconApple,
  IconCameraFilled,
  IconFlame,
  IconPlus,
  IconToolsKitchen3,
} from "@tabler/icons-react-native";
import { Image } from "expo-image";
import { router, useFocusEffect } from "expo-router";
import { useColorScheme } from "nativewind";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StatusBar,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle } from "react-native-svg";

type Dashboard = {
  name: string | null;
  plan: {
    dailyCalories: number;
    proteinGrams: number;
    carbsGrams: number;
    fatGrams: number;
    goal: "lose" | "maintain" | "gain" | null;
  } | null;
  consumed: {
    calories: number;
    proteinGrams: number;
    carbsGrams: number;
    fatGrams: number;
  };
  recentItems: {
    id: string;
    name: string;
    servings: number;
    calories: number;
    proteinGrams: number;
    carbsGrams: number;
    fatGrams: number;
    imageUrl: string | null;
  }[];
};

const MACROS = [
  { key: "proteinGrams", label: "Protein", color: "#E27878" },
  { key: "carbsGrams", label: "Carbs", color: "#DDA36F" },
  { key: "fatGrams", label: "Fat", color: "#78A4E8" },
] as const;

function MacroRing({
  value,
  target,
  color,
  dark,
}: {
  value: number;
  target: number;
  color: string;
  dark: boolean;
}) {
  const radius = 25;
  const circumference = 2 * Math.PI * radius;
  const progress = target > 0 ? Math.min(value / target, 1) : 0;
  return (
    <Svg width={62} height={62} viewBox="0 0 62 62">
      <Circle
        cx="31"
        cy="31"
        r={radius}
        fill="none"
        stroke={dark ? "#343238" : "#ECEBF0"}
        strokeWidth="5"
      />
      <Circle
        cx="31"
        cy="31"
        r={radius}
        fill="none"
        stroke={color}
        strokeWidth="5"
        strokeLinecap="round"
        strokeDasharray={`${circumference * progress} ${circumference}`}
        rotation="-90"
        origin="31, 31"
      />
    </Svg>
  );
}

function currentWeek() {
  const today = new Date();
  const start = new Date(today);
  const weekday = (today.getDay() + 6) % 7;
  start.setDate(today.getDate() - weekday);
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + index);
    return {
      label: date.toLocaleDateString(undefined, { weekday: "short" }),
      day: date.getDate(),
      today: date.toDateString() === today.toDateString(),
      future: date > today,
    };
  });
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { getToken } = useAuth();
  const { colorScheme } = useColorScheme();
  const dark = colorScheme === "dark";
  const [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [failedMealImageIds, setFailedMealImageIds] = useState<string[]>([]);
  const week = currentWeek();

  const loadDashboard = useCallback(async () => {
    setError(null);
    try {
      const token = await getToken();
      if (!token) throw new Error("Sign in to load your dashboard.");
      const now = new Date();
      const date = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
      const response = await fetch(`/api/dashboard?date=${date}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const payload = (await response.json()) as Dashboard & { error?: string };
      if (!response.ok)
        throw new Error(payload.error || "Could not load your dashboard.");
      setDashboard(payload);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Could not load your dashboard.",
      );
    } finally {
      setLoading(false);
    }
  }, [getToken]);

  useFocusEffect(
    useCallback(() => {
      void loadDashboard();
    }, [loadDashboard]),
  );

  const calories = dashboard?.consumed.calories ?? 0;
  const calorieTarget = dashboard?.plan?.dailyCalories ?? 0;
  const calorieProgress =
    calorieTarget > 0 ? Math.min(calories / calorieTarget, 1) : 0;

  return (
    <View className="flex-1 bg-background">
      <StatusBar barStyle={dark ? "light-content" : "dark-content"} />
      <ScrollView
        contentContainerStyle={{
          paddingTop: insets.top + 8,
          paddingBottom: 145 + insets.bottom,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View className="px-[22px]">
          <View className="mb-6 flex-row items-center justify-between">
            <View className="flex-row items-center gap-2">
              <IconApple
                color={dark ? "#F7F6FA" : "#111013"}
                size={29}
                fill={dark ? "#F7F6FA" : "#111013"}
                strokeWidth={1.7}
              />
              <Text className="text-[25px] font-bold tracking-[-0.7px] text-foreground">
                Kcal AI
              </Text>
            </View>
            <Pressable
              className="flex-row items-center gap-1 rounded-full bg-card px-3 py-2"
              accessibilityLabel="Your nutrition plan"
            >
              <IconFlame color="#E9A34F" fill="#E9A34F" size={17} />
              <Text className="text-[13px] font-semibold text-foreground">
                {dashboard?.plan ? "Plan" : "Start"}
              </Text>
            </Pressable>
          </View>

          <View className="mb-[22px] flex-row justify-between">
            {week.map((day) => (
              <View
                key={`${day.label}-${day.day}`}
                className="items-center gap-[7px]"
              >
                <Text
                  className={`text-[11px] ${day.today ? "text-foreground" : "text-muted-foreground"}`}
                >
                  {day.label}
                </Text>
                <View
                  style={{
                    borderWidth: day.today ? 2 : 1,
                    opacity: day.future ? 0.48 : 1,
                  }}
                  className={`h-[37px] w-[37px] items-center justify-center rounded-full border ${day.today ? "border-[#61a988] bg-card" : "border-border bg-transparent"}`}
                >
                  <Text className="text-[13px] font-medium text-foreground">
                    {day.day}
                  </Text>
                </View>
              </View>
            ))}
          </View>

          {loading ? (
            <View className="h-[248px] items-center justify-center rounded-[24px] bg-card">
              <ActivityIndicator color={dark ? "#F7F6FA" : "#111013"} />
              <Text className="mt-3 text-sm text-muted-foreground">
                Loading your plan…
              </Text>
            </View>
          ) : error ? (
            <View className="items-center rounded-[24px] bg-card px-5 py-9">
              <Text className="text-base font-semibold text-foreground">
                Couldn’t load your dashboard
              </Text>
              <Text className="mt-2 text-center text-sm text-muted-foreground">
                {error}
              </Text>
              <Pressable
                onPress={() => {
                  setLoading(true);
                  void loadDashboard();
                }}
                className="mt-4 rounded-full bg-secondary px-5 py-3"
              >
                <Text className="font-semibold text-secondary-foreground">
                  Try again
                </Text>
              </Pressable>
            </View>
          ) : dashboard?.plan ? (
            <>
              <View className="min-h-[177px] flex-row items-center justify-between rounded-[23px] bg-card px-5 py-5">
                <View className="flex-1">
                  <Text className="text-[31px] font-bold tracking-[-1px] text-foreground">
                    {Math.round(calories)}
                    <Text className="text-[18px] font-medium text-muted-foreground">
                      {" "}
                      / {calorieTarget}
                    </Text>
                  </Text>
                  <Text className="mt-1 text-[12px] text-muted-foreground">
                    Calories eaten
                  </Text>
                  <View className="mt-5 self-start rounded-full bg-secondary px-3 py-[6px]">
                    <Text className="text-[11px] text-muted-foreground">
                      {dashboard.plan.goal
                        ? `Goal: ${dashboard.plan.goal}`
                        : "Daily target"}
                    </Text>
                  </View>
                </View>
                <View className="h-[98px] w-[98px] items-center justify-center">
                  <Svg
                    width={98}
                    height={98}
                    viewBox="0 0 98 98"
                    className="absolute"
                  >
                    <Circle
                      cx="49"
                      cy="49"
                      r="41"
                      fill="none"
                      stroke={dark ? "#222126" : "#F3F2F7"}
                      strokeWidth="8"
                    />
                    <Circle
                      cx="49"
                      cy="49"
                      r="41"
                      fill="none"
                      stroke="#E9A34F"
                      strokeWidth="8"
                      strokeLinecap="round"
                      strokeDasharray={`${2 * Math.PI * 41 * calorieProgress} ${2 * Math.PI * 41}`}
                      rotation="-90"
                      origin="49, 49"
                    />
                  </Svg>
                  <IconFlame
                    color={dark ? "#F7F6FA" : "#111013"}
                    fill={dark ? "#F7F6FA" : "#111013"}
                    size={24}
                  />
                </View>
              </View>

              <View className="mt-[10px] flex-row gap-[9px]">
                {MACROS.map((macro) => {
                  const value = dashboard.consumed[macro.key];
                  const target = dashboard.plan![macro.key];
                  return (
                    <View
                      key={macro.key}
                      className="min-h-[135px] flex-1 rounded-[19px] bg-card px-3 py-[13px]"
                    >
                      <Text
                        numberOfLines={1}
                        className="text-[14px] font-semibold text-foreground"
                      >
                        {Math.round(value)}
                        <Text className="text-[11px] text-muted-foreground">
                          {" "}
                          / {target}g
                        </Text>
                      </Text>
                      <Text className="mt-1 text-[11px] text-muted-foreground">
                        {macro.label} eaten
                      </Text>
                      <View className="mt-[9px] self-center">
                        <MacroRing
                          value={value}
                          target={target}
                          color={macro.color}
                          dark={dark}
                        />
                      </View>
                    </View>
                  );
                })}
              </View>
            </>
          ) : (
            <View className="items-center rounded-[24px] bg-card px-6 py-8">
              <View className="mb-3 h-12 w-12 items-center justify-center rounded-full bg-secondary">
                <IconApple color={dark ? "#F7F6FA" : "#111013"} size={25} />
              </View>
              <Text className="text-center text-lg font-bold text-foreground">
                Your nutrition plan is ready to begin
              </Text>
              <Text className="mt-2 text-center text-sm leading-5 text-muted-foreground">
                Complete your profile to get daily calorie and macro targets
                here.
              </Text>
            </View>
          )}

          <View className="mb-3 mt-8 flex-row items-center justify-between">
            <Text className="text-[18px] font-bold text-foreground">
              Today&apos;s meals
            </Text>
            <Pressable
              onPress={() => router.push("/foods")}
              accessibilityRole="button"
              accessibilityLabel="Log food"
              className="h-9 w-9 items-center justify-center rounded-full bg-card"
            >
              <IconPlus color={dark ? "#F7F6FA" : "#111013"} size={20} />
            </Pressable>
          </View>

          {dashboard?.recentItems.length ? (
            dashboard.recentItems.map((item) => (
              <Pressable
                key={item.id}
                accessibilityRole="button"
                accessibilityLabel={`View nutrition for ${item.name}`}
                onPress={() =>
                  router.push({
                    pathname: "/meal/[id]",
                    params: {
                      id: item.id,
                      name: item.name,
                      servings: String(item.servings),
                      calories: String(item.calories),
                      proteinGrams: String(item.proteinGrams),
                      carbsGrams: String(item.carbsGrams),
                      fatGrams: String(item.fatGrams),
                      imageUrl: item.imageUrl ?? "",
                    },
                  })
                }
                className="mb-3 min-h-[76px] flex-row items-center rounded-[18px] bg-card px-4"
              >
                {item.imageUrl && !failedMealImageIds.includes(item.id) ? (
                  <View className="mr-3 h-[54px] w-[54px] overflow-hidden rounded-[13px] bg-secondary">
                    <Image
                      accessibilityLabel={`${item.name} photo`}
                      source={{ uri: item.imageUrl }}
                      contentFit="cover"
                      transition={150}
                      onError={() =>
                        setFailedMealImageIds((ids) =>
                          ids.includes(item.id) ? ids : [...ids, item.id],
                        )
                      }
                      style={{ height: 54, width: 54 }}
                    />
                  </View>
                ) : (
                  <View className="mr-3 h-[52px] w-[52px] items-center justify-center rounded-[13px] bg-secondary">
                    <IconApple color={dark ? "#F7F6FA" : "#111013"} size={23} />
                  </View>
                )}
                <View className="flex-1">
                  <Text className="text-[13px] font-semibold text-foreground">
                    {item.name}
                  </Text>
                  <Text className="mt-1 text-[12px] text-muted-foreground">
                    {Math.round(item.calories)} cal
                  </Text>
                </View>
              </Pressable>
            ))
          ) : (
            <View>
              <View className="items-center rounded-[20px] bg-secondary px-[18px] py-[22px]">
                <View className="w-full flex-row items-center rounded-[16px] bg-card p-[12px]">
                  <View className="h-[46px] w-[46px] items-center justify-center rounded-[12px] bg-muted">
                    <IconToolsKitchen3
                      color={dark ? "#9F9DA6" : "#6F6D75"}
                      size={22}
                    />
                  </View>
                  <View className="ml-[12px] flex-1 gap-[7px]">
                    <View className="h-[9px] w-full rounded-full bg-border" />
                    <View className="h-[9px] w-[60%] rounded-full bg-border" />
                  </View>
                </View>
                <Text className="mt-[16px] text-center text-[15px] leading-[20px] text-muted-foreground">
                  Add your first meal of the day.
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Scan food"
                onPress={() => router.push("/scan")}
                className="mt-3 min-h-[48px] flex-row items-center justify-center gap-2 self-center rounded-full bg-primary px-6"
              >
                <IconCameraFilled
                  color={dark ? "#111013" : "#FFFFFF"}
                  size={18}
                />
                <Text className="text-[14px] font-semibold text-primary-foreground">
                  Scan a meal
                </Text>
              </Pressable>
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}
