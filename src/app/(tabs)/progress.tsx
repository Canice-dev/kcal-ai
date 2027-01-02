import { useAuth } from "@clerk/expo";
import {
  IconArrowRight,
  IconFlag,
  IconPencil,
} from "@tabler/icons-react-native";
import { Image } from "expo-image";
import { useColorScheme } from "nativewind";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type Dashboard = {
  plan: {
    dailyCalories: number;
    proteinGrams: number;
    carbsGrams: number;
    fatGrams: number;
  } | null;
  consumed: {
    calories: number;
    proteinGrams: number;
    carbsGrams: number;
    fatGrams: number;
  };
  recentItems: { id: string }[];
  dayStreak: number;
  weekDays: { label: string; logged: boolean }[];
};

const STREAK_IMAGES = [
  require("../../../assets/streaks/day-streak-0 (1).png"),
  require("../../../assets/streaks/day-streak-1 (1).png"),
  require("../../../assets/streaks/day-streak-2 (1).png"),
  require("../../../assets/streaks/day-streak-3 (1).png"),
  require("../../../assets/streaks/day-streak-4 (1).png"),
  require("../../../assets/streaks/day-streak-5 (1).png"),
  require("../../../assets/streaks/day-streak-6 (1).png"),
  require("../../../assets/streaks/day-streak-7 (1).png"),
];
const BADGES_IMAGE = require("../../../assets/badge/badges.png");

