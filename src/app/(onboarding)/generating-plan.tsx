import { IconCircleCheckFilled, IconHandFinger, IconHeartFilled } from "@tabler/icons-react-native";
import { router } from "expo-router";
import { Text, View, useWindowDimensions } from "react-native";
import Svg, { Circle, Defs, LinearGradient, Stop } from "react-native-svg";
import { OnboardingFrame } from "../../components/onboarding/OnboardingFrame";

function PlanIllustration({ size }: { size: number }) {
  const center = size / 2;
  const radius = size * 0.4;

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}
    >
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ position: "absolute" }}>
        <Defs>
          <LinearGradient id="plan-ring" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#f2d2df" />
            <Stop offset="1" stopColor="#d9e7fb" />
          </LinearGradient>
        </Defs>
        <Circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke="url(#plan-ring)"
          strokeWidth={size * 0.12}
        />
        {Array.from({ length: 10 }, (_, index) => {
          const angle = (index * 36 - 90) * (Math.PI / 180);
          const x = center + Math.cos(angle) * size * 0.31;
          const y = center + Math.sin(angle) * size * 0.31;
          return <Circle key={index} cx={x} cy={y} r={size * 0.009} fill="#211c25" />;
        })}
      </Svg>
      <View className="items-center justify-center">
        <IconHeartFilled
          color="#e66b7b"
          size={size * 0.09}
          style={{ marginBottom: -size * 0.015 }}
        />
        <IconHandFinger color="#211c25" size={size * 0.34} strokeWidth={1.2} />
      </View>
    </View>
  );
}

export default function GeneratingPlanScreen() {
  const { width, height } = useWindowDimensions();
  const illustrationSize = Math.min(width - 72, height * 0.42, 340);

  return (
    <OnboardingFrame
      onContinue={() => router.push("/(onboarding)/step-7")}
      progress={6.8 / 7}
    >
      <View className="flex-1 items-center justify-center pb-8">
        <PlanIllustration size={illustrationSize} />

        <View className="mt-7 flex-row items-center">
          <IconCircleCheckFilled color="#e99b69" size={36} />
          <Text className="ml-3 text-[26px] font-medium text-foreground">
            All done!
          </Text>
        </View>

        <Text className="mt-8 px-1 text-center text-[38px] font-bold leading-[44px] tracking-[-1px] text-foreground">
          Time to generate your custom plan!
        </Text>
      </View>
    </OnboardingFrame>
  );
}
