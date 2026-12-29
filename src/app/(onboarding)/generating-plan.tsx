import { IconCheck } from "@tabler/icons-react-native";
import { router, useLocalSearchParams, type Href } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type GenerationSnapshot = {
  session: {
    generationProgress: number;
    generationStatus: "not_started" | "processing" | "completed" | "failed";
    generationStage: string | null;
    generationChecklist: {
      calories: boolean;
      carbs: boolean;
      protein: boolean;
      fats: boolean;
      healthScore: boolean;
    } | null;
  };
};

const checklistItems = [
  ["calories", "Calories"],
  ["carbs", "Carbs"],
  ["protein", "Protein"],
  ["fats", "Fats"],
  ["healthScore", "Health score"],
] as const;

export default function GeneratingPlanScreen() {
  const { sessionId: rawSessionId } = useLocalSearchParams<{
    sessionId?: string | string[];
  }>();
  const sessionId = Array.isArray(rawSessionId)
    ? rawSessionId[0]
    : rawSessionId;
  const { width } = useWindowDimensions();
  const [snapshot, setSnapshot] = useState<GenerationSnapshot | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const progress = snapshot?.session.generationProgress ?? 0;
  const generationFailed = snapshot?.session.generationStatus === "failed";

  useEffect(() => {
    if (!sessionId) return;
    let cancelled = false;
    let timeout: ReturnType<typeof setTimeout>;

    const poll = async () => {
      try {
        const response = await fetch(`/api/onboarding/sessions/${sessionId}`);
        const next = (await response.json()) as GenerationSnapshot & {
          error?: string;
        };
        if (!response.ok)
          throw new Error(next.error ?? "Could not load generation progress.");
        if (cancelled) return;
        setSnapshot(next);
        if (
          next.session.generationStatus === "processing" ||
          next.session.generationStatus === "not_started"
        ) {
          timeout = setTimeout(poll, 650);
        }
      } catch (cause) {
        if (cancelled) return;
        setError(
          cause instanceof Error
            ? cause.message
            : "Could not load generation progress.",
        );
      }
    };

    const start = async () => {
      try {
        void poll();
        const response = await fetch(
          `/api/onboarding/sessions/${sessionId}/generate`,
          { method: "POST" },
        );
        const result = (await response.json()) as { error?: string };
        if (!response.ok && response.status !== 202) {
          throw new Error(result.error ?? "Could not generate your plan.");
        }
      } catch (cause) {
        if (cancelled) return;
        setError(
          cause instanceof Error
            ? cause.message
            : "Could not generate your plan.",
        );
      }
    };

    void start();
    return () => {
      cancelled = true;
      clearTimeout(timeout);
    };
  }, [attempt, sessionId]);

  useEffect(() => {
    if (!sessionId || snapshot?.session.generationStatus !== "completed")
      return;
    const timeout = setTimeout(() => {
      router.replace({
        pathname: "/(onboarding)/step-7",
        params: { sessionId },
      } as Href);
    }, 700);
    return () => clearTimeout(timeout);
  }, [sessionId, snapshot?.session.generationStatus]);

  const displayError =
    error ??
    (!sessionId
      ? "Your onboarding session is missing. Please go back and try again."
      : null);
  const currentStage = generationFailed
    ? "Generation failed"
    : (snapshot?.session.generationStage ?? "Preparing your plan...");

  return (
    <SafeAreaView className="flex-1 bg-background" edges={["top", "bottom"]}>
      <StatusBar style="dark" />
      <View className="flex-1 justify-center px-6 pb-6 pt-8">
        <Text className="text-center text-[72px] font-bold leading-[82px] tracking-[-3px] text-foreground">
          {progress}%
        </Text>
        <Text
          className="mt-8 text-center text-[36px] font-semibold leading-[44px] tracking-[-1px] text-foreground"
          style={{ fontSize: width < 380 ? 32 : 36 }}
        >
          We&apos;re setting everything up for you
        </Text>

        <View
          className="mt-8 h-4 overflow-hidden rounded-full bg-secondary"
          accessibilityRole="progressbar"
          accessibilityLabel={`Plan generation ${progress} percent`}
          accessibilityValue={{ min: 0, max: 100, now: progress }}
        >
          <View
            className="h-full rounded-full"
            style={{
              width: `${Math.max(0, Math.min(100, progress))}%`,
              backgroundColor: "#dd6d7b",
            }}
          />
        </View>
        <Text className="mt-5 min-h-7 text-center text-[20px] text-muted-foreground">
          {currentStage}
        </Text>

        <View className="mt-12 rounded-[28px] bg-secondary px-5 py-6">
          <Text className="mb-5 text-[22px] font-bold text-foreground">
            Daily recommendation for
          </Text>
          <View className="gap-3">
            {checklistItems.map(([key, label]) => {
              const complete =
                snapshot?.session.generationChecklist?.[key] ?? false;
              return (
                <View key={key} className="min-h-11 flex-row items-center">
                  <Text className="flex-1 text-[20px] text-card-foreground">
                    • {label}
                  </Text>
                  <View
                    className={`h-9 w-9 items-center justify-center rounded-full ${complete ? "bg-foreground" : "border-2 border-border"}`}
                  >
                    {complete && (
                      <IconCheck color="#ffffff" size={22} strokeWidth={2.5} />
                    )}
                  </View>
                </View>
              );
            })}
          </View>
        </View>

        {displayError && (
          <View className="mt-6 items-center">
            <Text
              accessibilityRole="alert"
              className="text-center text-[15px] text-muted-foreground"
            >
              {displayError}
            </Text>
            {sessionId && (
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  setError(null);
                  setSnapshot(null);
                  setAttempt((value) => value + 1);
                }}
                className="mt-3 min-h-11 justify-center px-4"
              >
                <Text className="font-semibold text-foreground">Try again</Text>
              </Pressable>
            )}
          </View>
        )}
        {!error && progress === 0 && (
          <ActivityIndicator
            className="mt-4"
            accessibilityLabel="Preparing your plan"
          />
        )}
      </View>
    </SafeAreaView>
  );
}
