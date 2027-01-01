import {
  IconArrowLeft,
  IconBookmark,
  IconCamera,
  IconChevronDown,
  IconDots,
  IconFlame,
  IconPlus,
  IconX,
} from "@tabler/icons-react-native";
import { useAuth } from "@clerk/expo";
import { CameraView, useCameraPermissions } from "expo-camera";
import * as ImagePicker from "expo-image-picker";
import { router, useLocalSearchParams } from "expo-router";
import { useColorScheme } from "nativewind";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { FloatingLabelInput } from "../components/FloatingLabelInput";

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

type FoodTab = "All" | "My foods" | "My meals" | "Saved foods";
type MacroColor = "protein" | "carbs" | "fat" | "fiber";

const FOOD_TABS: FoodTab[] = ["All", "My foods", "My meals", "Saved foods"];

function macroColor(color: MacroColor) {
  switch (color) {
    case "protein":
      return "bg-protein";
    case "carbs":
      return "bg-carbs";
    case "fat":
      return "bg-fat";
    case "fiber":
      return "bg-[#77a678]";
  }
}

function amount(value: number, multiplier: number) {
  const scaled = value * multiplier;
  return Number.isInteger(scaled) ? String(scaled) : scaled.toFixed(1);
}

export default function FoodsScreen() {
  const insets = useSafeAreaInsets();
  const { getToken } = useAuth();
  const { scan } = useLocalSearchParams<{ scan?: string }>();
  const { colorScheme } = useColorScheme();
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();
  const dark = colorScheme === "dark";
  const cameraRef = useRef<CameraView>(null);
  const [foods, setFoods] = useState<Food[]>([]);
  const [query, setQuery] = useState("");
  const [selectedFood, setSelectedFood] = useState<Food | null>(null);
  const [quantity, setQuantity] = useState("1");
  const [activeTab, setActiveTab] = useState<FoodTab>("All");
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [factsExpanded, setFactsExpanded] = useState(true);
  const [macroPage, setMacroPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [scanImage, setScanImage] = useState<{ uri: string; base64: string } | null>(null);
  const [scanName, setScanName] = useState<string | null>(null);
  const [scanBusy, setScanBusy] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [cameraVisible, setCameraVisible] = useState(false);
  const [takingPhoto, setTakingPhoto] = useState(false);

  const openCamera = useCallback(async () => {
    if (!cameraPermission?.granted) {
      const permission = await requestCameraPermission();
      if (!permission.granted) {
        setScanError("Camera access is needed to take a meal photo.");
        return;
      }
    }
    setScanError(null);
    setCameraVisible(true);
  }, [cameraPermission?.granted, requestCameraPermission]);

  const chooseScanImage = async (source: "camera" | "gallery") => {
    setScanError(null);
    if (source === "camera") {
      await openCamera();
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], allowsEditing: false, quality: 0.7, base64: true });
    if (!result.canceled && result.assets[0]?.base64) {
      setScanImage({ uri: result.assets[0].uri, base64: result.assets[0].base64 });
      setScanName(null);
      setScanError(null);
    }
  };

  const captureMealPhoto = async () => {
    if (!cameraRef.current || takingPhoto) return;
    setTakingPhoto(true);
    try {
      const photo = await cameraRef.current.takePictureAsync({ quality: 0.7, base64: true });
      if (photo?.base64) {
        setScanImage({ uri: photo.uri, base64: photo.base64 });
        setScanName(null);
        setScanError(null);
        setCameraVisible(false);
      }
    } catch {
      setScanError("Could not capture that photo. Please try again.");
    } finally {
      setTakingPhoto(false);
    }
  };

  const scanMeal = async (estimate = false) => {
    if (!scanImage || scanBusy) return;
    setScanBusy(true);
    setScanError(null);
    try {
      const response = await fetch("/api/food-scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: scanImage.base64, estimate }),
      });
      const payload = await response.json() as { food?: Food; identifiedName?: string; found?: boolean; error?: string };
      if (!response.ok) throw new Error(payload.error || "Could not scan this photo.");
      if (estimate && payload.food) {
        openFood(payload.food);
      } else if (payload.food) {
        setScanName(null);
        openFood(payload.food);
      } else {
        setScanName(payload.identifiedName ?? null);
      }
    } catch (requestError) {
      setScanError(requestError instanceof Error ? requestError.message : "Could not scan this photo.");
    } finally {
      setScanBusy(false);
    }
  };

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const response = await fetch("/api/foods");
        const payload = (await response.json()) as {
          foods?: Food[];
          error?: string;
        };
        if (!response.ok)
          throw new Error(payload.error || "Could not load foods.");
        if (active) setFoods(payload.foods ?? []);
      } catch (requestError) {
        if (active)
          setError(
            requestError instanceof Error
              ? requestError.message
              : "Could not load foods.",
          );
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (scan !== "1") return;
    const timer = setTimeout(() => {
      void openCamera();
    }, 0);
    return () => clearTimeout(timer);
  }, [openCamera, scan]);

  const filteredFoods = useMemo(() => {
    if (activeTab === "My foods" || activeTab === "My meals") return [];
    const tabFoods =
      activeTab === "Saved foods"
        ? foods.filter((food) => savedIds.includes(food.id))
        : foods;
    const normalized = query.trim().toLocaleLowerCase();
    if (!normalized) return tabFoods;
    return tabFoods.filter((food) =>
      `${food.name} ${food.localName ?? ""} ${food.category}`
        .toLocaleLowerCase()
        .includes(normalized),
    );
  }, [activeTab, foods, query, savedIds]);

  const multiplier = useMemo(() => {
    const parsed = Math.max(0, Number(quantity) || 0);
    return parsed;
  }, [quantity]);

  const openFood = (food: Food) => {
    setSelectedFood(food);
    setQuantity("1");
    setFactsExpanded(true);
    setMacroPage(0);
    Keyboard.dismiss();
  };

  const logSelectedFood = async () => {
    if (!selectedFood || saving) return;
    if (multiplier <= 0) {
      Alert.alert("Check the serving amount", "Enter a serving amount greater than zero.");
      return;
    }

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
          foodId: selectedFood.id,
          name: selectedFood.name,
          servings: multiplier,
          calories: selectedFood.calories * multiplier,
          proteinGrams: selectedFood.protein * multiplier,
          carbsGrams: selectedFood.carbs * multiplier,
          fatGrams: selectedFood.fat * multiplier,
          logDate,
        }),
      });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(payload.error || "Could not log this food.");
      setSelectedFood(null);
      Alert.alert("Food logged", `${selectedFood.name} was added to today's diary.`, [
        { text: "Done", onPress: () => router.back() },
      ]);
    } catch (requestError) {
      Alert.alert(
        "Could not log food",
        requestError instanceof Error ? requestError.message : "Please try again.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      className="flex-1 bg-background"
    >
      <StatusBar barStyle={dark ? "light-content" : "dark-content"} />

      <FlatList
        data={filteredFoods}
        keyExtractor={(food) => food.id}
        keyboardShouldPersistTaps="handled"
        initialNumToRender={8}
        maxToRenderPerBatch={8}
        windowSize={5}
        removeClippedSubviews={Platform.OS === "android"}
        contentContainerClassName="gap-2 px-[21px] pb-3"
        ListHeaderComponent={
          <View>
            <View
              className="flex-row items-center justify-between pb-[11px]"
              style={{ paddingTop: insets.top + 7 }}
            >
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Go back"
                onPress={() => router.back()}
                className="h-12 w-12 items-center justify-center rounded-full bg-muted"
              >
                <IconArrowLeft color={dark ? "#F7F6FA" : "#17171B"} size={22} />
              </Pressable>
              <Text className="text-[18px] font-semibold text-foreground">
                Log Food
              </Text>
              <View className="h-11 w-11" />
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerClassName="min-h-[39px] items-stretch gap-[23px] border-b border-border"
            >
              {FOOD_TABS.map((tab) => (
                <Pressable
                  accessibilityRole="tab"
                  accessibilityState={{ selected: activeTab === tab }}
                  key={tab}
                  onPress={() => setActiveTab(tab)}
                  className="min-h-[39px] items-center justify-end"
                >
                  <Text
                    className={`pb-2 text-base ${activeTab === tab ? "font-semibold text-foreground" : "text-muted-foreground"}`}
                  >
                    {tab}
                  </Text>
                  {activeTab === tab ? (
                    <View className="h-0.5 w-[19px] rounded-full bg-foreground" />
                  ) : null}
                </Pressable>
              ))}
            </ScrollView>

            <View className="mt-8">
              <FloatingLabelInput
                accessibilityLabel="Describe what you ate"
                autoCapitalize="none"
                autoFocus
                label="Describe what you ate"
                onChangeText={setQuery}
                placeholder="Search foods"
                returnKeyType="search"
                value={query}
              />
              {query.length > 0 ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Clear search"
                  onPress={() => setQuery("")}
                  className="absolute right-[7px] top-px h-[42px] w-9 items-center justify-center"
                >
                  <IconX color={dark ? "#9F9DA6" : "#77747D"} size={19} />
                </Pressable>
              ) : null}
            </View>

            <View className="mt-4 rounded-[18px] bg-card p-4">
              <View className="flex-row items-center gap-3">
                <View className="h-11 w-11 items-center justify-center rounded-full bg-muted">
                  <IconCamera color={dark ? "#F7F6FA" : "#17171B"} size={22} />
                </View>
                <View className="flex-1">
                  <Text className="text-sm font-semibold text-foreground">Scan a meal</Text>
                  <Text className="mt-0.5 text-xs text-muted-foreground">We’ll check the food database first.</Text>
                </View>
              </View>
              <View className="mt-3 flex-row gap-2">
                <Pressable accessibilityRole="button" onPress={() => void chooseScanImage("camera")} className="flex-1 items-center rounded-full bg-primary py-3">
                  <Text className="text-[13px] font-semibold text-primary-foreground">Take photo</Text>
                </Pressable>
                <Pressable accessibilityRole="button" onPress={() => void chooseScanImage("gallery")} className="flex-1 items-center rounded-full bg-muted py-3">
                  <Text className="text-[13px] font-semibold text-foreground">Choose photo</Text>
                </Pressable>
              </View>
              {scanImage ? (
                <View className="mt-3">
                  <Text className="text-xs text-muted-foreground">Photo ready. Scan to identify the meal.</Text>
                  <Pressable disabled={scanBusy} accessibilityRole="button" onPress={() => void scanMeal()} className="mt-2 items-center rounded-full bg-primary py-3 disabled:opacity-50">
                    {scanBusy ? <ActivityIndicator color={dark ? "#111013" : "#FFFFFF"} /> : <Text className="text-[13px] font-semibold text-primary-foreground">Identify food</Text>}
                  </Pressable>
                </View>
              ) : null}
              {scanName && !selectedFood ? (
                <View className="mt-3 rounded-xl bg-muted p-3">
                  <Text className="text-sm font-semibold text-foreground">{scanName} wasn’t found in the database.</Text>
                  <Text className="mt-1 text-xs text-muted-foreground">You can ask AI to estimate nutrition per 100 g.</Text>
                  <Pressable disabled={scanBusy} accessibilityRole="button" onPress={() => void scanMeal(true)} className="mt-3 items-center rounded-full bg-primary py-3 disabled:opacity-50">
                    {scanBusy ? <ActivityIndicator color={dark ? "#111013" : "#FFFFFF"} /> : <Text className="text-[13px] font-semibold text-primary-foreground">Estimate nutrition</Text>}
                  </Pressable>
                </View>
              ) : null}
              {scanError ? <Text className="mt-3 text-xs text-destructive">{scanError}</Text> : null}
            </View>

            <Text className="mb-2 mt-[15px] text-base font-semibold text-foreground">
              {activeTab === "All" ? "Select from database" : activeTab}
            </Text>
          </View>
        }
        renderItem={({ item: food }) => (
          <View className="min-h-[67px] flex-row items-center rounded-[17px] bg-card pl-4 pr-[11px]">
            <Pressable
              accessibilityRole="button"
              onPress={() => openFood(food)}
              className="min-h-[62px] flex-1 justify-center py-[9px] active:opacity-65"
            >
              <Text
                numberOfLines={1}
                className="text-[13px] font-semibold text-foreground"
              >
                {food.name}
              </Text>
              <View className="mt-[5px] flex-row items-center gap-[6px]">
                <IconFlame
                  color={dark ? "#9F9DA6" : "#8D8B93"}
                  size={16}
                  strokeWidth={2}
                />
                <Text
                  numberOfLines={1}
                  className="text-xs text-muted-foreground"
                >
                  {Math.round(food.calories)} cal
                </Text>
              </View>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Add ${food.name}`}
              onPress={() => openFood(food)}
              className="h-11 w-11 bg-primary-foreground rounded-full items-center justify-center"
            >
              <IconPlus
                color={dark ? "#F7F6FA" : "#111013"}
                size={20}
                strokeWidth={1.8}
              />
            </Pressable>
          </View>
        )}
        ListEmptyComponent={
          loading ? (
            <View className="flex-row items-center gap-[9px] p-[22px]">
              <ActivityIndicator
                color={dark ? "#F7F6FA" : "#19171D"}
                size="small"
              />
              <Text className="mt-[5px] text-[13px] leading-[19px] text-center text-muted-foreground">
                Loading foods…
              </Text>
            </View>
          ) : error ? (
            <View className="items-center justify-center px-7 py-6">
              <Text className="text-base font-semibold text-foreground">
                Couldn’t load foods
              </Text>
              <Text className="mt-[5px] text-center text-[13px] leading-[19px] text-muted-foreground">
                {error}
              </Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => router.replace("/foods")}
                className="mt-[15px] rounded-full bg-primary px-[22px] py-[10px]"
              >
                <Text className="text-[13px] font-semibold text-primary-foreground">
                  Try again
                </Text>
              </Pressable>
            </View>
          ) : (
            <View className="items-center justify-center px-7 py-6">
              <Text className="text-base font-semibold text-foreground">
                {activeTab === "All"
                  ? "No foods found"
                  : `No ${activeTab.toLowerCase()} yet`}
              </Text>
              <Text className="mt-[5px] text-center text-[13px] leading-[19px] text-muted-foreground">
                {activeTab === "All"
                  ? "Try another name or a local food name."
                  : "Foods you save will show up here."}
              </Text>
            </View>
          )
        }
      />

      <Modal
        animationType="slide"
        onRequestClose={() => setCameraVisible(false)}
        presentationStyle="fullScreen"
        visible={cameraVisible}
      >
        <View className="flex-1 bg-black">
          <CameraView ref={cameraRef} facing="back" style={{ flex: 1 }} />
          <View className="absolute left-0 right-0 top-0 flex-row items-center justify-between px-5" style={{ paddingTop: insets.top + 10 }}>
            <Pressable accessibilityRole="button" accessibilityLabel="Close camera" onPress={() => setCameraVisible(false)} className="h-11 w-11 items-center justify-center rounded-full bg-black/45">
              <IconX color="#FFFFFF" size={23} />
            </Pressable>
            <Text className="text-base font-semibold text-white">Scan a meal</Text>
            <View className="h-11 w-11" />
          </View>
          <View className="absolute bottom-0 left-0 right-0 flex-row items-center justify-center gap-8 bg-black/35 px-6" style={{ paddingBottom: Math.max(insets.bottom, 20) + 20, paddingTop: 20 }}>
            <Pressable accessibilityRole="button" onPress={() => { setCameraVisible(false); void chooseScanImage("gallery"); }} className="h-[54px] min-w-[98px] items-center justify-center rounded-full bg-white/20 px-5">
              <Text className="text-sm font-semibold text-white">Gallery</Text>
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel="Capture meal photo" disabled={takingPhoto} onPress={() => void captureMealPhoto()} className="h-[76px] w-[76px] items-center justify-center rounded-full border-[5px] border-white disabled:opacity-60">
              <View className="h-[58px] w-[58px] rounded-full bg-white" />
            </Pressable>
            <View className="min-w-[98px]" />
          </View>
        </View>
      </Modal>

      <Modal
        animationType="slide"
        onRequestClose={() => setSelectedFood(null)}
        presentationStyle="pageSheet"
        visible={selectedFood !== null}
      >
        {selectedFood ? (
          <View className="flex-1 bg-background">
            <View
              className="flex-row items-center justify-between border-b border-border px-[18px] pb-3"
              style={{ paddingTop: insets.top + 10 }}
            >
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close food details"
                onPress={() => setSelectedFood(null)}
                className="h-11 w-11 items-center justify-center rounded-full bg-muted"
              >
                <IconArrowLeft color={dark ? "#F7F6FA" : "#151419"} size={22} />
              </Pressable>
              <Text className="text-base font-semibold text-foreground">
                Selected food
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="More food options"
                onPress={() =>
                  Alert.alert(
                    "Food options",
                    "You can save this food or report an issue with its nutrition details.",
                    [
                      {
                        text: savedIds.includes(selectedFood.id)
                          ? "Remove saved food"
                          : "Save food",
                        onPress: () =>
                          setSavedIds((current) =>
                            current.includes(selectedFood.id)
                              ? current.filter((id) => id !== selectedFood.id)
                              : [...current, selectedFood.id],
                          ),
                      },
                      {
                        text: "Report food",
                        onPress: () =>
                          Alert.alert(
                            "Thanks for your report",
                            "We’ll review this food entry.",
                          ),
                      },
                      { text: "Cancel", style: "cancel" },
                    ],
                  )
                }
                className="h-11 w-11 items-center justify-center rounded-full"
              >
                <IconDots color={dark ? "#F7F6FA" : "#151419"} size={21} />
              </Pressable>
            </View>

            <ScrollView
              contentContainerClassName="px-[23px] pt-[23px]"
              contentContainerStyle={{ paddingBottom: 136 + insets.bottom }}
              keyboardShouldPersistTaps="handled"
            >
              <Text className="text-[21px] font-bold leading-[27px] text-foreground">
                {selectedFood.name}
              </Text>
              {selectedFood.estimated ? <Text className="mt-1 text-xs font-medium text-muted-foreground">AI estimate · approximate nutrition per 100 g</Text> : null}
              <View className="mb-[10px] flex-row items-center justify-between">
                <Text className="mt-[3px] flex-1 text-sm text-muted-foreground">
                  {selectedFood.localName || selectedFood.category}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={
                    savedIds.includes(selectedFood.id)
                      ? "Remove saved food"
                      : "Save food"
                  }
                  onPress={() =>
                    setSavedIds((current) =>
                      current.includes(selectedFood.id)
                        ? current.filter((id) => id !== selectedFood.id)
                        : [...current, selectedFood.id],
                    )
                  }
                  className="h-[42px] w-[38px] items-center justify-center"
                >
                  <IconBookmark
                    color={dark ? "#F7F6FA" : "#111013"}
                    fill={
                      savedIds.includes(selectedFood.id)
                        ? dark
                          ? "#F7F6FA"
                          : "#111013"
                        : "transparent"
                    }
                    size={22}
                  />
                </Pressable>
              </View>

              <Text className="text-[15px] font-semibold text-foreground">
                Measurement
              </Text>
              <View className="mb-[22px] mt-[17px] flex-row">
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: true }}
                  className="min-w-[104px] items-center rounded-full bg-primary px-[18px] py-[14px]"
                >
                  <Text className="text-sm font-medium text-primary-foreground">
                    Serving · 100 g
                  </Text>
                </Pressable>
              </View>

              <View className="mb-[39px] flex-row items-center justify-between">
                <Text className="text-[15px] font-semibold text-foreground">
                  Number of Servings
                </Text>
                <View className="h-[42px] min-w-[116px] items-center justify-center rounded-[14px] border border-border px-[14px]">
                  <TextInput
                    accessibilityLabel="Number of servings"
                    keyboardType="decimal-pad"
                    onChangeText={(value) =>
                      setQuantity(value.replace(/[^\d.]/g, ""))
                    }
                    selectTextOnFocus
                    className="min-w-[22px] p-0 text-center text-base font-semibold text-foreground"
                    value={quantity}
                  />
                </View>
              </View>

              <View className="mb-[9px] min-h-[76px] flex-row items-center rounded-[17px] border border-border px-[15px]">
                <View className="h-[43px] w-[31px] items-center justify-center">
                  <IconFlame
                    color={dark ? "#F7F6FA" : "#111013"}
                    fill={dark ? "#F7F6FA" : "#111013"}
                    size={22}
                  />
                </View>
                <View className="ml-3 flex-1">
                  <Text className="text-[11px] text-muted-foreground">
                    Calories
                  </Text>
                  <Text className="mt-px text-[25px] font-bold text-foreground">
                    {amount(selectedFood.calories, multiplier)}
                  </Text>
                </View>
              </View>

              <View className="flex-row justify-between gap-[6px]">
                {(macroPage === 0
                  ? [
                      {
                        label: "Protein",
                        value: selectedFood.protein,
                        color: "protein" as const,
                      },
                      {
                        label: "Carbs",
                        value: selectedFood.carbs,
                        color: "carbs" as const,
                      },
                      {
                        label: "Fats",
                        value: selectedFood.fat,
                        color: "fat" as const,
                      },
                    ]
                  : [
                      {
                        label: "Fiber",
                        value: selectedFood.fiber,
                        color: "fiber" as const,
                      },
                      {
                        label: "Sodium",
                        value:
                          selectedFood.facts?.find(
                            (fact) => fact.label === "Sodium",
                          )?.value ?? 0,
                        color: "fat" as const,
                      },
                      {
                        label: "Potassium",
                        value:
                          selectedFood.facts?.find(
                            (fact) => fact.label === "Potassium",
                          )?.value ?? 0,
                        color: "carbs" as const,
                      },
                    ]
                ).map((item) => (
                  <View
                    key={item.label}
                    className="min-h-[61px] flex-1 justify-center rounded-[14px] border border-border bg-card px-[9px]"
                  >
                    <View className="flex-row items-center gap-[5px]">
                      <View
                        className={`h-2 w-2 rounded-full ${macroColor(item.color)}`}
                      />
                      <Text
                        numberOfLines={1}
                        className="shrink text-[10px] text-muted-foreground"
                      >
                        {item.label}
                      </Text>
                    </View>
                    <Text className="ml-[13px] mt-[3px] text-[15px] font-semibold text-foreground">
                      {amount(item.value, multiplier)}
                      {item.label === "Sodium" || item.label === "Potassium"
                        ? " mg"
                        : "g"}
                    </Text>
                  </View>
                ))}
              </View>
              <View className="mb-[42px] mt-2 flex-row items-center justify-center gap-[7px]">
                {[0, 1].map((page) => (
                  <Pressable
                    key={page}
                    accessibilityRole="button"
                    accessibilityLabel={`Nutrition page ${page + 1}`}
                    onPress={() => setMacroPage(page)}
                    className={`h-2 w-2 rounded-full ${macroPage === page ? "bg-primary" : "bg-border"}`}
                  />
                ))}
              </View>

              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded: factsExpanded }}
                onPress={() => setFactsExpanded((expanded) => !expanded)}
                className="mb-[9px] flex-row items-center justify-between"
              >
                <Text className="text-[15px] font-semibold text-foreground">
                  Other nutrition facts
                </Text>
                <IconChevronDown
                  color={dark ? "#F7F6FA" : "#17151A"}
                  size={19}
                  style={
                    factsExpanded
                      ? { transform: [{ rotate: "180deg" }] }
                      : undefined
                  }
                />
              </Pressable>
              {factsExpanded ? (
                <View className="gap-[7px]">
                  {(selectedFood.facts?.length ?? 0) > 0 ? (
                    selectedFood.facts?.map((fact) => (
                      <View
                        key={fact.label}
                        className="min-h-[42px] flex-row items-center justify-between rounded-[13px] border border-border px-[14px]"
                      >
                        <Text className="text-xs text-muted-foreground">
                          {fact.label}
                        </Text>
                        <Text className="text-sm font-semibold text-foreground">
                          {amount(fact.value, multiplier)}
                          {fact.unit}
                        </Text>
                      </View>
                    ))
                  ) : (
                    <Text className="mt-[15px] text-[11px] leading-4 text-muted-foreground">
                      No additional nutrition values are available for this
                      food.
                    </Text>
                  )}
                </View>
              ) : null}
              <Text className="mt-[15px] text-[11px] leading-4 text-muted-foreground">
                Nutrition values are provided per 100 g by the Nigerian Foods
                dataset.
              </Text>
            </ScrollView>

            <View
              className="absolute bottom-0 left-0 right-0 border-t border-border bg-background px-[27px] pt-[10px]"
              style={{ paddingBottom: Math.max(insets.bottom, 14) }}
            >
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ disabled: saving, busy: saving }}
                disabled={saving}
                onPress={() => void logSelectedFood()}
                className={`min-h-12 items-center justify-center rounded-full bg-primary ${saving ? "opacity-60" : ""}`}
              >
                <Text className="text-[15px] font-semibold text-primary-foreground">
                  {saving ? "Logging…" : "Log"}
                </Text>
              </Pressable>
            </View>
          </View>
        ) : null}
      </Modal>
    </KeyboardAvoidingView>
  );
}
