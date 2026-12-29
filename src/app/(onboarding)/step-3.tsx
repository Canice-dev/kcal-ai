import { router } from "expo-router";
import { useCallback, useState } from "react";
import {
  FlatList,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Pressable,
  Text,
  View,
} from "react-native";
import {
  OnboardingFrame,
  OnboardingTitle,
} from "../../components/onboarding/OnboardingFrame";
import { useOnboarding } from "../../components/onboarding/OnboardingContext";

type HeightUnit = "ft, in" | "cm";

const ROW_HEIGHT = 60;
const WHEEL_HEIGHT = 300;
const FEET_MIN = 3;
const FEET_MAX = 7;
const CM_MIN = 100;
const CM_MAX = 230;
const INCHES_PER_FOOT = 12;
const INCH_TO_CM = 2.54;

const feetValues = Array.from(
  { length: FEET_MAX - FEET_MIN + 1 },
  (_, index) => FEET_MIN + index,
);
const inchValues = Array.from({ length: INCHES_PER_FOOT }, (_, index) => index);
const cmValues = Array.from(
  { length: CM_MAX - CM_MIN + 1 },
  (_, index) => CM_MIN + index,
);

function getItemLayout(_: ArrayLike<number> | null | undefined, index: number) {
  return {
    length: ROW_HEIGHT,
    offset: ROW_HEIGHT * index,
    index,
  };
}

function WheelColumn({
  accessibilityLabel,
  data,
  initialIndex,
  onIndexChange,
  selectedIndex,
  width,
  formatValue,
}: {
  accessibilityLabel: string;
  data: number[];
  initialIndex: number;
  onIndexChange: (index: number) => void;
  selectedIndex: number;
  width: number;
  formatValue: (value: number) => string;
}) {
  const keyExtractor = useCallback((value: number) => String(value), []);

  const handleScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      onIndexChange(
        Math.max(
          0,
          Math.min(
            data.length - 1,
            Math.round(event.nativeEvent.contentOffset.y / ROW_HEIGHT),
          ),
        ),
      );
    },
    [data.length, onIndexChange],
  );

  const renderItem = useCallback(
    ({ item, index }: { item: number; index: number }) => (
      <View className="h-[60px] items-center justify-center">
        <Text
          className={`text-[18px] ${index === selectedIndex ? "font-semibold text-card-foreground" : "font-medium text-muted-foreground/40"}`}
        >
          {formatValue(item)}
        </Text>
      </View>
    ),
    [formatValue, selectedIndex],
  );

  return (
    <FlatList
      accessibilityRole="adjustable"
      accessibilityLabel={accessibilityLabel}
      contentContainerStyle={{ paddingVertical: (WHEEL_HEIGHT - ROW_HEIGHT) / 2 }}
      data={data}
      decelerationRate="fast"
      getItemLayout={getItemLayout}
      initialNumToRender={7}
      initialScrollIndex={initialIndex}
      keyExtractor={keyExtractor}
      onMomentumScrollEnd={handleScroll}
      onScroll={handleScroll}
      onScrollEndDrag={handleScroll}
      renderItem={renderItem}
      scrollEventThrottle={32}
      showsVerticalScrollIndicator={false}
      snapToInterval={ROW_HEIGHT}
      style={{ height: WHEEL_HEIGHT, width }}
    />
  );
}

