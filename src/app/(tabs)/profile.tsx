import { useAuth } from "@clerk/expo";
import { router } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

export default function ProfileScreen() {
  const { signOut } = useAuth();
  const [isSigningOut] = useState(false);

  const handleSignOut = () => {
    Alert.alert("Sign out?", "You can sign back in whenever you need to.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Log out",
        style: "destructive",
        onPress: async () => {
          try {
            await signOut();
            router.replace("/");
          } catch (error) {
            console.error("Error signing out:", error);
            Alert.alert("Couldn't sign out", "Please try again.");
          }
        },
      },
    ]);
  };

  return (
    <View style={styles.screen}>
      <Text style={styles.title}>Profile</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: isSigningOut }}
        disabled={isSigningOut}
        onPress={handleSignOut}
        style={({ pressed }) => [styles.button, pressed && styles.pressed]}
      >
        {isSigningOut ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text>Sign out and restart onboarding</Text>
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: "#F9F8FD", flex: 1, padding: 24 },
  title: {
    color: "#111013",
    fontSize: 28,
    fontWeight: "700",
    marginBottom: 24,
  },
  button: {
    alignItems: "center",
    backgroundColor: "#1C1A1F",
    borderRadius: 999,
    justifyContent: "center",
    minHeight: 52,
    paddingHorizontal: 20,
  },
  buttonText: { color: "#FFFFFF", fontSize: 16, fontWeight: "600" },
  pressed: { opacity: 0.75 },
});
