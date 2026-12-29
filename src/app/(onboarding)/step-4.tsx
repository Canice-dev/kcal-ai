import { router } from "expo-router";
import { useCallback } from "react";
import {
  FlatList,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Text,
  View,
} from "react-native";
import {
  OnboardingFrame,
  OnboardingTitle,
} from "../../components/onboarding/OnboardingFrame";
import { useOnboarding } from "../../components/onboarding/OnboardingContext";

const MIN_AGE = 13;
const MAX_AGE = 100;
const ROW_HEIGHT = 60;
const WHEEL_HEIGHT = 300;
const ages = Array.from({ length: MAX_AGE - MIN_AGE + 1 }, (_, i) => MIN_AGE + i);

function getItemLayout(_: ArrayLike<number> | null | undefined, index: number) {
  return { length: ROW_HEIGHT, offset: ROW_HEIGHT * index, index };
}

export default function AgeScreen() {
  const { age, setAge } = useOnboarding();
  const handleScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const index = Math.max(
        0,
        Math.min(
          ages.length - 1,
          Math.round(event.nativeEvent.contentOffset.y / ROW_HEIGHT),
        ),
      );
      setAge(ages[index]);
    },
    [setAge],
  );

  const renderAge = useCallback(
    ({ item }: { item: number }) => (
      <View className="h-[60px] items-center justify-center">
        <Text
          className={`text-[20px] ${item === age ? "font-semibold text-card-foreground" : "font-medium text-muted-foreground/40"}`}
        >
          {item}
        </Text>
      </View>
    ),
    [age],
  );

  return (
    <OnboardingFrame
      onContinue={() => router.push("/(onboarding)/step-5")}
      progress={4 / 7}
      scrollable={false}
    >
      <OnboardingTitle subtitle="Your age helps us estimate your daily calorie needs.">
        How old are you?
      </OnboardingTitle>

      <View className="mt-12 flex-1 items-center justify-center">
        <View className="relative h-[300px] w-full items-center justify-center">
          <View
            pointerEvents="none"
            className="absolute top-[124px] h-[52px] w-[180px] rounded-[18px] bg-secondary"
          />
          <FlatList
            accessibilityRole="adjustable"
            accessibilityLabel={`Age ${age} years`}
            contentContainerStyle={{
              paddingVertical: (WHEEL_HEIGHT - ROW_HEIGHT) / 2,
            }}
            data={ages}
            decelerationRate="fast"
            getItemLayout={getItemLayout}
            initialNumToRender={9}
            initialScrollIndex={age - MIN_AGE}
            keyExtractor={(item) => String(item)}
            onMomentumScrollEnd={handleScroll}
            onScroll={handleScroll}
            onScrollEndDrag={handleScroll}
            renderItem={renderAge}
            scrollEventThrottle={32}
            showsVerticalScrollIndicator={false}
            snapToInterval={ROW_HEIGHT}
            style={{ height: WHEEL_HEIGHT, width: 180 }}
          />
        </View>
      </View>
    </OnboardingFrame>
  );
}
