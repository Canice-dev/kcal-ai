import { useSSO } from "@clerk/expo";
import type { OAuthStrategy } from "@clerk/expo/types";
import {
  IconArrowLeft,
  IconBrandAppleFilled,
  IconMail,
} from "@tabler/icons-react-native";
import { Image } from "expo-image";
import * as AuthSession from "expo-auth-session";
import * as WebBrowser from "expo-web-browser";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useColorScheme } from "nativewind";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

WebBrowser.maybeCompleteAuthSession();

export default function AuthIndexScreen() {
  const { startSSOFlow } = useSSO();
  const { colorScheme } = useColorScheme();
  const { width } = useWindowDimensions();
  const [pendingProvider, setPendingProvider] = useState<OAuthStrategy | null>(
    null,
  );
  const foreground = colorScheme === "dark" ? "#F7F6FA" : "#1E1A22";
  const pageBackground = colorScheme === "dark" ? "#111013" : "#FFFFFF";
  const appleButtonColor = colorScheme === "dark" ? "#FFFFFF" : "#111013";
  const appleForegroundColor = colorScheme === "dark" ? "#111013" : "#FFFFFF";

  useEffect(() => {
    if (Platform.OS !== "android") return;
    void WebBrowser.warmUpAsync();
    return () => {
      void WebBrowser.coolDownAsync();
    };
  }, []);

  const signInWith = async (strategy: OAuthStrategy) => {
    setPendingProvider(strategy);
    try {
      const { createdSessionId, setActive } = await startSSOFlow({
        strategy,
        ...(Platform.OS === "web"
          ? {}
          : {
              redirectUrl: AuthSession.makeRedirectUri({ scheme: "kcalai" }),
            }),
      });

      if (!createdSessionId || !setActive) {
        Alert.alert(
          "Sign-in incomplete",
          "Clerk requires another sign-in step. Check the required sign-up fields or try email sign-in.",
        );
        return;
      }

      await setActive({ session: createdSessionId });
      router.replace("/home");
    } catch (cause) {
      Alert.alert(
        "Sign-in failed",
        cause instanceof Error
          ? cause.message
          : "Please try again in a moment.",
      );
    } finally {
      setPendingProvider(null);
    }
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
          Create an account
        </Text>

        <View className="mt-auto gap-5">
          <Pressable
            accessibilityRole="button"
            onPress={() => signInWith("oauth_google")}
            disabled={pendingProvider !== null}
            className="min-h-[53px] flex-row items-center justify-center gap-4 rounded-full border border-border active:bg-secondary"
          >
            {pendingProvider === "oauth_google" ? (
              <ActivityIndicator size="small" color={foreground} />
            ) : (
              <>
                <Image
                  source={require("../../../assets/images/google-g.svg")}
                  contentFit="contain"
                  accessibilityLabel="Google"
                  style={{ width: 24, height: 24 }}
                />
                <Text className="text-[17px] font-medium text-card-foreground">
                  Sign up with Google
                </Text>
              </>
            )}
          </Pressable>

          {Platform.OS !== "android" && (
            <Pressable
              accessibilityRole="button"
              onPress={() => signInWith("oauth_apple")}
              disabled={pendingProvider !== null}
              className="min-h-[53px] flex-row items-center justify-center gap-4 rounded-full active:opacity-80"
              style={{ backgroundColor: appleButtonColor }}
            >
              <IconBrandAppleFilled size={28} color={appleForegroundColor} />
              <Text
                className="text-[17px] font-medium"
                style={{ color: appleForegroundColor }}
              >
                {pendingProvider === "oauth_apple"
                  ? "Connecting to Apple..."
                  : "Sign in with Apple"}
              </Text>
            </Pressable>
          )}

          <Pressable
            accessibilityRole="button"
            onPress={() => router.push("/(auth)/email-sign-in")}
            className="min-h-[53px] flex-row items-center justify-center gap-4 rounded-full border border-border active:bg-secondary"
          >
            <IconMail size={28} color={foreground} />
            <Text className="text-[17px] font-medium text-card-foreground">
              Sign in with Email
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
