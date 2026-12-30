import {
  IconArrowLeft,
  IconBookmark,
  IconChevronDown,
  IconDots,
  IconFlame,
  IconPlus,
  IconSparkles,
  IconX,
} from "@tabler/icons-react-native";
import { router } from "expo-router";
import { useEffect, useMemo, useState } from "react";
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
};

type FoodTab = "All" | "My foods" | "My meals" | "Saved foods";

const FOOD_TABS: FoodTab[] = ["All", "My foods", "My meals", "Saved foods"];

function amount(value: number, multiplier: number) {
  const scaled = value * multiplier;
  return Number.isInteger(scaled) ? String(scaled) : scaled.toFixed(1);
}

export default function FoodsScreen() {
  const insets = useSafeAreaInsets();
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

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      className="flex-1 bg-white"
    >
      <StatusBar barStyle="dark-content" />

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
                className="h-11 w-11 items-center justify-center rounded-full bg-[#f0f0f1]"
              >
                <IconArrowLeft color="#17171B" size={20} />
              </Pressable>
              <Text className="text-[15px] font-semibold text-[#17171b]">
                Log Food
              </Text>
              <View className="h-11 w-11" />
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerClassName="min-h-[39px] items-stretch gap-[23px] border-b border-[#ededf0] px-[21px]"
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
                    className={`pb-2 text-sm ${activeTab === tab ? "font-semibold text-[#17171b]" : "text-[#929198]"}`}
                  >
                    {tab}
                  </Text>
                  {activeTab === tab ? (
                    <View className="h-0.5 w-[19px] rounded-full bg-[#17171b]" />
                  ) : null}
                </Pressable>
              ))}
            </ScrollView>

            <View className="mx-5 mt-3">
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
                  <IconX color="#77747D" size={19} />
                </Pressable>
              ) : null}
            </View>

            <Text className="mx-[21px] mb-2 mt-[15px] text-sm font-semibold text-[#17171b]">
              {activeTab === "All" ? "Select from database" : activeTab}
            </Text>
          </View>
        }
        renderItem={({ item: food }) => (
          <View className="min-h-[67px] flex-row items-center rounded-[17px] bg-[#f8f8fa] pl-4 pr-[11px]">
            <Pressable
              accessibilityRole="button"
              onPress={() => openFood(food)}
              className="min-h-[62px] flex-1 justify-center py-[9px] active:opacity-65"
            >
              <Text
                numberOfLines={1}
                className="text-[13px] font-semibold text-[#17171b]"
              >
                {food.name}
              </Text>
              <View className="mt-[5px] flex-row items-center gap-[6px]">
                <IconFlame color="#8D8B93" size={16} strokeWidth={2} />
                <Text numberOfLines={1} className="text-xs text-[#85838b]">
                  {Math.round(food.calories)} cal · 100 g
                </Text>
              </View>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Add ${food.name}`}
              onPress={() => openFood(food)}
              className="h-[42px] w-[42px] items-center justify-center"
            >
              <IconPlus color="#111013" size={20} strokeWidth={1.8} />
            </Pressable>
          </View>
        )}
        ListEmptyComponent={
          loading ? (
            <View className="flex-row items-center gap-[9px] p-[22px]">
              <ActivityIndicator color="#19171D" size="small" />
              <Text className="mt-[5px] text-[13px] leading-[19px] text-center text-[#77747d]">
                Loading foods…
              </Text>
            </View>
          ) : error ? (
            <View className="items-center justify-center px-7 py-6">
              <Text className="text-base font-semibold text-[#17151a]">
                Couldn’t load foods
              </Text>
              <Text className="mt-[5px] text-center text-[13px] leading-[19px] text-[#77747d]">
                {error}
              </Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => router.replace("/foods")}
                className="mt-[15px] rounded-full bg-[#17151a] px-[22px] py-[10px]"
              >
                <Text className="text-[13px] font-semibold text-white">
                  Try again
                </Text>
              </Pressable>
            </View>
          ) : (
            <View className="items-center justify-center px-7 py-6">
              <Text className="text-base font-semibold text-[#17151a]">
                {activeTab === "All"
                  ? "No foods found"
                  : `No ${activeTab.toLowerCase()} yet`}
              </Text>
              <Text className="mt-[5px] text-center text-[13px] leading-[19px] text-[#77747d]">
                {activeTab === "All"
                  ? "Try another name or a local food name."
                  : "Foods you save will show up here."}
              </Text>
            </View>
          )
        }
      />

      <View
        className="border-t border-[#f3f2f4] bg-white px-5 pt-[10px]"
        style={{ paddingBottom: Math.max(insets.bottom, 10) }}
      >
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            Keyboard.dismiss();
            if (filteredFoods.length > 0) openFood(filteredFoods[0]);
            else
              Alert.alert(
                "No matching foods",
                "Try a different description or choose a food from the database.",
              );
          }}
          className="h-12 w-full items-center justify-center rounded-full border border-[#d9d8dc] active:opacity-65"
        >
          <View className="flex-row items-center justify-center gap-[9px]">
            <IconSparkles color="#17151A" size={18} strokeWidth={1.8} />
            <Text className="text-sm font-medium text-[#17171b]">
              Generate results using AI
            </Text>
          </View>
        </Pressable>
      </View>

      <Modal
        animationType="slide"
        onRequestClose={() => setSelectedFood(null)}
        presentationStyle="pageSheet"
        visible={selectedFood !== null}
      >
        {selectedFood ? (
          <View className="flex-1 bg-white">
            <View
              className="flex-row items-center justify-between border-b border-[#f0eef3] px-[18px] pb-3"
              style={{ paddingTop: insets.top + 10 }}
            >
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close food details"
                onPress={() => setSelectedFood(null)}
                className="h-11 w-11 items-center justify-center rounded-full bg-[#f0f0f1]"
              >
                <IconArrowLeft color="#151419" size={22} />
              </Pressable>
              <Text className="text-base font-semibold text-[#17151a]">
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
                <IconDots color="#151419" size={21} />
              </Pressable>
            </View>

            <ScrollView
              contentContainerClassName="px-[23px] pt-[23px]"
              contentContainerStyle={{ paddingBottom: 136 + insets.bottom }}
              keyboardShouldPersistTaps="handled"
            >
              <Text className="text-[21px] font-bold leading-[27px] text-[#111013]">
                {selectedFood.name}
              </Text>
              <View className="mb-[10px] flex-row items-center justify-between">
                <Text className="mt-[3px] flex-1 text-sm text-[#8a8790]">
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
                    color="#111013"
                    fill={
                      savedIds.includes(selectedFood.id)
                        ? "#111013"
                        : "transparent"
                    }
                    size={22}
                  />
                </Pressable>
              </View>

              <Text className="text-[15px] font-semibold text-[#201e24]">
                Measurement
              </Text>
              <View className="mb-[22px] mt-[17px] flex-row">
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: true }}
                  className="min-w-[104px] items-center rounded-full bg-[#1b191f] px-[18px] py-[14px]"
                >
                  <Text className="text-sm font-medium text-white">
                    Serving · 100 g
                  </Text>
                </Pressable>
              </View>

              <View className="mb-[39px] flex-row items-center justify-between">
                <Text className="text-[15px] font-semibold text-[#201e24]">
                  Number of Servings
                </Text>
                <View className="h-[42px] min-w-[116px] items-center justify-center rounded-[14px] border border-[#e5e4e8] px-[14px]">
                  <TextInput
                    accessibilityLabel="Number of servings"
                    keyboardType="decimal-pad"
                    onChangeText={(value) =>
                      setQuantity(value.replace(/[^\d.]/g, ""))
                    }
                    selectTextOnFocus
                    className="min-w-[22px] p-0 text-center text-base font-semibold text-[#17151a]"
                    value={quantity}
                  />
                </View>
              </View>

              <View className="mb-[9px] min-h-[76px] flex-row items-center rounded-[17px] border border-[#eceaf0] px-[15px]">
                <View className="h-[43px] w-[31px] items-center justify-center">
                  <IconFlame color="#111013" fill="#111013" size={22} />
                </View>
                <View className="ml-3 flex-1">
                  <Text className="text-[11px] text-[#8a8790]">Calories</Text>
                  <Text className="mt-px text-[25px] font-bold text-[#111013]">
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
                        color: "#DE6969",
                      },
                      {
                        label: "Carbs",
                        value: selectedFood.carbs,
                        color: "#DE9A69",
                      },
                      {
                        label: "Fats",
                        value: selectedFood.fat,
                        color: "#6998DE",
                      },
                    ]
                  : [
                      {
                        label: "Fiber",
                        value: selectedFood.fiber,
                        color: "#77A678",
                      },
                      {
                        label: "Sodium",
                        value:
                          selectedFood.facts?.find(
                            (fact) => fact.label === "Sodium",
                          )?.value ?? 0,
                        color: "#6998DE",
                      },
                      {
                        label: "Potassium",
                        value:
                          selectedFood.facts?.find(
                            (fact) => fact.label === "Potassium",
                          )?.value ?? 0,
                        color: "#DE9A69",
                      },
                    ]
                ).map((item) => (
                  <View
                    key={item.label}
                    className="min-h-[61px] flex-1 justify-center rounded-[14px] border border-[#eceaf0] bg-white px-[9px]"
                  >
                    <View className="flex-row items-center gap-[5px]">
                      <View
                        className={`h-2 w-2 rounded-full ${item.color === "#DE6969" ? "bg-[#de6969]" : item.color === "#DE9A69" ? "bg-[#de9a69]" : item.color === "#77A678" ? "bg-[#77a678]" : "bg-[#6998de]"}`}
                      />
                      <Text
                        numberOfLines={1}
                        className="shrink text-[10px] text-[#8a8790]"
                      >
                        {item.label}
                      </Text>
                    </View>
                    <Text className="ml-[13px] mt-[3px] text-[15px] font-semibold text-[#17151a]">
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
                    className={`h-2 w-2 rounded-full ${macroPage === page ? "bg-[#111013]" : "bg-[#d8d7dc]"}`}
                  />
                ))}
              </View>

              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded: factsExpanded }}
                onPress={() => setFactsExpanded((expanded) => !expanded)}
                className="mb-[9px] flex-row items-center justify-between"
              >
                <Text className="text-[15px] font-semibold text-[#17151a]">
                  Other nutrition facts
                </Text>
                <IconChevronDown
                  color="#17151A"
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
                        className="min-h-[42px] flex-row items-center justify-between rounded-[13px] border border-[#eceaf0] px-[14px]"
                      >
                        <Text className="text-xs text-[#46434b]">
                          {fact.label}
                        </Text>
                        <Text className="text-sm font-semibold text-[#17151a]">
                          {amount(fact.value, multiplier)}
                          {fact.unit}
                        </Text>
                      </View>
                    ))
                  ) : (
                    <Text className="mt-[15px] text-[11px] leading-4 text-[#99969f]">
                      No additional nutrition values are available for this
                      food.
                    </Text>
                  )}
                </View>
              ) : null}
              <Text className="mt-[15px] text-[11px] leading-4 text-[#99969f]">
                Nutrition values are provided per 100 g by the Nigerian Foods
                dataset.
              </Text>
            </ScrollView>

            <View
              className="absolute bottom-0 left-0 right-0 border-t border-[#f0eef3] bg-white px-[27px] pt-[10px]"
              style={{ paddingBottom: Math.max(insets.bottom, 14) }}
            >
              <Pressable
                accessibilityRole="button"
                onPress={() => setSelectedFood(null)}
                className="min-h-12 items-center justify-center rounded-full bg-[#19171d]"
              >
                <Text className="text-[15px] font-semibold text-white">
                  Log
                </Text>
              </Pressable>
            </View>
          </View>
        ) : null}
      </Modal>
    </KeyboardAvoidingView>
  );
}