export default function HeightScreen() {
  const { heightCm, setHeightCm } = useOnboarding();
  const initialTotalInches = Math.round(heightCm / INCH_TO_CM);
  const [unit, setUnit] = useState<HeightUnit>("ft, in");
  const [feet, setFeet] = useState(Math.floor(initialTotalInches / 12));
  const [inches, setInches] = useState(initialTotalInches % 12);
  const [centimeters, setCentimeters] = useState(Math.round(heightCm));
  const [initialFeet, setInitialFeet] = useState(Math.floor(initialTotalInches / 12));
  const [initialInches, setInitialInches] = useState(initialTotalInches % 12);
  const [initialCentimeters, setInitialCentimeters] = useState(Math.round(heightCm));
  const totalInches = feet * INCHES_PER_FOOT + inches;

  const handleFeetIndexChange = useCallback((index: number) => {
    setFeet(FEET_MIN + index);
  }, []);

  const handleInchesIndexChange = useCallback((index: number) => {
    setInches(index);
  }, []);

  const handleCentimetersIndexChange = useCallback((index: number) => {
    setCentimeters(CM_MIN + index);
  }, []);

  const changeUnit = (nextUnit: HeightUnit) => {
    if (nextUnit === unit) return;

    if (nextUnit === "cm") {
      const nextCentimeters = Math.max(
        CM_MIN,
        Math.min(CM_MAX, Math.round(totalInches * INCH_TO_CM)),
      );
      setCentimeters(nextCentimeters);
      setInitialCentimeters(nextCentimeters);
    } else {
      const convertedInches = Math.max(
        FEET_MIN * INCHES_PER_FOOT,
        Math.min(
          FEET_MAX * INCHES_PER_FOOT + (INCHES_PER_FOOT - 1),
          Math.round(centimeters / INCH_TO_CM),
        ),
      );
      const nextFeet = Math.floor(convertedInches / INCHES_PER_FOOT);
      const nextInches = convertedInches % INCHES_PER_FOOT;
      setFeet(nextFeet);
      setInches(nextInches);
      setInitialFeet(nextFeet);
      setInitialInches(nextInches);
    }

    setUnit(nextUnit);
  };

  return (
    <OnboardingFrame
      onContinue={() => {
        setHeightCm(unit === "cm" ? centimeters : totalInches * INCH_TO_CM);
        router.push("/(onboarding)/step-4");
      }}
      progress={3 / 7}
      scrollable={false}
    >
      <OnboardingTitle subtitle="This will be used to calculate your daily nutrition goals.">
        What is your height?
      </OnboardingTitle>

      <View className="mt-8 items-center">
        <View
          accessibilityRole="radiogroup"
          accessibilityLabel="Height unit"
          className="h-[50px] w-[240px] flex-row rounded-full bg-secondary p-1.5"
        >
          {(["ft, in", "cm"] as const).map((option) => {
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
                  className={`text-[18px] font-semibold ${isSelected ? "text-card-foreground" : "text-muted-foreground"}`}
                >
                  {option}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View className="mt-8 flex-1 items-center justify-center pb-2">
        <View className="relative h-[300px] w-full flex-row items-center justify-center gap-3">
          <View
            pointerEvents="none"
            className="absolute top-[124px] z-0 flex-row items-center justify-center gap-3"
          >
            {unit === "cm" ? (
              <View className="h-[52px] w-[160px] rounded-[18px] bg-secondary" />
            ) : (
              <>
                <View className="h-[52px] w-[116px] rounded-[18px] bg-secondary" />
                <View className="h-[52px] w-[116px] rounded-[18px] bg-secondary" />
              </>
            )}
          </View>

          {unit === "cm" ? (
            <WheelColumn
              accessibilityLabel={`Height ${centimeters} centimeters`}
              data={cmValues}
              initialIndex={initialCentimeters - CM_MIN}
              onIndexChange={handleCentimetersIndexChange}
              selectedIndex={centimeters - CM_MIN}
              width={160}
              formatValue={(value) => `${value} cm`}
            />
          ) : (
            <>
              <WheelColumn
                accessibilityLabel={`Height ${feet} feet`}
                data={feetValues}
                initialIndex={initialFeet - FEET_MIN}
                onIndexChange={handleFeetIndexChange}
                selectedIndex={feet - FEET_MIN}
                width={116}
                formatValue={(value) => `${value} ft`}
              />
              <WheelColumn
                accessibilityLabel={`Height ${inches} inches`}
                data={inchValues}
                initialIndex={initialInches}
                onIndexChange={handleInchesIndexChange}
                selectedIndex={inches}
                width={116}
                formatValue={(value) => `${value} in`}
              />
            </>
          )}
        </View>
      </View>
    </OnboardingFrame>
  );
}
