import { useSignUp } from "@clerk/expo";
import { Link, router } from "expo-router";
import { useState } from "react";
import { Text, View } from "react-native";
import {
  AuthButton,
  AuthError,
  AuthField,
  AuthFooter,
  AuthScreen,
  AuthTitle,
  authStyles,
} from "../../components/auth-ui";

export default function EmailSignUpScreen() {
  const { signUp, fetchStatus } = useSignUp();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);
  const [error, setError] = useState("");
  const busy = fetchStatus === "fetching";

  const startSignUp = async () => {
    setError("");
    try {
      const result = await signUp.password({
        firstName: name.trim(),
        emailAddress: email.trim(),
        password,
      });
      if (result.error) {
        setError(result.error.message);
        return;
      }
      const verification = await signUp.verifications.sendEmailCode();
      if (verification.error) {
        setError(verification.error.message);
        return;
      }
      setIsVerifying(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not start signup. Try again.");
    }
  };

  const verifyEmail = async () => {
    setError("");
    try {
      const result = await signUp.verifications.verifyEmailCode({ code: code.trim() });
      if (result.error) {
        setError(result.error.message);
        return;
      }
      if (signUp.status !== "complete") {
        setError("Signup still needs more information. Check your Clerk sign-up settings.");
        return;
      }
      const finalized = await signUp.finalize();
      if (finalized.error) {
        setError(finalized.error.message);
        return;
      }
      router.replace("/home");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not verify that code. Try again.");
    }
  };

  const resendCode = async () => {
    setError("");
    const result = await signUp.verifications.sendEmailCode();
    if (result.error) setError(result.error.message);
  };

  return (
    <AuthScreen>
      <AuthTitle
        title={isVerifying ? "Check your email" : "Create your account"}
        subtitle={
          isVerifying
            ? `Enter the verification code we sent to ${email.trim()}.`
            : "Track your nutrition with a simple daily routine."
        }
      />

      {isVerifying ? (
        <>
          <AuthField
            label="Email verification code"
            value={code}
            onChangeText={setCode}
            placeholder="Enter code"
            keyboardType="number-pad"
            autoComplete="one-time-code"
            textContentType="oneTimeCode"
          />
          <AuthError message={error} />
          <AuthButton title={busy ? "Verifying…" : "Verify email"} onPress={verifyEmail} disabled={busy || !code.trim()} />
          <Text style={authStyles.helper}>The code may take a moment to arrive. Check your spam folder too.</Text>
          <Text onPress={resendCode} style={[authStyles.link, authStyles.resend]}>Send a new code</Text>
        </>
      ) : (
        <>
          <AuthField
            label="Name"
            value={name}
            onChangeText={setName}
            placeholder="Your name"
            autoCapitalize="words"
            autoComplete="name"
            textContentType="name"
            returnKeyType="next"
          />
          <AuthField
            label="Email"
            value={email}
            onChangeText={setEmail}
            placeholder="you@example.com"
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            textContentType="emailAddress"
            returnKeyType="next"
          />
          <AuthField
            label="Password"
            value={password}
            onChangeText={setPassword}
            placeholder="Create a password"
            secureTextEntry
            autoCapitalize="none"
            autoComplete="new-password"
            textContentType="newPassword"
            returnKeyType="done"
            onSubmitEditing={startSignUp}
          />
          <AuthError message={error} />
          <AuthButton
            title={busy ? "Creating account…" : "Create account"}
            onPress={startSignUp}
            disabled={busy || !name.trim() || !email.trim() || !password}
          />
          <AuthFooter>
            <Text style={authStyles.footerText}>Already have an account?</Text>
            <Link href="/(auth)/email-sign-in" style={authStyles.link}>Sign in</Link>
          </AuthFooter>
        </>
      )}
      <View />
    </AuthScreen>
  );
}
