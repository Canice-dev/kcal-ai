import { createContext, useContext, useMemo, useState } from "react";
import type { ReactNode } from "react";

export type Goal = "lose" | "maintain" | "gain";
export type Sex = "male" | "female" | "other";
export type Activity = "sedentary" | "moderate" | "very_active";
export type Pace = "gentle" | "steady" | "faster";

type OnboardingState = {
  goal: Goal | null;
  weightKg: number;
  heightCm: number;
  age: number;
  sex: Sex | null;
  activityLevel: Activity | null;
  weightChangePace: Pace | null;
  setGoal: (value: Goal) => void;
  setWeightKg: (value: number) => void;
  setHeightCm: (value: number) => void;
  setAge: (value: number) => void;
  setSex: (value: Sex) => void;
  setActivityLevel: (value: Activity) => void;
  setWeightChangePace: (value: Pace) => void;
};

const OnboardingContext = createContext<OnboardingState | null>(null);

export function OnboardingProvider({ children }: { children: ReactNode }) {
  const [goal, setGoal] = useState<Goal | null>(null);
  const [weightKg, setWeightKg] = useState(70);
  const [heightCm, setHeightCm] = useState(168);
  const [age, setAge] = useState(25);
  const [sex, setSex] = useState<Sex | null>(null);
  const [activityLevel, setActivityLevel] = useState<Activity | null>(null);
  const [weightChangePace, setWeightChangePace] = useState<Pace | null>(null);

  const value = useMemo(
    () => ({
      goal,
      weightKg,
      heightCm,
      age,
      sex,
      activityLevel,
      weightChangePace,
      setGoal,
      setWeightKg,
      setHeightCm,
      setAge,
      setSex,
      setActivityLevel,
      setWeightChangePace,
    }),
    [goal, weightKg, heightCm, age, sex, activityLevel, weightChangePace],
  );

  return (
    <OnboardingContext.Provider value={value}>
      {children}
    </OnboardingContext.Provider>
  );
}

export function useOnboarding() {
  const value = useContext(OnboardingContext);
  if (!value) throw new Error("useOnboarding must be used inside OnboardingProvider.");
  return value;
}
