import {
  IconCheck,
  IconDroplet,
  IconFlame,
  IconMeat,
  IconPencil,
  IconRun,
  IconTarget,
  IconUser,
  IconWheat,
} from "@tabler/icons-react-native";
import { router, useLocalSearchParams, type Href } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, Pressable, Text, TextInput, View } from "react-native";
import { OnboardingFrame } from "../../components/onboarding/OnboardingFrame";

const KG_TO_LB = 2.2046226218;
const activityOptions = [
  { id: "sedentary", label: "Mostly sitting" },
  { id: "moderate", label: "Moderately active" },
  { id: "very_active", label: "Very active" },
] as const;

const macroCards = [
  { id: "protein", label: "Protein", Icon: IconMeat },
  { id: "carbs", label: "Carbs", Icon: IconWheat },
  { id: "fats", label: "Fats", Icon: IconDroplet },
] as const;

type MacroKey = (typeof macroCards)[number]["id"];
type Macros = Record<MacroKey, string>;
type PlanSnapshot = {
  session: {
    goal: "lose" | "maintain" | "gain";
    weightKg: number;
    activityLevel: (typeof activityOptions)[number]["id"];
  };
  plan: {
    dailyCalories: number;
    proteinGrams: number;
    carbsGrams: number;
    fatGrams: number;
    healthScore: number | null;
    targetWeightKg: number | null;
    summary: string | null;
  } | null;
};

function EditButton({
  editing,
  label,
  onPress,
}: {
  editing: boolean;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={editing ? `Done editing ${label}` : `Edit ${label}`}
      onPress={onPress}
      hitSlop={8}
      className="h-9 w-9 items-center justify-center rounded-full active:opacity-70"
    >
      {editing ? (
        <IconCheck className="text-muted-foreground" size={22} strokeWidth={2.5} />
      ) : (
        <IconPencil className="text-muted-foreground" size={20} strokeWidth={2.2} />
      )}
    </Pressable>
  );
}

function NumericInput({
  accessibilityLabel,
  value,
  onChangeText,
}: {
  accessibilityLabel: string;
  value: string;
  onChangeText: (value: string) => void;
}) {
  return (
    <TextInput
      accessibilityLabel={accessibilityLabel}
      keyboardType="number-pad"
      value={value}
      onChangeText={(nextValue) => onChangeText(nextValue.replace(/[^0-9]/g, ""))}
      selectTextOnFocus
      className="min-w-[64px] rounded-lg border border-border bg-background px-2 py-1 text-center text-[22px] font-bold text-foreground"
    />
  );
}

