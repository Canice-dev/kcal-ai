import { useAuth } from "@clerk/expo";
import {
  IconArrowLeft,
  IconCamera,
  IconFlame,
  IconLibraryPhoto,
} from "@tabler/icons-react-native";
import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import { useColorScheme } from "nativewind";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  StatusBar,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { FoodCameraModal } from "../components/FoodCameraModal";

type Food = {
  id: string;
  name: string;
  localName: string | null;
  category: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  facts?: { label: string; value: number; unit: string }[];
  servingGrams: number;
  estimated?: boolean;
};

type ScanPhoto = { uri: string; base64: string };

export default function ScanScreen() {
  const insets = useSafeAreaInsets();
  const { getToken } = useAuth();
  const { colorScheme } = useColorScheme();
  const dark = colorScheme === "dark";
  const [cameraVisible, setCameraVisible] = useState(true);
  const [photo, setPhoto] = useState<ScanPhoto | null>(null);
  const [identifiedName, setIdentifiedName] = useState<string | null>(null);
  const [food, setFood] = useState<Food | null>(null);
  const [scanBusy, setScanBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const chooseGalleryPhoto = async () => {
    setCameraVisible(false);
    setError(null);
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: false,
        quality: 0.7,
        base64: true,
      });
      const asset = result.assets?.[0];
      if (!result.canceled && asset?.base64) {
        setPhoto({ uri: asset.uri, base64: asset.base64 });
        setFood(null);
        setIdentifiedName(null);
      }
    } catch {
      setError("Could not open your photo library. Please try again.");
    }
  };

  const handlePhotoCaptured = (captured: ScanPhoto) => {
    setPhoto(captured);
    setFood(null);
    setIdentifiedName(null);
    setError(null);
    setCameraVisible(false);
  };

  const identifyMeal = async (estimate = false) => {
    if (!photo || scanBusy) return;
    setScanBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/food-scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: photo.base64, estimate }),
      });
      const payload = (await response.json()) as {
        food?: Food;
        identifiedName?: string;
        error?: string;
      };
      if (!response.ok)
        throw new Error(payload.error || "Could not scan this photo.");
      if (payload.food) {
        setFood(payload.food);
        setIdentifiedName(null);
      } else {
        setFood(null);
        setIdentifiedName(payload.identifiedName ?? "This meal");
      }
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Could not scan this photo.",
      );
    } finally {
      setScanBusy(false);
    }
  };

  const logFood = async () => {
    if (!food || saving) return;
    setSaving(true);
    try {
      const token = await getToken();
      if (!token) throw new Error("Sign in to log food.");
      const today = new Date();
      const logDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
      const response = await fetch("/api/food-logs", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          foodId: food.id,
          name: food.name,
          servings: 1,
          calories: food.calories,
          proteinGrams: food.protein,
          carbsGrams: food.carbs,
          fatGrams: food.fat,
          image: photo?.base64,
          logDate,
        }),
      });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok)
        throw new Error(payload.error || "Could not log this food.");
      Alert.alert("Food logged", `${food.name} was added to today's diary.`, [
        { text: "Done", onPress: () => router.back() },
      ]);
    } catch (cause) {
      Alert.alert(
        "Could not log food",
        cause instanceof Error ? cause.message : "Please try again.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <View className="flex-1 bg-background">
      <StatusBar barStyle={dark ? "light-content" : "dark-content"} />
      <ScrollView
        contentContainerStyle={{
          paddingTop: insets.top + 7,
          paddingBottom: insets.bottom + (food ? 104 : 28),
        }}
        showsVerticalScrollIndicator={false}
      >
        <View className="px-[21px]">
          <View className="mb-5 flex-row items-center justify-between">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Go back"
              onPress={() => router.back()}
              className="h-11 w-11 items-center justify-center rounded-full bg-muted"
            >
              <IconArrowLeft color={dark ? "#F7F6FA" : "#17171B"} size={22} />
            </Pressable>
            <Text className="text-[18px] font-semibold text-foreground">
              Scan a meal
            </Text>
            <View className="h-11 w-11" />
          </View>

          <Text className="text-[23px] font-bold text-foreground">
            Identify your meal
          </Text>
          <Text className="mt-1 text-sm leading-5 text-muted-foreground">
            Take a photo or choose one to find matching foods in the database.
          </Text>

          {photo ? (
            <Image
              accessibilityLabel="Meal photo"
              source={{ uri: photo.uri }}
              className="mt-5 h-[230px] w-full rounded-[20px] bg-muted"
              resizeMode="cover"
            />
          ) : null}

          <View className="mt-5 flex-row gap-3">
            <Pressable
              accessibilityRole="button"
              onPress={() => setCameraVisible(true)}
              className="min-h-[50px] flex-1 flex-row items-center justify-center gap-2 rounded-full bg-primary px-4"
            >
              <IconCamera color={dark ? "#111013" : "#FFFFFF"} size={19} />
              <Text className="text-[14px] font-semibold text-primary-foreground">
                Take photo
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => void chooseGalleryPhoto()}
              className="min-h-[50px] flex-1 flex-row items-center justify-center gap-2 rounded-full bg-muted px-4"
            >
              <IconLibraryPhoto
                color={dark ? "#F7F6FA" : "#17171B"}
                size={19}
              />
              <Text className="text-[14px] font-semibold text-foreground">
                Choose photo
              </Text>
            </Pressable>
          </View>

          {photo ? (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: scanBusy, busy: scanBusy }}
              disabled={scanBusy}
              onPress={() => void identifyMeal()}
              className="mt-4 min-h-[50px] items-center justify-center rounded-full bg-primary disabled:opacity-60"
            >
              {scanBusy ? (
                <ActivityIndicator color={dark ? "#111013" : "#FFFFFF"} />
              ) : (
                <Text className="text-[14px] font-semibold text-primary-foreground">
                  Identify food
                </Text>
              )}
            </Pressable>
          ) : null}

          {error ? (
            <Text className="mt-3 text-sm text-destructive">{error}</Text>
          ) : null}

          {identifiedName ? (
            <View className="mt-5 rounded-[18px] bg-card p-4">
              <Text className="text-[15px] font-semibold text-foreground">
                {identifiedName} wasn’t found in the database.
              </Text>
              <Text className="mt-1 text-sm leading-5 text-muted-foreground">
                You can estimate its nutrition per 100 g.
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ disabled: scanBusy, busy: scanBusy }}
                disabled={scanBusy}
                onPress={() => void identifyMeal(true)}
                className="mt-4 min-h-[48px] items-center justify-center rounded-full bg-primary disabled:opacity-60"
              >
                {scanBusy ? (
                  <ActivityIndicator color={dark ? "#111013" : "#FFFFFF"} />
                ) : (
                  <Text className="text-[14px] font-semibold text-primary-foreground">
                    Estimate nutrition
                  </Text>
                )}
              </Pressable>
            </View>
          ) : null}

          {food ? (
            <View className="mt-5 rounded-[20px] bg-card p-5">
              <View className="flex-row items-start justify-between">
                <View className="mr-3 flex-1">
                  <Text className="text-[18px] font-bold text-foreground">
                    {food.name}
                  </Text>
                  <Text className="mt-1 text-sm text-muted-foreground">
                    {food.localName || food.category} · {food.servingGrams} g
                  </Text>
                </View>
                <View className="flex-row items-center gap-1 rounded-full bg-muted px-3 py-2">
                  <IconFlame color="#E9A34F" size={16} />
                  <Text className="text-[13px] font-semibold text-foreground">
                    {Math.round(food.calories)} cal
                  </Text>
                </View>
              </View>
              <View className="mt-4 flex-row justify-between rounded-[15px] bg-muted px-3 py-3">
                <Text className="text-xs text-muted-foreground">
                  Protein {Math.round(food.protein)}g
                </Text>
                <Text className="text-xs text-muted-foreground">
                  Carbs {Math.round(food.carbs)}g
                </Text>
                <Text className="text-xs text-muted-foreground">
                  Fat {Math.round(food.fat)}g
                </Text>
              </View>
            </View>
          ) : null}
        </View>
      </ScrollView>

      {food ? (
        <View
          className="border-t border-border bg-background px-[21px] pt-3"
          style={{ paddingBottom: Math.max(insets.bottom, 14) }}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: saving, busy: saving }}
            disabled={saving}
            onPress={() => void logFood()}
            className="min-h-[54px] items-center justify-center rounded-full bg-primary disabled:opacity-60"
          >
            {saving ? (
              <ActivityIndicator color={dark ? "#111013" : "#FFFFFF"} />
            ) : (
              <Text className="text-[15px] font-semibold text-primary-foreground">
                Log this meal
              </Text>
            )}
          </Pressable>
        </View>
      ) : null}

      <FoodCameraModal
        directScan
        visible={cameraVisible}
        onClose={() => setCameraVisible(false)}
        onChooseGallery={() => void chooseGalleryPhoto()}
        onPhotoCaptured={handlePhotoCaptured}
        onError={setError}
      />
    </View>
  );
}
