import type { ReactNode } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  type TextInputProps,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export function AuthScreen({ children }: { children: ReactNode }) {
  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.brandMark}>
            <Text style={styles.brandMarkText}>K</Text>
          </View>
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function AuthTitle({
  title,
  subtitle,
}: {
  title: string;
  subtitle: string;
}) {
  return (
    <View style={styles.titleBlock}>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.subtitle}>{subtitle}</Text>
    </View>
  );
}

export function AuthField({
  label,
  ...inputProps
}: TextInputProps & { label: string }) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        {...inputProps}
        style={[styles.input, inputProps.style]}
        placeholderTextColor="#98A1AC"
        selectionColor="#287A62"
      />
    </View>
  );
}

export function AuthButton({
  title,
  onPress,
  disabled,
}: {
  title: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        disabled && styles.buttonDisabled,
        pressed && !disabled && styles.buttonPressed,
      ]}
    >
      <Text style={styles.buttonText}>{title}</Text>
    </Pressable>
  );
}

export function AuthError({ message }: { message: string }) {
  if (!message) return null;
  return (
    <Text accessibilityRole="alert" style={styles.error}>
      {message}
    </Text>
  );
}

export function AuthFooter({ children }: { children: ReactNode }) {
  return <View style={styles.footer}>{children}</View>;
}

export const authStyles = StyleSheet.create({
  footerText: { color: "#69737E", fontSize: 14 },
  link: { color: "#287A62", fontSize: 14, fontWeight: "700" },
  helper: { color: "#69737E", fontSize: 14, lineHeight: 21, marginTop: 4 },
  resend: { alignSelf: "center", paddingVertical: 12 },
});

const styles = StyleSheet.create({
  safeArea: { backgroundColor: "#F7F8F6", flex: 1 },
  flex: { flex: 1 },
  content: {
    flexGrow: 1,
    justifyContent: "center",
    padding: 24,
    paddingVertical: 36,
  },
  brandMark: {
    alignItems: "center",
    backgroundColor: "#287A62",
    borderRadius: 15,
    height: 48,
    justifyContent: "center",
    marginBottom: 30,
    width: 48,
  },
  brandMarkText: { color: "#FFFFFF", fontSize: 25, fontWeight: "800" },
  titleBlock: { gap: 8, marginBottom: 28 },
  title: {
    color: "#18211E",
    fontSize: 30,
    fontWeight: "800",
    letterSpacing: -0.6,
  },
  subtitle: { color: "#69737E", fontSize: 15, lineHeight: 22 },
  field: { gap: 8, marginBottom: 16 },
  label: { color: "#29332F", fontSize: 14, fontWeight: "600" },
  input: {
    backgroundColor: "#FFFFFF",
    borderColor: "#DDE3DF",
    borderRadius: 12,
    borderWidth: 1,
    color: "#18211E",
    fontSize: 16,
    minHeight: 52,
    paddingHorizontal: 15,
  },
  button: {
    alignItems: "center",
    backgroundColor: "#287A62",
    borderRadius: 12,
    justifyContent: "center",
    marginTop: 8,
    minHeight: 54,
  },
  buttonDisabled: { opacity: 0.55 },
  buttonPressed: { opacity: 0.82 },
  buttonText: { color: "#FFFFFF", fontSize: 16, fontWeight: "700" },
  error: { color: "#B42318", fontSize: 13, lineHeight: 19, marginTop: 4 },
  footer: {
    alignItems: "center",
    flexDirection: "row",
    gap: 5,
    justifyContent: "center",
    marginTop: 24,
  },
});
