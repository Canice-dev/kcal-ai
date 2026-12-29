import { useAuth, useSignIn } from "@clerk/expo";
import { IconArrowLeft, IconMailCheck } from "@tabler/icons-react-native";
import { Link, router, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useColorScheme } from "nativewind";
import { useState } from "react";
import {
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { FloatingLabelInput } from "../../components/FloatingLabelInput";
import { OtpInput } from "../../components/OtpInput";
import { claimOnboardingSession } from "../../lib/onboarding";

export default function EmailSignInScreen() {
  const { getToken } = useAuth();
  const { signIn, fetchStatus } = useSignIn();
  const params = useLocalSearchParams<{ sessionId?: string | string[] }>();
  const sessionId = Array.isArray(params.sessionId)
    ? params.sessionId[0]
    : params.sessionId;
  const { colorScheme } = useColorScheme();
  const foregroundColor = colorScheme === "dark" ? "#F7F6FA" : "#111013";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);
  const [error, setError] = useState("");
  const busy = fetchStatus === "fetching";

  const finishSignIn = async () => {
    const result = await signIn.finalize();
    if (result.error) {
      setError(result.error.message);
      return;
    }
    await claimOnboardingSession(sessionId, getToken);
    router.replace("/(tabs)");
  };

  const submit = async () => {
    setError("");
    try {
      const result = await signIn.password({
        emailAddress: email.trim(),
        password,
      });
      if (result.error) {
        setError(result.error.message);
        return;
      }
      if (signIn.status === "complete") {
        await finishSignIn();
        return;
      }
      if (signIn.status === "needs_client_trust") {
        const sent = await signIn.mfa.sendEmailCode();
        if (sent.error) {
          setError(sent.error.message);
          return;
        }
        setIsVerifying(true);
        return;
      }
      if (signIn.status === "needs_second_factor") {
        const emailCode = signIn.supportedSecondFactors.find(
          (factor) => factor.strategy === "email_code",
        );
        if (emailCode) {
          const sent = await signIn.mfa.sendEmailCode();
          if (sent.error) {
            setError(sent.error.message);
            return;
          }
          setIsVerifying(true);
        } else {
          setError(
            "This account needs another verification method. Contact support for help signing in.",
          );
        }
        return;
      }
      setError(
        "Sign-in needs another step. Please try again or contact support.",
      );
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Could not sign in. Try again.",
      );
    }
  };

  const verifyEmailCode = async () => {
    setError("");
    try {
      const result = await signIn.mfa.verifyEmailCode({ code: code.trim() });
      if (result.error) {
        setError(result.error.message);
        return;
      }
      if (signIn.status === "complete") await finishSignIn();
      else setError("That code did not complete sign-in. Try again.");
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Could not verify that code. Try again.",
      );
    }
  };

  const resendCode = async () => {
    setError("");
    try {
      const result = await signIn.mfa.sendEmailCode();
      if (result.error) setError(result.error.message);
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Could not resend the code. Try again.",
      );
    }
  };

  const actionDisabled = isVerifying
    ? busy || !code.trim()
    : busy || !email.trim() || !password;

  return (
    <SafeAreaView className="flex-1 bg-background" edges={["top", "bottom"]}>
      <StatusBar style={colorScheme === "dark" ? "light" : "dark"} />
      <KeyboardAvoidingView className="flex-1" behavior="padding">
        <View className="flex-1 bg-background">
          <ScrollView
            className="flex-1"
            contentContainerClassName="grow px-5 pb-6 pt-4"
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="interactive"
          >
            <Pressable
              accessibilityLabel="Go back"
              accessibilityRole="button"
              onPress={() => router.back()}
              className="h-12 w-12 items-center justify-center rounded-full bg-secondary active:opacity-70"
            >
              <IconArrowLeft color={foregroundColor} />
            </Pressable>

            {isVerifying ? (
              <View className="mt-10 items-center px-1">
                <View className="mb-5 h-20 w-20 items-center justify-center rounded-full bg-secondary">
                  <IconMailCheck size={38} stroke={2} color={foregroundColor} />
                </View>
                <Text className="mb-2 text-2xl font-bold text-foreground">
                  Enter OTP
                </Text>
                <Text className="text-center text-base leading-6 text-muted-foreground">
                  We have sent a 6-digit OTP to
                </Text>
                <Text className="text-center text-base font-semibold text-foreground">
                  {email.trim()}
                </Text>
                <View className="mt-8 w-full">
                  <OtpInput value={code} onChangeText={setCode} />
                </View>
                <View className="mt-4 flex-row items-center justify-center gap-1">
                  <Text className="text-sm text-muted-foreground">
                    Didn&apos;t receive the code?
                  </Text>
                  <Pressable onPress={resendCode} hitSlop={8}>
                    <Text className="text-sm font-bold text-foreground">
                      Resend
                    </Text>
                  </Pressable>
                </View>
              </View>
            ) : (
              <>
                <Text className="mb-6 mt-14 text-[32px] font-bold tracking-[-0.8px] text-foreground">
                  Sign in
                </Text>
                <FloatingLabelInput
                  label="Email"
                  value={email}
                  onChangeText={setEmail}
                  autoCapitalize="none"
                  autoComplete="email"
                  keyboardType="email-address"
                  textContentType="emailAddress"
                  returnKeyType="next"
                />
                <FloatingLabelInput
                  label="Password"
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry
                  autoCapitalize="none"
                  autoComplete="current-password"
                  textContentType="password"
                  returnKeyType="done"
                  onSubmitEditing={submit}
                />
              </>
            )}

            {error ? (
              <Text
                accessibilityRole="alert"
                className="mt-1 text-[13px] leading-5 text-destructive"
              >
                {error}
              </Text>
            ) : null}
            {!isVerifying && (
              <View className="mt-1 flex-row items-center justify-center gap-1">
                <Text className="text-base leading-6 text-card-foreground">
                  Don&apos;t have an account?
                </Text>
                <Text className="text-base font-bold text-foreground">
                  <Link
                    href={{
                      pathname: "/(auth)/email-sign-up",
                      params: sessionId ? { sessionId } : {},
                    }}
                    className="text-base font-bold text-foreground"
                  >
                    Sign Up
                  </Link>
                </Text>
              </View>
            )}
          </ScrollView>

          <View className="bg-background px-5 pb-3 pt-3 shadow-lg">
            <Pressable
              accessibilityRole="button"
              disabled={actionDisabled}
              onPress={isVerifying ? verifyEmailCode : submit}
              className={`min-h-[46px] items-center justify-center rounded-full bg-foreground active:opacity-80 ${
                actionDisabled ? "opacity-55" : ""
              }`}
            >
              <Text className="text-[17px] font-bold text-background">
                {isVerifying
                  ? busy
                    ? "Verifying…"
                  : "Verify"
                  : busy
                    ? "Signing in…"
                    : "Sign in"}
              </Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
