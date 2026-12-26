import "../../global.css";

import { ClerkProvider } from "@clerk/expo";
import { tokenCache } from "@clerk/expo/token-cache";
import { Stack } from "expo-router";
import { useColorScheme, vars } from "nativewind";
import { Text, View } from "react-native";

const themeVars = {
  light: vars({
    "--background": "249 248 253",
    "--foreground": "17 16 19",
    "--card": "255 255 255",
    "--card-foreground": "17 16 19",
    "--primary": "28 26 31",
    "--primary-foreground": "255 255 255",
    "--secondary": "243 242 247",
    "--secondary-foreground": "28 26 31",
    "--muted": "243 242 247",
    "--muted-foreground": "111 109 117",
    "--accent": "239 238 244",
    "--accent-foreground": "28 26 31",
    "--destructive": "220 38 38",
    "--border": "232 231 237",
    "--input": "232 231 237",
    "--ring": "28 26 31",
    "--protein": "222 105 105",
    "--carbs": "222 154 105",
    "--fat": "105 152 222",
    "--streak": "245 158 66",
  }),
  dark: vars({
    "--background": "11 10 13",
    "--foreground": "247 246 250",
    "--card": "23 22 26",
    "--card-foreground": "247 246 250",
    "--primary": "255 255 255",
    "--primary-foreground": "17 16 19",
    "--secondary": "34 33 38",
    "--secondary-foreground": "247 246 250",
    "--muted": "34 33 38",
    "--muted-foreground": "159 157 166",
    "--accent": "41 40 46",
    "--accent-foreground": "247 246 250",
    "--destructive": "248 113 113",
    "--border": "42 41 47",
    "--input": "42 41 47",
    "--ring": "247 246 250",
    "--protein": "232 122 122",
    "--carbs": "232 168 120",
    "--fat": "122 167 232",
    "--streak": "251 172 85",
  }),
};

export default function RootLayout() {
  const { colorScheme } = useColorScheme();
  const publishableKey = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY;

  if (!publishableKey) {
    return (
      <View style={{ flex: 1, justifyContent: "center", padding: 24 }}>
        <Text style={{ fontSize: 20, fontWeight: "700", marginBottom: 8 }}>
          Clerk setup required
        </Text>
        <Text style={{ color: "#5f6672", lineHeight: 22 }}>
          Add EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY to your .env file, then restart Expo.
        </Text>
      </View>
    );
  }

  return (
    <ClerkProvider publishableKey={publishableKey} tokenCache={tokenCache}>
      <View style={[{ flex: 1 }, themeVars[colorScheme === "dark" ? "dark" : "light"]]}>
        <Stack screenOptions={{ headerShown: false }} />
      </View>
    </ClerkProvider>
  );
}
