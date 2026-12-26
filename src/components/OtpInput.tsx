import { useState } from "react";
import { Text, TextInput, View } from "react-native";

type OtpInputProps = {
  value: string;
  onChangeText: (value: string) => void;
  length?: number;
};

export function OtpInput({ value, onChangeText, length = 6 }: OtpInputProps) {
  const [isFocused, setIsFocused] = useState(false);

  return (
    <View className="relative w-full">
      <View className="flex-row gap-2">
        {Array.from({ length }, (_, index) => {
          const isActive = isFocused && index === value.length && value.length < length;
          return (
            <View
              key={index}
              className={`aspect-square min-w-0 flex-1 items-center justify-center rounded-xl border bg-muted ${
                isActive ? "border-foreground" : "border-border"
              }`}
            >
              <Text className="text-2xl font-semibold text-foreground">
                {value[index] ?? ""}
              </Text>
            </View>
          );
        })}
      </View>
      <TextInput
        accessibilityLabel={`${length}-digit verification code`}
        accessibilityHint="Enter the code sent to your email address"
        value={value}
        onChangeText={(nextValue) =>
          onChangeText(nextValue.replace(/\D/g, "").slice(0, length))
        }
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        keyboardType="number-pad"
        autoComplete="one-time-code"
        textContentType="oneTimeCode"
        maxLength={length}
        caretHidden
        selectionColor="transparent"
        className="absolute inset-0 z-10 h-full w-full opacity-0"
      />
    </View>
  );
}
