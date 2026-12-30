import {
  IconBookmark,
  IconChartBarPopular,
  IconHome,
  IconHomeFilled,
  IconPlus,
  IconSearch,
  IconShoe,
  IconUser,
  IconUserFilled,
  IconX,
  IconZoomScan,
} from "@tabler/icons-react-native";
import { Tabs, type BottomTabBarProps } from "expo-router/js-tabs";
import { NativeTabs } from "expo-router/native-tabs";
import { useColorScheme } from "nativewind";
import { router } from "expo-router";
import { useState } from "react";
import { Modal, Platform, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const actions = [
  { label: "Log exercise", Icon: IconShoe },
  { label: "Saved foods", Icon: IconBookmark },
  { label: "Food Database", Icon: IconSearch },
  { label: "Scan food", Icon: IconZoomScan },
] as const;

function useTabColors() {
  const { colorScheme } = useColorScheme();
  const dark = colorScheme === "dark";

  return {
    primary: dark ? "#FFFFFF" : "#1C1A1F",
    primaryForeground: dark ? "#111013" : "#FFFFFF",
    foreground: dark ? "#F7F6FA" : "#111013",
    mutedForeground: dark ? "#9F9DA6" : "#6F6D75",
  };
}

function PlusAction({ inline = false }: { inline?: boolean }) {
  const insets = useSafeAreaInsets();
  const colors = useTabColors();
  const [visible, setVisible] = useState(false);

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={visible ? "Close quick actions" : "Open quick actions"}
        onPress={() => setVisible((open) => !open)}
        className={`${inline ? "" : "absolute right-[18px]"} h-[60px] w-[60px] items-center justify-center rounded-full bg-primary`}
        style={
          inline
            ? undefined
            : { bottom: Math.max(insets.bottom, Platform.OS === "ios" ? 12 : 8) }
        }
      >
        {visible ? (
          <IconX color={colors.primaryForeground} size={25} strokeWidth={2.5} />
        ) : (
          <IconPlus color={colors.primaryForeground} size={28} strokeWidth={2.5} />
        )}
      </Pressable>

      <Modal
        animationType="fade"
        onRequestClose={() => setVisible(false)}
        statusBarTranslucent
        transparent
        visible={visible}
      >
        <View className="flex-1 justify-end">
          <Pressable
            accessibilityLabel="Close quick actions"
            onPress={() => setVisible(false)}
            className="absolute inset-0 bg-black/40"
          />
          <View
            className="absolute left-[8%] w-[84%] flex-row flex-wrap justify-center gap-[14px]"
            style={{ bottom: Math.max(insets.bottom, 12) + 92 }}
          >
            {actions.map(({ label, Icon }) => (
              <Pressable
                accessibilityRole="button"
                key={label}
                onPress={() => {
                  setVisible(false);
                  if (label === "Food Database") router.push("/foods");
                }}
                className="h-24 w-[46%] items-center justify-center rounded-[18px] bg-card active:opacity-75"
              >
                <View className="mb-[5px] h-[42px] w-[42px] items-center justify-center rounded-[18px] bg-muted">
                  <Icon color={colors.foreground} size={26} strokeWidth={2.4} />
                </View>
                <Text className="text-[14px] font-semibold text-card-foreground">
                  {label}
                </Text>
              </Pressable>
            ))}
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close quick actions"
            onPress={() => setVisible(false)}
            className={`${inline ? "right-4" : "right-[18px]"} absolute h-[60px] w-[60px] items-center justify-center rounded-full bg-primary`}
            style={{ bottom: inline ? insets.bottom + 8 : Math.max(insets.bottom, 12) }}
          >
            <IconX color={colors.primaryForeground} size={25} strokeWidth={2.5} />
          </Pressable>
        </View>
      </Modal>
    </>
  );
}

function AndroidTabBar({ state, emitter, navigateToTab, insets }: BottomTabBarProps) {
  const colors = useTabColors();
  const tabs = [
    { route: "index", label: "Home", Icon: IconHome, ActiveIcon: IconHomeFilled },
    {
      route: "progress",
      label: "Progress",
      Icon: IconChartBarPopular,
      ActiveIcon: IconChartBarPopular,
    },
    { route: "profile", label: "Profile", Icon: IconUser, ActiveIcon: IconUserFilled },
  ] as const;

  return (
    <View
      pointerEvents="box-none"
      className="absolute left-4 right-4 flex-row items-center gap-3"
      style={{ bottom: insets.bottom + 8 }}
    >
      <View
        className="h-16 flex-1 flex-row items-center rounded-full bg-card p-1"
        style={{
          elevation: 10,
          shadowColor: colors.primary,
          shadowOffset: { width: 0, height: 8 },
          shadowOpacity: 0.14,
          shadowRadius: 16,
        }}
      >
        {tabs.map(({ route, label, Icon, ActiveIcon }) => {
          const selected = state.routes[state.index]?.name === route;
          const target = state.routes.find((item) => item.name === route);
          if (!target) return null;
          const TabIcon = selected ? ActiveIcon : Icon;
          const color = selected ? colors.primary : colors.mutedForeground;

          return (
            <Pressable
              accessibilityRole="tab"
              accessibilityLabel={label}
              accessibilityState={{ selected }}
              key={route}
              onPress={() => {
                const event = emitter.emit({
                  type: "tabPress",
                  target: target.key,
                  canPreventDefault: true,
                });

                if (!event.defaultPrevented && !selected) {
                  navigateToTab(target.key);
                }
              }}
              className={`h-14 flex-1 items-center justify-center rounded-full ${selected ? "bg-accent" : "bg-transparent"}`}
            >
              <TabIcon
                color={color}
                fill={route === "progress" && selected ? color : undefined}
                size={24}
                strokeWidth={2}
              />
              <Text
                className={`mt-0.5 text-xs ${selected ? "font-semibold text-accent-foreground" : "font-medium text-muted-foreground"}`}
              >
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <PlusAction inline />
    </View>
  );
}

function AndroidTabs() {
  return (
    <Tabs
      tabBar={(props) => <AndroidTabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tabs.Screen name="index" options={{ title: "Home" }} />
      <Tabs.Screen name="progress" options={{ title: "Progress" }} />
      <Tabs.Screen name="profile" options={{ title: "Profile" }} />
    </Tabs>
  );
}

function IosTabs() {
  const colors = useTabColors();
  return (
    <View className="flex-1">
      <NativeTabs tintColor={colors.primary} labelStyle={{ color: colors.primary }}>
        <NativeTabs.Trigger name="index">
          <NativeTabs.Trigger.Label>Home</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon sf={{ default: "house", selected: "house.fill" }} />
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="progress">
          <NativeTabs.Trigger.Label>Progress</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon sf={{ default: "chart.bar", selected: "chart.bar.fill" }} />
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="profile">
          <NativeTabs.Trigger.Label>Profile</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon sf={{ default: "person.crop.circle", selected: "person.crop.circle.fill" }} />
        </NativeTabs.Trigger>
      </NativeTabs>
      <PlusAction />
    </View>
  );
}

export default function TabsLayout() {
  if (Platform.OS === "ios") return <IosTabs />;
  return <AndroidTabs />;
}
