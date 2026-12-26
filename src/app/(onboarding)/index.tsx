import {
  IconArrowDown,
  IconArrowUp,
  IconMinus,
} from "@tabler/icons-react-native";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import {
  OnboardingFrame,
  OnboardingTitle,
} from "../../components/onboarding/OnboardingFrame";

type Goal = "lose" | "maintain" | "gain";

const goals: {
  id: Goal;
  label: string;
  Icon: typeof IconArrowDown;
}[] = [
  { id: "lose", label: "Lose Weight", Icon: IconArrowDown },
  { id: "maintain", label: "Maintain", Icon: IconMinus },
  { id: "gain", label: "Gain Weight", Icon: IconArrowUp },
];

export default function OnboardingIndexScreen() {
  const [selectedGoal, setSelectedGoal] = useState<Goal | null>(null);

  return (
    <OnboardingFrame
      onContinue={() => router.push("/(onboarding)/step-2")}
      progress={1 / 6}
      continueDisabled={selectedGoal === null}
    >
      <OnboardingTitle subtitle="This helps us generate a plan for your calorie intake.">
        What is your goal?
      </OnboardingTitle>

      <View className="mt-[80px] gap-3 pt-14">
        {goals.map(({ id, label, Icon }) => {
          const isSelected = selectedGoal === id;

          return (
            <Pressable
              key={id}
              accessibilityRole="radio"
              accessibilityState={{ selected: isSelected }}
              onPress={() => setSelectedGoal(id)}
              className={`min-h-[70px] flex-row items-center rounded-[16px] border-2 bg-card px-[17px] active:opacity-80 ${isSelected ? "border-primary" : "border-border"}`}
            >
              <View
                className="h-11 w-11 items-center justify-center rounded-full bg-secondary"
              >
                <Icon
                  className="text-foreground"
                  size={24}
                  strokeWidth={2.3}
                />
              </View>
              <Text
                className="ml-3 flex-1 text-[18px] font-medium text-card-foreground"
              >
                {label}
              </Text>
              <View
                className={`h-[22px] w-[22px] items-center justify-center rounded-full border-2 ${isSelected ? "border-primary bg-primary" : "border-border bg-transparent"}`}
              >
                {isSelected && (
                  <View className="h-[7px] w-[7px] rounded-full bg-primary-foreground" />
                )}
              </View>
            </Pressable>
          );
        })}
      </View>
    </OnboardingFrame>
  );
}
