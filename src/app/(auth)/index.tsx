import {
  IconArrowLeft,
  IconBrandAppleFilled,
  IconMail,
} from "@tabler/icons-react-native";
import { Image } from "expo-image";
import { router, useLocalSearchParams, type Href } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useColorScheme } from "nativewind";
import {
  Alert,
  Platform,
  Pressable,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function AuthIndexScreen() {
  const params = useLocalSearchParams<{ sessionId?: string | string[] }>();
  const sessionId = Array.isArray(params.sessionId)
    ? params.sessionId[0]
    : params.sessionId;
  const { colorScheme } = useColorScheme();
  const { width } = useWindowDimensions();
  const foreground = colorScheme === "dark" ? "#F7F6FA" : "#1E1A22";
  const pageBackground = colorScheme === "dark" ? "#111013" : "#FFFFFF";
  const appleButtonColor = colorScheme === "dark" ? "#FFFFFF" : "#111013";
  const appleForegroundColor = colorScheme === "dark" ? "#111013" : "#FFFFFF";
  const showComingSoon = (provider: "Google" | "Apple") => {
    Alert.alert(
      `${provider} sign-in coming soon`,
      "For now, continue with email.",
    );
  };

  return (
    <SafeAreaView
      className="flex-1"
      edges={["top", "bottom"]}
      style={{ backgroundColor: pageBackground }}
    >
      <StatusBar style={colorScheme === "dark" ? "light" : "dark"} />
      <View className="flex-1 px-5 pt-4" style={{ paddingBottom: 116 }}>
        <Pressable
          accessibilityLabel="Go back"
          accessibilityRole="button"
          onPress={() => router.back()}
          className="h-12 w-12 items-center justify-center rounded-full bg-secondary active:opacity-70"
        >
          <IconArrowLeft color={foreground} />
        </Pressable>

        <Text
          className="font-bold tracking-[-1.2px] text-foreground"
          style={{ fontSize: width < 390 ? 36 : 40, marginTop: 58 }}
        >
          Continue to your plan
        </Text>

        <View className="mt-auto gap-5">
          <Pressable
            accessibilityRole="button"
            onPress={() => showComingSoon("Google")}
            className="min-h-[53px] flex-row items-center justify-center gap-4 rounded-full border border-border active:bg-secondary"
          >
            <Image
              source={require("../../../assets/images/google-g.svg")}
              contentFit="contain"
              accessibilityLabel="Google"
              style={{ width: 24, height: 24 }}
            />
            <Text className="text-[17px] font-medium text-card-foreground">
              Continue with Google
            </Text>
          </Pressable>

          {Platform.OS !== "android" && (
            <Pressable
              accessibilityRole="button"
              onPress={() => showComingSoon("Apple")}
              className="min-h-[53px] flex-row items-center justify-center gap-4 rounded-full active:opacity-80"
              style={{ backgroundColor: appleButtonColor }}
            >
              <IconBrandAppleFilled size={28} color={appleForegroundColor} />
              <Text
                className="text-[17px] font-medium"
                style={{ color: appleForegroundColor }}
              >
                Continue with Apple
              </Text>
            </Pressable>
          )}

          <Pressable
            accessibilityRole="button"
            onPress={() =>
              router.push({
                pathname: "/(auth)/email-sign-up",
                params: sessionId ? { sessionId } : {},
              } as Href)
            }
            className="min-h-[53px] flex-row items-center justify-center gap-4 rounded-full border border-border active:bg-secondary"
          >
            <IconMail size={28} color={foreground} />
            <Text className="text-[17px] font-medium text-card-foreground">
              Continue with Email
            </Text>
          </Pressable>

          <Text className="px-8 pt-6 text-center text-[14px] leading-6 text-card-foreground">
            By continuing, you agree to Kcal AI&apos;s{" "}
            <Text className="text-[14px] font-bold text-foreground">
              Terms and Conditions
            </Text>{" "}
            and{" "}
            <Text className="text-[14px] font-bold text-foreground">
              Privacy Policy
            </Text>
          </Text>
        </View>
      </View>
    </SafeAreaView>
  );
}
