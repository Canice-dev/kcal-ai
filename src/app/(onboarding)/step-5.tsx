import {
  IconGenderFemale,
  IconGenderMale,
  IconGenderThird,
} from "@tabler/icons-react-native";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import {
  OnboardingFrame,
  OnboardingTitle,
} from "../../components/onboarding/OnboardingFrame";

const sexOptions = ["Male", "Female", "Others"] as const;
type Sex = (typeof sexOptions)[number];

export default function SexScreen() {
  const [selectedSex, setSelectedSex] = useState<Sex | null>(null);

  return (
    <OnboardingFrame
      onContinue={() => router.push("/(onboarding)/step-6")}
      progress={5 / 7}
      continueDisabled={selectedSex === null}
    >
      <OnboardingTitle subtitle="We use this to make your daily calorie estimate more accurate.">
        What is your sex?
      </OnboardingTitle>

      <View
        accessibilityRole="radiogroup"
        accessibilityLabel="Sex for calorie estimate"
        className="mt-12 gap-3"
      >
        {sexOptions.map((option) => {
          const isSelected = selectedSex === option;
          const GenderIcon =
            option === "Male"
              ? IconGenderMale
              : option === "Female"
                ? IconGenderFemale
                : IconGenderThird;

          return (
            <Pressable
              key={option}
              accessibilityRole="radio"
              accessibilityState={{ selected: isSelected }}
              onPress={() => setSelectedSex(option)}
              className={`min-h-[70px] flex-row items-center rounded-[16px] border-2 bg-card px-[17px] active:opacity-80 ${isSelected ? "border-primary" : "border-border"}`}
            >
              <View className="h-11 w-11 items-center justify-center rounded-full bg-secondary">
                <GenderIcon
                  className="text-foreground"
                  size={24}
                  strokeWidth={2.1}
                />
              </View>
              <Text className="ml-1 flex-1 text-[18px] font-medium text-card-foreground">
                {option}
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
