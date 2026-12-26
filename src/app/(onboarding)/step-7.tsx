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
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { OnboardingFrame } from "../../components/onboarding/OnboardingFrame";

const activityLevels = ["Light", "Moderate", "Very active"];

const macroCards = [
  { id: "protein", label: "Protein", Icon: IconMeat },
  { id: "carbs", label: "Carbs", Icon: IconWheat },
  { id: "fats", label: "Fats", Icon: IconDroplet },
] as const;

type MacroKey = (typeof macroCards)[number]["id"];
type Macros = Record<MacroKey, string>;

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
        <IconCheck
          className="text-muted-foreground"
          size={22}
          strokeWidth={2.5}
        />
      ) : (
        <IconPencil
          className="text-muted-foreground"
          size={20}
          strokeWidth={2.2}
        />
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
      onChangeText={(nextValue) =>
        onChangeText(nextValue.replace(/[^0-9]/g, ""))
      }
      selectTextOnFocus
      className="min-w-[64px] rounded-lg border border-border bg-background px-2 py-1 text-center text-[22px] font-bold text-foreground"
    />
  );
}

export default function YourPlanScreen() {
  const [calories, setCalories] = useState("1642");
  const [macros, setMacros] = useState<Macros>({
    protein: "113",
    carbs: "194",
    fats: "46",
  });
  const [editingCalories, setEditingCalories] = useState(false);
  const [editingMacro, setEditingMacro] = useState<MacroKey | null>(null);
  const [editingInfo, setEditingInfo] = useState(false);
  const [weight, setWeight] = useState("118");
  const [activity, setActivity] = useState("Light");
  const [targetWeight, setTargetWeight] = useState("118");

  const cycleActivity = () => {
    const index = activityLevels.indexOf(activity);
    setActivity(activityLevels[(index + 1) % activityLevels.length]);
  };

  return (
    <OnboardingFrame onContinue={() => router.push("/(auth)")} progress={1}>
      <View className="items-center pt-2">
        <View className="h-16 w-16 items-center justify-center rounded-full bg-foreground">
          <IconCheck className="text-background" size={38} strokeWidth={2.8} />
        </View>
        <Text className="mt-7 text-center text-[34px] font-bold leading-[40px] tracking-[-1px] text-foreground">
          Maintain your current weight
        </Text>
        <Text className="mt-3 text-center text-[18px] leading-6 text-muted-foreground">
          Stay steady with this approach.
        </Text>
      </View>

      <View className="mt-7 rounded-[26px] bg-secondary p-4">
        <Text className="text-[21px] font-bold text-foreground">
          Your daily recommendation
        </Text>
        <Text className="mt-1 text-[16px] text-muted-foreground">
          You can edit this anytime
        </Text>

        <View className="mt-4 min-h-[112px] flex-row items-center rounded-[22px] border border-border bg-card px-4 py-3">
          <View className="mr-4 h-14 w-14 items-center justify-center rounded-full bg-secondary">
            <IconFlame
              className="text-foreground"
              size={28}
              strokeWidth={2.2}
            />
          </View>
          <View className="flex-1">
            {editingCalories ? (
              <NumericInput
                accessibilityLabel="Daily calorie target"
                value={calories}
                onChangeText={setCalories}
              />
            ) : (
              <Text className="text-[38px] font-bold leading-[42px] text-foreground">
                {calories || "0"}
              </Text>
            )}
            <Text className="mt-1 text-[15px] text-muted-foreground">
              Calories per day
            </Text>
          </View>
          <EditButton
            editing={editingCalories}
            label="daily calorie target"
            onPress={() => setEditingCalories((current) => !current)}
          />
        </View>

        <View className="mt-3 flex-row gap-2">
          {macroCards.map(({ id, label, Icon }) => {
            const isEditing = editingMacro === id;
            return (
              <View
                key={id}
                className="min-h-[124px] flex-1 rounded-[20px] border border-border bg-card p-3"
              >
                <View className="flex-row items-center justify-between">
                  <View className="h-9 w-9 items-center justify-center rounded-full bg-secondary">
                    <Icon
                      className="text-foreground"
                      size={19}
                      strokeWidth={2}
                    />
                  </View>
                  <EditButton
                    editing={isEditing}
                    label={`${label} target`}
                    onPress={() => setEditingMacro(isEditing ? null : id)}
                  />
                </View>
                {isEditing ? (
                  <NumericInput
                    accessibilityLabel={`${label} grams per day`}
                    value={macros[id]}
                    onChangeText={(value) =>
                      setMacros((current) => ({ ...current, [id]: value }))
                    }
                  />
                ) : (
                  <Text className="mt-2 text-[22px] font-bold text-foreground">
                    {macros[id] || "0"}g
                  </Text>
                )}
                <Text className="mt-1 text-[14px] text-muted-foreground">
                  {label}
                </Text>
              </View>
            );
          })}
        </View>
      </View>

      <View className="mt-5 rounded-[26px] bg-secondary p-4">
        <View className="flex-row items-center justify-between">
          <View>
            <Text className="text-[21px] font-bold text-foreground">
              Your info
            </Text>
            <Text className="mt-1 text-[16px] text-muted-foreground">
              This plan is customized for you.
            </Text>
          </View>
          <EditButton
            editing={editingInfo}
            label="your plan inputs"
            onPress={() => setEditingInfo((current) => !current)}
          />
        </View>

        <View className="mt-4 gap-4 rounded-[22px] border border-border bg-card p-4">
          <View className="flex-row items-center">
            <IconUser
              className="mr-3 text-foreground"
              size={23}
              strokeWidth={2}
            />
            <Text className="mr-2 text-[15px] text-card-foreground">
              Your weight
            </Text>
            {editingInfo ? (
              <NumericInput
                accessibilityLabel="Your weight in pounds"
                value={weight}
                onChangeText={setWeight}
              />
            ) : (
              <Text className="flex-1 text-[15px] font-semibold text-card-foreground">
                {weight || "0"} lbs
              </Text>
            )}
          </View>

          <View className="flex-row items-center">
            <IconRun
              className="mr-3 text-foreground"
              size={23}
              strokeWidth={2}
            />
            <Text className="mr-2 text-[15px] text-card-foreground">
              Activity
            </Text>
            {editingInfo ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Activity level ${activity}. Tap to change.`}
                onPress={cycleActivity}
                className="rounded-lg border border-border bg-background px-2 py-1"
              >
                <Text className="text-[14px] font-semibold text-foreground">
                  {activity} · Change
                </Text>
              </Pressable>
            ) : (
              <Text className="flex-1 text-[15px] font-semibold text-card-foreground">
                {activity}
              </Text>
            )}
          </View>

          <View className="flex-row items-center">
            <IconTarget
              className="mr-3 text-foreground"
              size={23}
              strokeWidth={2}
            />
            <Text className="mr-2 text-[15px] text-card-foreground">
              Target
            </Text>
            {editingInfo ? (
              <NumericInput
                accessibilityLabel="Target weight in pounds"
                value={targetWeight}
                onChangeText={setTargetWeight}
              />
            ) : (
              <Text className="flex-1 text-[15px] font-semibold text-card-foreground">
                Maintain {targetWeight || "0"} lbs
              </Text>
            )}
          </View>
        </View>
      </View>
    </OnboardingFrame>
  );
}
