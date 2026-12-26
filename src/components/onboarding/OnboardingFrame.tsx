import { IconArrowLeft } from "@tabler/icons-react-native";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useColorScheme } from "nativewind";
import type { ReactNode } from "react";
import {
  Pressable,
  ScrollView,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";

type OnboardingFrameProps = {
  children: ReactNode;
  onContinue: () => void;
  progress: number;
  continueDisabled?: boolean;
  scrollable?: boolean;
};

export function OnboardingFrame({
  children,
  onContinue,
  progress,
  continueDisabled = false,
  scrollable = true,
}: OnboardingFrameProps) {
  const { colorScheme } = useColorScheme();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const isDark = colorScheme === "dark";
  const safeProgress = Math.max(0, Math.min(progress, 1));
  const totalSteps = 5;
  const completedSteps = Math.round(safeProgress * totalSteps);
  const content = (
    <>
      <View className="flex-row items-center gap-4">
        <Pressable
          accessibilityLabel="Go back"
          accessibilityRole="button"
          className="h-12 w-12 items-center justify-center rounded-full bg-secondary"
          onPress={() => router.back()}
        >
          <IconArrowLeft
            className="text-foreground"
            size={24}
            strokeWidth={2.2}
          />
        </Pressable>

        <View
          accessibilityLabel={`Onboarding progress ${Math.round(safeProgress * 100)} percent`}
          accessibilityRole="progressbar"
          className="h-[5px] flex-1 flex-row gap-2"
        >
          {Array.from({ length: totalSteps }, (_, index) => (
            <View
              key={index}
              className={`h-full flex-1 rounded-full ${index < completedSteps ? "bg-foreground" : "bg-border"}`}
            />
          ))}
        </View>
      </View>

      <View
        className="mt-7 flex-1"
        style={{
          maxWidth: 560,
          width: "100%",
          alignSelf: "center",
        }}
      >
        {children}
      </View>
    </>
  );

  return (
    <SafeAreaView className="flex-1 bg-background" edges={["top"]}>
      <StatusBar style={isDark ? "light" : "dark"} />
      {scrollable ? (
        <ScrollView
          contentContainerStyle={{
            flexGrow: 1,
            paddingHorizontal: 24,
            paddingTop: 16,
            paddingBottom: 20,
          }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {content}
        </ScrollView>
      ) : (
        <View className="flex-1 px-6 pb-5 pt-4">{content}</View>
      )}

      <View
        className="border-t border-border bg-background px-6 pt-4"
        style={{
          paddingBottom: Math.max(insets.bottom, 20),
          shadowColor: "#000000",
          shadowOffset: { width: 0, height: -5 },
          shadowOpacity: isDark ? 0.12 : 0.045,
          shadowRadius: 12,
          elevation: 8,
        }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: continueDisabled }}
          onPress={onContinue}
          disabled={continueDisabled}
          className="min-h-[46px] items-center justify-center rounded-full bg-primary active:opacity-80 disabled:opacity-40"
          style={{
            elevation: 2,
            maxWidth: 620,
            width: "100%",
            alignSelf: "center",
          }}
        >
          <Text
            className="font-semibold text-primary-foreground"
            style={{
              fontSize: width < 360 ? 18 : 20,
            }}
          >
            Continue
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

export function OnboardingTitle({
  children,
  subtitle,
}: {
  children: ReactNode;
  subtitle: string;
}) {
  const { width } = useWindowDimensions();

  return (
    <View>
      <Text
        className="font-bold tracking-[-1px] text-foreground"
        style={{
          fontSize: width < 360 ? 32 : 36,
          lineHeight: width < 360 ? 38 : 42,
        }}
      >
        {children}
      </Text>
      <Text
        className="mt-3 text-muted-foreground"
        style={{
          fontSize: width < 360 ? 17 : 19,
          lineHeight: width < 360 ? 24 : 27,
        }}
      >
        {subtitle}
      </Text>
    </View>
  );
}
