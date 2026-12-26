import { useSignIn } from "@clerk/expo";
import { Link, router } from "expo-router";
import { useState } from "react";
import { Text } from "react-native";
import {
  AuthButton,
  AuthError,
  AuthField,
  AuthFooter,
  AuthScreen,
  AuthTitle,
  authStyles,
} from "../../components/auth-ui";

export default function EmailSignInScreen() {
  const { signIn, fetchStatus } = useSignIn();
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
    router.replace("/home");
  };

  const submit = async () => {
    setError("");
    try {
      const result = await signIn.password({ emailAddress: email.trim(), password });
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
        const emailCode = signIn.supportedSecondFactors.find((factor) => factor.strategy === "email_code");
        if (emailCode) {
          const sent = await signIn.mfa.sendEmailCode();
          if (sent.error) {
            setError(sent.error.message);
            return;
          }
          setIsVerifying(true);
        } else {
          setError("This account needs another verification method. Contact support for help signing in.");
        }
        return;
      }
      setError("Sign-in needs another step. Please try again or contact support.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not sign in. Try again.");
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
      setError(cause instanceof Error ? cause.message : "Could not verify that code. Try again.");
    }
  };

  return (
    <AuthScreen>
      <AuthTitle
        title={isVerifying ? "Verify it’s you" : "Welcome back"}
        subtitle={isVerifying ? `Enter the code sent to ${email.trim()}.` : "Sign in to continue to your account."}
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
          <AuthButton title={busy ? "Verifying…" : "Verify and sign in"} onPress={verifyEmailCode} disabled={busy || !code.trim()} />
        </>
      ) : (
        <>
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
            placeholder="Your password"
            secureTextEntry
            autoCapitalize="none"
            autoComplete="current-password"
            textContentType="password"
            returnKeyType="done"
            onSubmitEditing={submit}
          />
          <AuthError message={error} />
          <AuthButton title={busy ? "Signing in…" : "Sign in"} onPress={submit} disabled={busy || !email.trim() || !password} />
          <AuthFooter>
            <Text style={authStyles.footerText}>New to Kcal AI?</Text>
            <Link href="/(auth)/email-sign-up" style={authStyles.link}>Create account</Link>
          </AuthFooter>
        </>
      )}
    </AuthScreen>
  );
}
