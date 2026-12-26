import { IconEye, IconEyeOff } from "@tabler/icons-react-native";
import { useColorScheme } from "nativewind";
import { useEffect, useState } from "react";
import {
  Pressable,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from "react-native";
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

type FloatingLabelInputProps = TextInputProps & {
  label: string;
  error?: string | boolean;
};

export function FloatingLabelInput({
  label,
  error,
  value,
  defaultValue,
  onChangeText,
  onFocus,
  onBlur,
  ...textInputProps
}: FloatingLabelInputProps) {
  const [isFocused, setIsFocused] = useState(false);
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [hasUncontrolledValue, setHasUncontrolledValue] = useState(
    Boolean(defaultValue),
  );
  const hasValue =
    value !== undefined ? value.length > 0 : hasUncontrolledValue;
  const isRaised = isFocused || hasValue;
  const isPassword = Boolean(textInputProps.secureTextEntry);
  const { colorScheme } = useColorScheme();
  const foregroundColor = colorScheme === "dark" ? "#F7F6FA" : "#111013";
  const progress = useSharedValue(isRaised ? 1 : 0);
  const hasError = Boolean(error);

  useEffect(() => {
    progress.value = withTiming(isRaised ? 1 : 0, { duration: 180 });
  }, [isRaised, progress]);

  const animatedLabelStyle = useAnimatedStyle(() => ({
    top: interpolate(progress.value, [0, 1], [16, -9]),
    fontSize: interpolate(progress.value, [0, 1], [14, 11]),
  }));

  const borderClassName = hasError ? "border-destructive" : "border-foreground";
  const labelClassName = hasError
    ? "text-destructive"
    : "text-muted-foreground";

  return (
    <View className="mb-4">
      <View
        className={`relative min-h-[56px] flex-row items-center justify-center rounded-2xl border px-4 ${borderClassName}`}
      >
        <Animated.Text
          pointerEvents="none"
          className={`absolute left-3 z-10 bg-background px-1 font-semibold ${labelClassName}`}
          style={animatedLabelStyle}
        >
          {label}
        </Animated.Text>
        <TextInput
          {...textInputProps}
          value={value}
          defaultValue={defaultValue}
          accessibilityLabel={textInputProps.accessibilityLabel ?? label}
          accessibilityHint={
            textInputProps.accessibilityHint ??
            (typeof error === "string" ? error : undefined)
          }
          onFocus={(event) => {
            setIsFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setIsFocused(false);
            onBlur?.(event);
          }}
          onChangeText={(nextValue) => {
            if (value === undefined)
              setHasUncontrolledValue(nextValue.length > 0);
            onChangeText?.(nextValue);
          }}
          secureTextEntry={isPassword && !isPasswordVisible}
          className="min-h-[54px] flex-1 p-0 pt-3 text-base placeholder:text-muted-foreground"
        />
        {isPassword && (
          <Pressable
            accessibilityLabel={
              isPasswordVisible ? "Hide password" : "Show password"
            }
            accessibilityRole="button"
            accessibilityState={{ selected: isPasswordVisible }}
            onPress={() => setIsPasswordVisible((visible) => !visible)}
            className="h-12 w-10 items-center justify-center active:opacity-70"
          >
            {isPasswordVisible ? (
              <IconEye size={22} color={foregroundColor} />
            ) : (
              <IconEyeOff size={22} color={foregroundColor} />
            )}
          </Pressable>
        )}
      </View>
      {typeof error === "string" && error.length > 0 ? (
        <Text
          accessibilityRole="alert"
          className="mt-1 text-[13px] leading-5 text-destructive"
        >
          {error}
        </Text>
      ) : null}
    </View>
  );
}
