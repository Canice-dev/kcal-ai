import { useAuth, useSSO } from "@clerk/expo";
import type { OAuthStrategy } from "@clerk/expo/types";
import {
  IconBrandAppleFilled,
  IconMail,
  IconX,
} from "@tabler/icons-react-native";
import { Image } from "expo-image";
import * as AuthSession from "expo-auth-session";
import * as WebBrowser from "expo-web-browser";
import { Redirect, router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useColorScheme } from "nativewind";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Modal,
  Platform,
  Pressable,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

WebBrowser.maybeCompleteAuthSession();

export default function IndexScreen() {
  const { isLoaded, isSignedIn } = useAuth();
  const { startSSOFlow } = useSSO();
  const { colorScheme } = useColorScheme();
  const { width, height } = useWindowDimensions();
  const [isSignInModalVisible, setIsSignInModalVisible] = useState(false);
  const [pendingProvider, setPendingProvider] = useState<OAuthStrategy | null>(
    null,
  );
  const iconColor = colorScheme === "dark" ? "#F7F6FA" : "#111013";
  const appleButtonColor = colorScheme === "dark" ? "#FFFFFF" : "#111013";
  const appleForegroundColor = colorScheme === "dark" ? "#111013" : "#FFFFFF";

  useEffect(() => {
    if (Platform.OS !== "android") return;
    void WebBrowser.warmUpAsync();
    return () => {
      void WebBrowser.coolDownAsync();
    };
  }, []);

  const signInWithGoogle = async () => {
    setPendingProvider("oauth_google");
    try {
      const { createdSessionId, setActive } = await startSSOFlow({
        strategy: "oauth_google",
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
      setIsSignInModalVisible(false);
      router.replace("/home");
    } catch (cause) {
      Alert.alert(
        "Google sign-in failed",
        cause instanceof Error
          ? cause.message
          : "Please try again.",
      );
    } finally {
      setPendingProvider(null);
    }
  };

  if (!isLoaded) {
    return (
      <View className="flex-1 items-center justify-center">
        <ActivityIndicator />
      </View>
    );
  }

  if (isSignedIn) return <Redirect href="/home" />;

  const phoneHeight = Math.min(height * 0.5, width * 1.24, height - 340);
  const phoneTopInset = Math.min(height * 0.045, 72);
  const bottomTopInset = Math.min(Math.max(height - 700, 0) * 0.25, 160);

  return (
    <SafeAreaView className="flex-1 bg-background" edges={["top", "bottom"]}>
      <StatusBar style={colorScheme === "dark" ? "light" : "dark"} />
      <View className="flex-1 px-6">
        <View
          className="min-h-0 flex-1 items-center justify-start"
          style={{ paddingTop: phoneTopInset }}
        >
          <Image
            source={require("../../assets/images/phone-mockup.png")}
            contentFit="contain"
            accessibilityLabel="Phone scanning a meal with Kcal AI"
            style={{ width: phoneHeight * 0.509, height: phoneHeight }}
          />
        </View>

        <View className="pb-[14px]" style={{ paddingTop: bottomTopInset }}>
          <Text
            className={`mb-[26px] text-center font-bold tracking-[-1.3px] text-foreground ${
              width < 360
                ? "text-[32px] leading-[38px]"
                : "text-[38px] leading-[44px]"
            }`}
          >
            Calorie tracking{`\n`}made easy
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push("/(auth)")}
            className="min-h-[46px] items-center justify-center rounded-full bg-primary shadow-md active:opacity-80"
            style={{ elevation: 3 }}
          >
            <Text className="text-lg font-semibold text-primary-foreground">
              Get Started
            </Text>
          </Pressable>
          <View className="mt-[18px] flex-row items-center justify-center">
            <Text className="text-[15px] text-foreground">
              Already have an account?{" "}
            </Text>
            <Pressable
              accessibilityRole="link"
              onPress={() => setIsSignInModalVisible(true)}
            >
              <Text className="text-[15px] font-bold text-foreground">
                Sign in
              </Text>
            </Pressable>
          </View>
        </View>
      </View>

      <Modal
        animationType="slide"
        onRequestClose={() => setIsSignInModalVisible(false)}
        transparent
        visible={isSignInModalVisible}
      >
        <View className="flex-1 justify-end">
          <Pressable
            accessibilityLabel="Close sign-in options"
            accessibilityRole="button"
            className="absolute inset-0 bg-black/55"
            onPress={() => setIsSignInModalVisible(false)}
          />
          <View className="rounded-t-[28px] bg-card pb-7">
            <View className="h-[72px] flex-row items-center justify-center border-b border-border">
              <Text className="text-[25px] font-bold tracking-[-0.6px] text-card-foreground">
                Sign in
              </Text>
              <Pressable
                accessibilityLabel="Close sign-in options"
                accessibilityRole="button"
                className="absolute right-5 h-12 w-12 items-center justify-center rounded-full bg-secondary active:opacity-70"
                onPress={() => setIsSignInModalVisible(false)}
              >
                <IconX size={20} color={iconColor} />
              </Pressable>
            </View>

            <View className="gap-4 px-6 pb-2 pt-9">
              <Pressable
                accessibilityRole="button"
                onPress={signInWithGoogle}
                disabled={pendingProvider !== null}
                className="min-h-[53px] flex-row items-center justify-center gap-4 rounded-full border border-border active:bg-secondary"
              >
                {pendingProvider === "oauth_google" ? (
                  <ActivityIndicator size="small" color={iconColor} />
                ) : (
                  <>
                    <Image
                      source={require("../../assets/images/google-g.svg")}
                      contentFit="contain"
                      style={{ width: 24, height: 24 }}
                      accessibilityLabel="Google"
                    />
                    <Text className="text-[17px] font-medium text-card-foreground">
                      Sign in with Google
                    </Text>
                  </>
                )}
              </Pressable>

              {Platform.OS !== "android" && (
                <Pressable
                  accessibilityRole="button"
                  onPress={() =>
                    Alert.alert(
                      "Apple sign-in",
                      "Connect Apple in your Clerk dashboard to enable this sign-in option.",
                    )
                  }
                  className="min-h-[53px] flex-row items-center justify-center gap-4 rounded-full active:opacity-80"
                  style={{ backgroundColor: appleButtonColor }}
                >
                  <IconBrandAppleFilled
                    size={28}
                    color={appleForegroundColor}
                  />
                  <Text
                    className="text-[17px] font-medium"
                    style={{ color: appleForegroundColor }}
                  >
                    Sign in with Apple
                  </Text>
                </Pressable>
              )}

              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  setIsSignInModalVisible(false);
                  router.push("/(auth)/email-sign-in");
                }}
                className="min-h-[53px] flex-row items-center justify-center gap-4 rounded-full border border-border active:bg-secondary"
              >
                <IconMail size={28} color={iconColor} />
                <Text className="text-[17px] font-medium text-card-foreground">
                  Sign in with Email
                </Text>
              </Pressable>
            </View>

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
      </Modal>
    </SafeAreaView>
  );
}