export default function ProgressScreen() {
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const { getToken } = useAuth();
  const { colorScheme } = useColorScheme();
  const dark = colorScheme === "dark";
  const [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadCount, setReloadCount] = useState(0);
  const [weightRange, setWeightRange] = useState("90D");

  useEffect(() => {
    let active = true;

    const loadDashboard = async () => {
      try {
        const token = await getToken();
        if (!token) throw new Error("Sign in to view your progress.");
        const response = await fetch("/api/dashboard", {
          headers: { Authorization: `Bearer ${token}` },
        });
        const payload = (await response.json()) as Dashboard & {
          error?: string;
        };
        if (!response.ok)
          throw new Error(payload.error || "Could not load progress.");
        if (active) setDashboard(payload);
      } catch (requestError) {
        if (active) {
          setError(
            requestError instanceof Error
              ? requestError.message
              : "Could not load progress.",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadDashboard();
    return () => {
      active = false;
    };
  }, [getToken, reloadCount]);

  const streakImageIndex = Math.min(Math.max(dashboard?.dayStreak ?? 0, 0), 7);
  const streakCardWidth = (windowWidth - 54) / 2;

  return (
    <View className="flex-1 bg-background">
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: insets.top + 16,
          paddingBottom: insets.bottom + 104,
        }}
        contentContainerClassName="px-[21px]"
      >
        <View className="mb-6">
          <Text className="text-[30px] font-bold tracking-[-0.8px] text-foreground">
            Progress
          </Text>
        </View>

        {loading ? (
          <View className="min-h-[220px] items-center justify-center rounded-[24px] bg-card">
            <ActivityIndicator color={dark ? "#F7F6FA" : "#111013"} />
            <Text className="mt-3 text-sm text-muted-foreground">
              Loading your progress…
            </Text>
          </View>
        ) : error ? (
          <View className="items-center rounded-[24px] bg-card px-5 py-8">
            <Text className="text-base font-semibold text-foreground">
              Couldn’t load your progress
            </Text>
            <Text className="mt-2 text-center text-sm text-muted-foreground">
              {error}
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setError(null);
                setLoading(true);
                setReloadCount((count) => count + 1);
              }}
              className="mt-4 rounded-full bg-primary px-5 py-3"
            >
              <Text className="font-semibold text-primary-foreground">
                Try again
              </Text>
            </Pressable>
          </View>
        ) : (
          <>
            <View className="mb-4 flex-row gap-3">
              <View
                className="h-[220px] items-center rounded-[22px] bg-card px-2 pb-3 pt-2"
                style={{ width: streakCardWidth }}
              >
                <Image
                  accessibilityLabel={`${dashboard?.dayStreak ?? 0} day meal logging streak`}
                  source={STREAK_IMAGES[streakImageIndex]}
                  contentFit="contain"
                  style={{ width: "100%", aspectRatio: 1 }}
                />
                <View className="mt-1 w-full flex-row justify-between px-1">
                  {(dashboard?.weekDays ?? []).map((day, index) => (
                    <Text
                      key={`streak-label-${index}`}
                      className="text-[10px] font-medium text-muted-foreground"
                    >
                      {day.label}
                    </Text>
                  ))}
                </View>
                <View className="mt-1 w-full flex-row justify-between px-1">
                  {(dashboard?.weekDays ?? []).map((day, index) => (
                    <View
                      key={`streak-dot-${index}`}
                      accessibilityLabel={
                        day.logged ? "Meal logged" : "No meal logged"
                      }
                      className={`h-3.5 w-3.5 rounded-full ${day.logged ? "bg-streak" : "bg-muted"}`}
                    />
                  ))}
                </View>
              </View>
              <View
                className="h-[220px] items-center justify-center rounded-[22px] bg-card px-2 py-3"
                style={{ width: streakCardWidth }}
              >
                <Image
                  accessibilityLabel="0 badges earned"
                  source={BADGES_IMAGE}
                  contentFit="contain"
                  style={{ width: "100%", aspectRatio: 1 }}
                />
              </View>
            </View>

            <View className="mt-4 rounded-[26px] bg-card px-4 pb-5 pt-5 shadow-sm">
              <View className="flex-row items-center justify-between gap-2 px-1">
                <Text className="text-[19px] font-bold tracking-[-0.4px] text-foreground">
                  Weight Progress
                </Text>
                <View className="h-10 flex-row items-center gap-2 rounded-full border border-border px-3">
                  <IconFlag color={dark ? "#F7F6FA" : "#29252D"} size={17} />
                  <Text className="text-sm font-semibold text-foreground">
                    0%
                  </Text>
                  <Text className="text-sm text-muted-foreground">of goal</Text>
                  <IconPencil color={dark ? "#9A969E" : "#B6B3B9"} size={16} />
                </View>
              </View>

              <View className="mt-5 gap-1">
                {[
                  { value: "51.4", current: false },
                  { value: "51.2", current: false },
                  { value: "50.9", current: true },
                  { value: "50.7", current: false },
                  { value: "50.4", current: false },
                ].map((tick) => (
                  <View
                    key={tick.value}
                    className="h-[58px] flex-row items-center"
                  >
                    <Text className="w-[52px] text-[19px] font-medium text-muted-foreground">
                      {tick.value}
                    </Text>
                    <View className="ml-2 h-8 flex-1 flex-row items-center justify-between overflow-hidden">
                      {tick.current ? (
                        <View className="h-[3px] w-full rounded-full bg-foreground" />
                      ) : (
                        Array.from({ length: 18 }, (_, index) => (
                          <View
                            key={index}
                            className="h-px w-[7px] bg-muted-foreground/50"
                          />
                        ))
                      )}
                    </View>
                  </View>
                ))}
              </View>

              <View className="mt-5 h-12 flex-row items-center rounded-[17px] bg-secondary/70 p-1">
                {["90D", "6M", "1Y", "ALL"].map((range) => {
                  const selected = weightRange === range;
                  return (
                    <Pressable
                      key={range}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      onPress={() => setWeightRange(range)}
                      className={`h-10 flex-1 items-center justify-center rounded-[14px] ${selected ? "bg-card shadow-sm" : ""}`}
                    >
                      <Text
                        className={`text-sm ${selected ? "font-semibold text-foreground" : "text-foreground"}`}
                      >
                        {range}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <View className="mt-5 rounded-[17px] bg-green-50 px-4 py-3 dark:bg-green-950/40">
                <Text className="text-sm font-semibold leading-5 text-green-700 dark:text-green-400">
                  Getting started is the hardest part. You&apos;re ready to
                  build a steady trend.
                </Text>
              </View>
            </View>

            <View className="mt-4 rounded-[26px] bg-card px-4 py-4 shadow-sm">
              <View className="flex-row items-start justify-between gap-3">
                <View>
                  <Text className="text-base text-muted-foreground">
                    Current Weight
                  </Text>
                  <Text className="mt-0.5 text-[29px] font-bold tracking-[-0.7px] text-foreground">
                    50.9 kg
                  </Text>
                </View>
                <View className="mt-1 h-11 flex-row items-center justify-center gap-2 rounded-full bg-foreground px-4">
                  <Text className="text-base font-semibold text-background">
                    Log Weight
                  </Text>
                  <IconArrowRight
                    color={dark ? "#111013" : "#F7F6FA"}
                    size={17}
                  />
                </View>
              </View>

              <View className="mt-4 h-2 rounded-full bg-secondary" />

              <View className="mt-2 flex-row justify-between">
                <View>
                  <Text className="text-[14px] text-muted-foreground">
                    Start
                  </Text>
                  <Text className="text-[15px] font-medium text-foreground">
                    50.9 kg
                  </Text>
                </View>
                <View className="items-end">
                  <Text className="text-[14px] text-muted-foreground">
                    Goal
                  </Text>
                  <Text className="text-[15px] font-medium text-foreground">
                    65.4 kg
                  </Text>
                </View>
              </View>
            </View>

            <View className="mt-4 rounded-[24px] bg-secondary px-5 py-5">
              <Text className="text-base font-semibold text-foreground">
                Keep your momentum
              </Text>
              <Text className="mt-2 text-sm leading-[21px] text-muted-foreground">
                A few consistent food logs can make your patterns easier to
                understand. Start with your next meal.
              </Text>
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}