export default function YourPlanScreen() {
  const { sessionId: rawSessionId } = useLocalSearchParams<{ sessionId?: string | string[] }>();
  const sessionId = Array.isArray(rawSessionId) ? rawSessionId[0] : rawSessionId;
  const [snapshot, setSnapshot] = useState<PlanSnapshot | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [calories, setCalories] = useState("");
  const [macros, setMacros] = useState<Macros>({ protein: "", carbs: "", fats: "" });
  const [editingCalories, setEditingCalories] = useState(false);
  const [editingMacro, setEditingMacro] = useState<MacroKey | null>(null);
  const [editingInfo, setEditingInfo] = useState(false);
  const [weight, setWeight] = useState("");
  const [activity, setActivity] = useState<(typeof activityOptions)[number]["id"]>("sedentary");
  const [targetWeight, setTargetWeight] = useState("");

  useEffect(() => {
    if (!sessionId) return;
    let cancelled = false;
    void fetch(`/api/onboarding/sessions/${sessionId}`)
      .then(async (response) => {
        const result = (await response.json()) as PlanSnapshot & { error?: string };
        if (!response.ok || !result.plan) throw new Error(result.error ?? "Your plan is not ready yet.");
        if (cancelled) return;
        setSnapshot(result);
        setCalories(String(result.plan.dailyCalories));
        setMacros({
          protein: String(result.plan.proteinGrams),
          carbs: String(result.plan.carbsGrams),
          fats: String(result.plan.fatGrams),
        });
        setWeight(String(Math.round(result.session.weightKg * KG_TO_LB)));
        setActivity(result.session.activityLevel);
        setTargetWeight(String(Math.round((result.plan.targetWeightKg ?? result.session.weightKg) * KG_TO_LB)));
      })
      .catch((cause: unknown) => {
        if (!cancelled) setLoadError(cause instanceof Error ? cause.message : "Could not load your plan.");
      });
    return () => {
      cancelled = true;
    };
  }, [sessionId]);

  const cycleActivity = () => {
    const index = activityOptions.findIndex((option) => option.id === activity);
    setActivity(activityOptions[(index + 1) % activityOptions.length].id);
  };

  const saveAndContinue = async () => {
    if (!sessionId || !snapshot?.plan || isSaving) return;
    setIsSaving(true);
    try {
      const response = await fetch(`/api/onboarding/sessions/${sessionId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dailyCalories: Number(calories),
          proteinGrams: Number(macros.protein),
          carbsGrams: Number(macros.carbs),
          fatGrams: Number(macros.fats),
          weightKg: Number(weight) / KG_TO_LB,
          targetWeightKg: Number(targetWeight) / KG_TO_LB,
          activityLevel: activity,
        }),
      });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Could not save your plan.");
      router.push({
        pathname: "/(auth)",
        params: { sessionId },
      } as Href);
    } catch (cause) {
      Alert.alert("Could not save your plan", cause instanceof Error ? cause.message : "Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  const goalTitle = snapshot?.session.goal === "lose"
    ? "Your weight loss plan"
    : snapshot?.session.goal === "gain"
      ? "Your weight gain plan"
      : "Maintain your current weight";
  const activityLabel = activityOptions.find((option) => option.id === activity)?.label ?? "Activity";
  const displayLoadError = loadError ?? (!sessionId ? "Your generated plan could not be found. Please go back and try again." : null);

  if (!snapshot?.plan) {
    return (
      <OnboardingFrame onContinue={() => {}} progress={1} continueDisabled>
        <View className="flex-1 items-center justify-center gap-4">
          {displayLoadError ? (
            <Text accessibilityRole="alert" className="text-center text-[17px] text-muted-foreground">{displayLoadError}</Text>
          ) : (
            <ActivityIndicator accessibilityLabel="Loading your plan" />
          )}
        </View>
      </OnboardingFrame>
    );
  }

  return (
    <OnboardingFrame onContinue={saveAndContinue} progress={1} continueDisabled={isSaving}>
      <View className="items-center pt-2">
        <View className="h-16 w-16 items-center justify-center rounded-full bg-foreground">
          <IconCheck className="text-background" size={38} strokeWidth={2.8} />
        </View>
        <Text className="mt-7 text-center text-[34px] font-bold leading-[40px] tracking-[-1px] text-foreground">
          {goalTitle}
        </Text>
        <Text className="mt-3 text-center text-[18px] leading-6 text-muted-foreground">
          {snapshot.plan.summary ?? "A daily plan created around your answers."}
        </Text>
      </View>

      <View className="mt-7 rounded-[26px] bg-secondary p-4">
        <Text className="text-[21px] font-bold text-foreground">Your daily recommendation</Text>
        <Text className="mt-1 text-[16px] text-muted-foreground">You can edit this anytime</Text>

        <View className="mt-4 min-h-[112px] flex-row items-center rounded-[22px] border border-border bg-card px-4 py-3">
          <View className="mr-4 h-14 w-14 items-center justify-center rounded-full bg-secondary">
            <IconFlame className="text-foreground" size={28} strokeWidth={2.2} />
          </View>
          <View className="flex-1">
            {editingCalories ? (
              <NumericInput accessibilityLabel="Daily calorie target" value={calories} onChangeText={setCalories} />
            ) : (
              <Text className="text-[38px] font-bold leading-[42px] text-foreground">{calories}</Text>
            )}
            <Text className="mt-1 text-[15px] text-muted-foreground">Calories per day</Text>
          </View>
          <EditButton editing={editingCalories} label="daily calorie target" onPress={() => setEditingCalories((current) => !current)} />
        </View>

        <View className="mt-3 flex-row gap-2">
          {macroCards.map(({ id, label, Icon }) => {
            const isEditing = editingMacro === id;
            return (
              <View key={id} className="min-h-[124px] flex-1 rounded-[20px] border border-border bg-card p-3">
                <View className="flex-row items-center justify-between">
                  <View className="h-9 w-9 items-center justify-center rounded-full bg-secondary">
                    <Icon className="text-foreground" size={19} strokeWidth={2} />
                  </View>
                  <EditButton editing={isEditing} label={`${label} target`} onPress={() => setEditingMacro(isEditing ? null : id)} />
                </View>
                {isEditing ? (
                  <NumericInput
                    accessibilityLabel={`${label} grams per day`}
                    value={macros[id]}
                    onChangeText={(value) => setMacros((current) => ({ ...current, [id]: value }))}
                  />
                ) : (
                  <Text className="mt-2 text-[22px] font-bold text-foreground">{macros[id]}g</Text>
                )}
                <Text className="mt-1 text-[14px] text-muted-foreground">{label}</Text>
              </View>
            );
          })}
        </View>
      </View>

      {snapshot.plan.healthScore !== null && (
        <View className="mt-5 rounded-[26px] bg-secondary p-4">
          <View className="flex-row items-center justify-between">
            <Text className="text-[20px] font-bold text-foreground">Plan health score</Text>
            <Text className="text-[22px] font-bold text-foreground">{snapshot.plan.healthScore}/100</Text>
          </View>
          <View className="mt-3 h-2 overflow-hidden rounded-full bg-card">
            <View className="h-full rounded-full bg-foreground" style={{ width: `${snapshot.plan.healthScore}%` }} />
          </View>
        </View>
      )}

      <View className="mt-5 rounded-[26px] bg-secondary p-4">
        <View className="flex-row items-center justify-between">
          <View>
            <Text className="text-[21px] font-bold text-foreground">Your info</Text>
            <Text className="mt-1 text-[16px] text-muted-foreground">This plan is customized for you.</Text>
          </View>
          <EditButton editing={editingInfo} label="your plan inputs" onPress={() => setEditingInfo((current) => !current)} />
        </View>

        <View className="mt-4 gap-4 rounded-[22px] border border-border bg-card p-4">
          <View className="flex-row items-center">
            <IconUser className="mr-3 text-foreground" size={23} strokeWidth={2} />
            <Text className="mr-2 text-[15px] text-card-foreground">Your weight</Text>
            {editingInfo ? (
              <NumericInput accessibilityLabel="Your weight in pounds" value={weight} onChangeText={setWeight} />
            ) : (
              <Text className="flex-1 text-[15px] font-semibold text-card-foreground">{weight} lbs</Text>
            )}
          </View>

          <View className="flex-row items-center">
            <IconRun className="mr-3 text-foreground" size={23} strokeWidth={2} />
            <Text className="mr-2 text-[15px] text-card-foreground">Activity</Text>
            {editingInfo ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Activity level ${activityLabel}. Tap to change.`}
                onPress={cycleActivity}
                className="rounded-lg border border-border bg-background px-2 py-1"
              >
                <Text className="text-[14px] font-semibold text-foreground">{activityLabel} · Change</Text>
              </Pressable>
            ) : (
              <Text className="flex-1 text-[15px] font-semibold text-card-foreground">{activityLabel}</Text>
            )}
          </View>

          <View className="flex-row items-center">
            <IconTarget className="mr-3 text-foreground" size={23} strokeWidth={2} />
            <Text className="mr-2 text-[15px] text-card-foreground">Target</Text>
            {editingInfo ? (
              <NumericInput accessibilityLabel="Target weight in pounds" value={targetWeight} onChangeText={setTargetWeight} />
            ) : (
              <Text className="flex-1 text-[15px] font-semibold text-card-foreground">
                {snapshot.session.goal === "maintain" ? "Maintain" : snapshot.session.goal === "lose" ? "Lose to" : "Gain to"} {targetWeight} lbs
              </Text>
            )}
          </View>
        </View>
      </View>
    </OnboardingFrame>
  );
}
