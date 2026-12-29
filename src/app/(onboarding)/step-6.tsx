import {
  IconBarbell,
  IconBarbellOff,
  IconBolt,
  IconFeather,
  IconRun,
  IconScale,
} from "@tabler/icons-react-native";
import { router, type Href } from "expo-router";
import { useState } from "react";
import { Alert, Pressable, Text, View } from "react-native";
import {
  OnboardingFrame,
  OnboardingTitle,
} from "../../components/onboarding/OnboardingFrame";
import { useOnboarding } from "../../components/onboarding/OnboardingContext";

const activityOptions = [
  {
    id: "sedentary",
    label: "Mostly sitting",
    description: "Little planned exercise and a mostly seated day.",
    Icon: IconBarbellOff,
  },
  {
    id: "moderate",
    label: "Moderately active",
    description: "Light exercise or regular walks a few days a week.",
    Icon: IconRun,
  },
  {
    id: "very_active",
    label: "Very active",
    description: "Hard training or physically demanding work most days.",
    Icon: IconBarbell,
  },
] as const;

const paceOptions = [
  {
    id: "gentle",
    label: "Gentle",
    rate: "0.25 kg / 0.5 lb per week",
    Icon: IconFeather,
  },
  {
    id: "steady",
    label: "Steady",
    rate: "0.5 kg / 1 lb per week",
    Icon: IconScale,
  },
  {
    id: "faster",
    label: "Faster",
    rate: "0.75 kg / 1.5 lb per week",
    Icon: IconBolt,
  },
] as const;

function SelectionCard({
  accessibilityLabel,
  description,
  isSelected,
  label,
  Icon,
  onPress,
}: {
  accessibilityLabel: string;
  description: string;
  isSelected: boolean;
  label: string;
  Icon?: typeof IconBarbell;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ selected: isSelected }}
      onPress={onPress}
      className={`min-h-[68px] flex-row items-center rounded-[16px] border-2 bg-card px-4 py-3 active:opacity-80 ${isSelected ? "border-primary" : "border-border"}`}
    >
      {Icon && (
        <View className="mr-3 h-10 w-10 items-center justify-center rounded-full bg-secondary">
          <Icon className="text-foreground" size={22} strokeWidth={2.1} />
        </View>
      )}
      <View className="mr-3 flex-1">
        <Text className="text-[16px] font-semibold text-card-foreground">
          {label}
        </Text>
        <Text className="mt-1 text-[13px] leading-[18px] text-muted-foreground">
          {description}
        </Text>
      </View>
      <View
        className={`h-[22px] w-[22px] items-center justify-center rounded-full border-2 ${isSelected ? "border-primary bg-primary" : "border-border bg-transparent"}`}
      >
        {isSelected && (
          <View className="h-[7px] w-[7px] rounded-full bg-primary-foreground" />
        )}
      </View>
    </Pressable>
  );
}

export default function ActivityAndPaceScreen() {
  const {
    goal,
    weightKg,
    heightCm,
    age,
    sex,
    activityLevel,
    setActivityLevel,
    weightChangePace,
    setWeightChangePace,
  } = useOnboarding();
  const [isSaving, setIsSaving] = useState(false);

  const createSession = async () => {
    if (!goal || !sex || !activityLevel || !weightChangePace || isSaving) return;
    setIsSaving(true);
    try {
      const response = await fetch("/api/onboarding/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          goal,
          weightKg,
          heightCm,
          age,
          sex,
          activityLevel,
          weightChangePace,
        }),
      });
      const result = (await response.json()) as { id?: string; error?: string };
      if (!response.ok || !result.id) {
        throw new Error(result.error ?? "Could not save your onboarding answers.");
      }
      router.push({
        pathname: "/(onboarding)/generating-plan",
        params: { sessionId: result.id },
      } as unknown as Href);
    } catch (error) {
      Alert.alert(
        "Could not start your plan",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <OnboardingFrame
      onContinue={createSession}
      progress={6 / 7}
      continueDisabled={!goal || !sex || !activityLevel || !weightChangePace || isSaving}
    >
      <OnboardingTitle subtitle="A couple of choices help us tailor your daily calorie target.">
        Activity and pace
      </OnboardingTitle>

      <View className="mt-7">
        <Text className="mb-3 text-[18px] font-semibold text-foreground">
          How active are you?
        </Text>
        <View
          accessibilityRole="radiogroup"
          accessibilityLabel="Activity level"
          className="gap-2.5"
        >
          {activityOptions.map((option) => (
            <SelectionCard
              key={option.id}
              accessibilityLabel={`${option.label}. ${option.description}`}
              description={option.description}
              isSelected={activityLevel === option.id}
              label={option.label}
              Icon={option.Icon}
              onPress={() => setActivityLevel(option.id)}
            />
          ))}
        </View>
      </View>

      <View className="mt-7 pb-4">
        <Text className="mb-1 text-[18px] font-semibold text-foreground">
          Choose a weight change pace
        </Text>
        <Text className="mb-3 text-[14px] leading-5 text-muted-foreground">
          Pick a gradual pace that feels manageable.
        </Text>
        <View
          accessibilityRole="radiogroup"
          accessibilityLabel="Weight change pace"
          className="gap-2.5"
        >
          {paceOptions.map((option) => (
            <SelectionCard
              key={option.id}
              accessibilityLabel={`${option.label}: ${option.rate}`}
              description={option.rate}
              isSelected={weightChangePace === option.id}
              label={option.label}
              Icon={option.Icon}
              onPress={() => setWeightChangePace(option.id)}
            />
          ))}
        </View>
      </View>
    </OnboardingFrame>
  );
}
