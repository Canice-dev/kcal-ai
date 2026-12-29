import { router } from "expo-router";
import { useCallback, useMemo, useRef, useState } from "react";
import {
  FlatList,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Pressable,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import {
  OnboardingFrame,
  OnboardingTitle,
} from "../../components/onboarding/OnboardingFrame";
import { useOnboarding } from "../../components/onboarding/OnboardingContext";

type WeightUnit = "kg" | "lbs";

const TICK_WIDTH = 10;
const KG_MIN = 30;
const KG_MAX = 250;
const KG_STEP = 0.1;
const LB_MIN = 66;
const LB_MAX = 550;
const LB_STEP = 0.2;
const KG_TO_LB = 2.2046226218;

const tickCounts: Record<WeightUnit, number> = {
  kg: Math.round((KG_MAX - KG_MIN) / KG_STEP) + 1,
  lbs: Math.round((LB_MAX - LB_MIN) / LB_STEP) + 1,
};

function getTickValue(unit: WeightUnit, index: number) {
  if (unit === "kg") return KG_MIN + index * KG_STEP;
  return LB_MIN + index * LB_STEP;
}

function getTickIndex(unit: WeightUnit, weightKg: number) {
  const value = unit === "kg" ? weightKg : weightKg * KG_TO_LB;
  const minimum = unit === "kg" ? KG_MIN : LB_MIN;
  const step = unit === "kg" ? KG_STEP : LB_STEP;
  return Math.max(
    0,
    Math.min(tickCounts[unit] - 1, Math.round((value - minimum) / step)),
  );
}

function getTickLayout(_: ArrayLike<number> | null | undefined, index: number) {
  return {
    length: TICK_WIDTH,
    offset: TICK_WIDTH * index,
    index,
  };
}

export default function WeightScreen() {
  const { weightKg, setWeightKg } = useOnboarding();
  const { width } = useWindowDimensions();
  const listRef = useRef<FlatList<number>>(null);
  const hasPositionedRuler = useRef(false);
  const [unit, setUnit] = useState<WeightUnit>("kg");
  const [tickIndex, setTickIndex] = useState(() => getTickIndex("kg", weightKg));
  const [initialTickIndex, setInitialTickIndex] = useState(() =>
    getTickIndex("kg", weightKg),
  );
  const [isRulerReady, setIsRulerReady] = useState(false);
  const [scaleWidth, setScaleWidth] = useState(width - 48);
  const ticks = useMemo(
    () => Array.from({ length: tickCounts[unit] }, (_, index) => index),
    [unit],
  );
  const rulerContentStyle = useMemo(
    () => ({
      paddingHorizontal: Math.max(0, (scaleWidth - TICK_WIDTH) / 2),
    }),
    [scaleWidth],
  );
  const keyExtractor = useCallback(
    (index: number) => `${unit}-${index}`,
    [unit],
  );
  const selectedValue = getTickValue(unit, tickIndex);
  const formattedWeight = selectedValue.toFixed(1);
  const selectedWeightKg = unit === "kg" ? selectedValue : selectedValue / KG_TO_LB;

  const changeUnit = (nextUnit: WeightUnit) => {
    if (nextUnit === unit) return;
    const currentWeightKg =
      unit === "kg" ? selectedValue : selectedValue / KG_TO_LB;
    const nextIndex = getTickIndex(nextUnit, currentWeightKg);
    hasPositionedRuler.current = false;
    setIsRulerReady(false);
    setUnit(nextUnit);
    setTickIndex(nextIndex);
    setInitialTickIndex(nextIndex);
  };

  const handleScrollEnd = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const nextIndex = Math.round(
        event.nativeEvent.contentOffset.x / TICK_WIDTH,
      );
      setTickIndex(Math.max(0, Math.min(tickCounts[unit] - 1, nextIndex)));
    },
    [unit],
  );

  const handleScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const nextIndex = Math.round(
        event.nativeEvent.contentOffset.x / TICK_WIDTH,
      );
      setTickIndex((currentIndex) =>
        currentIndex === nextIndex
          ? currentIndex
          : Math.max(0, Math.min(tickCounts[unit] - 1, nextIndex)),
      );
    },
    [unit],
  );

  const positionRuler = useCallback(() => {
    if (hasPositionedRuler.current) return;
    hasPositionedRuler.current = true;
    listRef.current?.scrollToOffset({
      offset: initialTickIndex * TICK_WIDTH,
      animated: false,
    });
    requestAnimationFrame(() => setIsRulerReady(true));
  }, [initialTickIndex]);

  const renderTick = useCallback(
    ({ item }: { item: number }) => {
      const majorEvery = unit === "kg" ? 10 : 5;
      const halfEvery = unit === "kg" ? 5 : 2;
      const isMajor = item % majorEvery === 0;
      const isHalf = item % halfEvery === 0;

      return (
        <View className="h-[96px] w-[10px] items-center justify-end">
          <View
            className={`w-[2px] rounded-t-full ${isMajor ? "h-[52px] bg-foreground" : isHalf ? "h-[36px] bg-muted-foreground" : "h-[26px] bg-muted-foreground/70"}`}
          />
        </View>
      );
    },
    [unit],
  );

  return (
    <OnboardingFrame
      onContinue={() => {
        setWeightKg(selectedWeightKg);
        router.push("/(onboarding)/step-3");
      }}
      progress={2 / 7}
    >
      <OnboardingTitle subtitle="This will be used to calculate your daily nutrition goals.">
        What is your weight?
      </OnboardingTitle>

      <View className="mt-12 items-center">
        <View
          accessibilityRole="radiogroup"
          accessibilityLabel="Weight unit"
          className="h-[50px] w-[240px] flex-row rounded-full bg-secondary p-1.5"
        >
          {(["kg", "lbs"] as const).map((option) => {
            const isSelected = unit === option;
            return (
              <Pressable
                key={option}
                accessibilityRole="radio"
                accessibilityState={{ selected: isSelected }}
                onPress={() => changeUnit(option)}
                className={`flex-1 items-center justify-center rounded-full ${isSelected ? "bg-card" : ""}`}
              >
                <Text
                  className={`text-[20px] font-semibold ${isSelected ? "text-card-foreground" : "text-muted-foreground"}`}
                >
                  {option}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View className="mt-12 flex-1 justify-center pb-10">
        <Text className="text-center text-[19px] text-muted-foreground">
          Current Weight
        </Text>
        <View
          accessibilityRole="adjustable"
          accessibilityLabel={`Current weight ${formattedWeight} ${unit}`}
          className="mt-2 flex-row items-baseline justify-center"
        >
          <Text className="text-[54px] font-bold tracking-[-2px] text-foreground">
            {formattedWeight}
          </Text>
          <Text className="ml-2 text-[25px] font-semibold text-foreground">
            {unit}
          </Text>
        </View>

        <View
          className="mt-10 h-[96px] w-full justify-center overflow-hidden"
          onLayout={(event) => setScaleWidth(event.nativeEvent.layout.width)}
        >
          <FlatList
            ref={listRef}
            accessibilityElementsHidden
            data={ticks}
            decelerationRate="fast"
            getItemLayout={getTickLayout}
            horizontal
            key={unit}
            onContentSizeChange={positionRuler}
            onMomentumScrollEnd={handleScrollEnd}
            onScrollEndDrag={handleScrollEnd}
            onScroll={handleScroll}
            scrollEventThrottle={32}
            style={{ opacity: isRulerReady ? 1 : 0 }}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={rulerContentStyle}
            keyExtractor={keyExtractor}
            renderItem={renderTick}
          />
          <View
            pointerEvents="none"
            className="absolute left-1/2 top-0 h-[96px] w-1 -translate-x-1/2 rounded-t-full bg-foreground"
          />
        </View>
      </View>
    </OnboardingFrame>
  );
}

