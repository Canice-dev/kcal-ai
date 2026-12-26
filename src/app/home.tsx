import { useAuth, useUser } from "@clerk/expo";
import { router } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function HomeScreen() {
  const { signOut } = useAuth();
  const { user } = useUser();
  const name =
    user?.firstName ||
    user?.primaryEmailAddress?.emailAddress?.split("@")[0] ||
    "there";

  const handleSignOut = async () => {
    await signOut();
    router.replace("/(auth)/email-sign-in");
  };

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.content}>
        <View style={styles.brandMark}>
          <Text style={styles.brandMarkText}>K</Text>
        </View>
        <Text style={styles.eyebrow}>KCAL AI</Text>
        <Text style={styles.title}>You’re in, {name}.</Text>
        <Text style={styles.subtitle}>
          Your account is ready. We’ll set up your nutrition dashboard here
          next.
        </Text>
        <Pressable onPress={handleSignOut} style={styles.signOut}>
          <Text style={styles.signOutText}>Sign out</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: "#F7F8F6", flex: 1 },
  content: { flex: 1, justifyContent: "center", padding: 24 },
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
  eyebrow: {
    color: "#287A62",
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 1.8,
    marginBottom: 8,
  },
  title: {
    color: "#18211E",
    fontSize: 30,
    fontWeight: "800",
    letterSpacing: -0.6,
  },
  subtitle: { color: "#69737E", fontSize: 15, lineHeight: 22, marginTop: 10 },
  signOut: {
    alignSelf: "flex-start",
    borderColor: "#DDE3DF",
    borderRadius: 12,
    borderWidth: 1,
    marginTop: 30,
    paddingHorizontal: 18,
    paddingVertical: 13,
  },
  signOutText: { color: "#29332F", fontSize: 15, fontWeight: "700" },
});
