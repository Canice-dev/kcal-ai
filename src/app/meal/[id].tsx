import {
  IconApple,
  IconArrowLeft,
  IconFlame,
} from "@tabler/icons-react-native";
import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { useColorScheme } from "nativewind";
import { useState } from "react";
import { Pressable, ScrollView, StatusBar, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type SearchValue = string | string[] | undefined;

function valueOf(value: SearchValue) {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

function numberOf(value: SearchValue) {
  const parsed = Number(valueOf(value));
  return Number.isFinite(parsed) ? parsed : 0;
}

export default function MealDetailsScreen() {
  const insets = useSafeAreaInsets();
  const { colorScheme } = useColorScheme();
  const dark = colorScheme === "dark";
  const params = useLocalSearchParams<{
    id: string;
    name?: string;
    servings?: string;
    calories?: string;
    proteinGrams?: string;
    carbsGrams?: string;
    fatGrams?: string;
    imageUrl?: string;
  }>();
  const [imageFailed, setImageFailed] = useState(false);

  const name = valueOf(params.name) || "Meal";
  const imageUrl = valueOf(params.imageUrl);
  const servings = numberOf(params.servings);
  const calories = numberOf(params.calories);
  const proteinGrams = numberOf(params.proteinGrams);
  const carbsGrams = numberOf(params.carbsGrams);
  const fatGrams = numberOf(params.fatGrams);
  const hasImage = imageUrl.length > 0 && !imageFailed;

  return (
    <View className="flex-1 bg-background">
      <StatusBar barStyle={dark ? "light-content" : "dark-content"} />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + 28 }}
      >
        <View className="relative">
          {hasImage ? (
            <Image
              accessibilityLabel={`${name} meal photo`}
              source={{ uri: imageUrl }}
              contentFit="cover"
              transition={180}
              onError={() => setImageFailed(true)}
              style={{ height: 340, width: "100%" }}
            />
          ) : (
            <View className="h-[280px] w-full items-center justify-center bg-muted">
              <IconApple color={dark ? "#F7F6FA" : "#111013"} size={46} />
              <Text className="mt-3 text-sm text-muted-foreground">
                {imageFailed
                  ? "Meal photo unavailable"
                  : "No photo saved for this meal"}
              </Text>
            </View>
          )}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Go back"
            onPress={() => router.back()}
            className="absolute left-[21px] h-11 w-11 items-center justify-center rounded-full bg-background/85"
            style={{ top: insets.top + 8 }}
          >
            <IconArrowLeft color={dark ? "#F7F6FA" : "#17171B"} size={22} />
          </Pressable>
        </View>

        <View className="px-[23px] pt-[23px]">
          <Text className="text-base font-semibold text-foreground">
            Nutrition
          </Text>
          <Text className="mt-4 text-[22px] font-bold leading-7 text-foreground">
            {name}
          </Text>

          <View className="mb-5 mt-6 flex-row items-center justify-between">
            <Text className="text-[15px] font-semibold text-foreground">
              Number of servings
            </Text>
            <Text className="text-base font-semibold text-foreground">
              {servings}
            </Text>
          </View>

          <View className="min-h-[76px] flex-row items-center rounded-[17px] border border-border px-[15px]">
            <IconFlame
              color={dark ? "#F7F6FA" : "#111013"}
              fill={dark ? "#F7F6FA" : "#111013"}
              size={22}
            />
            <View className="ml-3">
              <Text className="text-[11px] text-muted-foreground">
                Calories
              </Text>
              <Text className="mt-px text-[25px] font-bold text-foreground">
                {Math.round(calories)}
              </Text>
            </View>
          </View>

          <View className="mt-2 flex-row gap-[6px]">
            {[
              { label: "Protein", value: proteinGrams },
              { label: "Carbs", value: carbsGrams },
              { label: "Fat", value: fatGrams },
            ].map((macro) => (
              <View
                key={macro.label}
                className="min-h-[61px] flex-1 justify-center rounded-[14px] border border-border bg-card px-[9px]"
              >
                <Text className="text-[10px] text-muted-foreground">
                  {macro.label}
                </Text>
                <Text className="mt-[3px] text-[15px] font-semibold text-foreground">
                  {Math.round(macro.value)}g
                </Text>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
