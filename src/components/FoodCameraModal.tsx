import { IconLibraryPhoto, IconX } from "@tabler/icons-react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type CapturedPhoto = { uri: string; base64: string };

type FoodCameraModalProps = {
  visible: boolean;
  directScan: boolean;
  onClose: () => void;
  onChooseGallery: () => void;
  onPhotoCaptured: (photo: CapturedPhoto) => void;
  onError: (message: string) => void;
};

export function FoodCameraModal({
  visible,
  directScan,
  onClose,
  onChooseGallery,
  onPhotoCaptured,
  onError,
}: FoodCameraModalProps) {
  const insets = useSafeAreaInsets();
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);
  const [takingPhoto, setTakingPhoto] = useState(false);

  useEffect(() => {
    if (!visible || permission?.granted) return;

    const timer = setTimeout(() => {
      void requestPermission().then((result) => {
        if (!result.granted) {
          onError("Camera access is needed to take a meal photo.");
          onClose();
        }
      }).catch(() => {
        onError("Could not open the camera. Please try again.");
        onClose();
      });
    }, 0);

    return () => clearTimeout(timer);
  }, [onClose, onError, permission?.granted, requestPermission, visible]);

  const captureMealPhoto = async () => {
    if (!cameraRef.current || takingPhoto) return;
    setTakingPhoto(true);
    try {
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.7,
        base64: true,
      });
      if (photo?.base64) {
        onPhotoCaptured({ uri: photo.uri, base64: photo.base64 });
      }
    } catch {
      onError("Could not capture that photo. Please try again.");
    } finally {
      setTakingPhoto(false);
    }
  };

  return (
    <Modal
      animationType={directScan ? "none" : "slide"}
      onRequestClose={onClose}
      presentationStyle="fullScreen"
      visible={visible}
    >
      <View className="flex-1 bg-black">
        {permission?.granted ? (
          <CameraView ref={cameraRef} facing="back" style={{ flex: 1 }} />
        ) : (
          <View className="flex-1 items-center justify-center gap-3">
            <ActivityIndicator color="#FFFFFF" />
            <Text className="text-sm font-medium text-white">
              Opening camera…
            </Text>
          </View>
        )}
        <View
          className="absolute left-0 right-0 top-0 flex-row items-center justify-between px-5"
          style={{ paddingTop: insets.top + 10 }}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close camera"
            onPress={onClose}
            className="h-11 w-11 items-center justify-center rounded-full bg-black/45"
          >
            <IconX color="#FFFFFF" size={23} />
          </Pressable>
          <Text className="text-base font-semibold text-white">Scan a meal</Text>
          <View className="h-11 w-11" />
        </View>
        <View
          className="absolute bottom-0 left-0 right-0 flex-row items-center justify-center gap-8 bg-black/35 px-6"
          style={{
            paddingBottom: Math.max(insets.bottom, 20) + 20,
            paddingTop: 20,
          }}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Choose photo from gallery"
            onPress={onChooseGallery}
            className="h-[54px] min-w-[98px] items-center justify-center rounded-full bg-white/20 px-5"
          >
            <IconLibraryPhoto color="#FFFFFF" size={25} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Capture meal photo"
            disabled={takingPhoto}
            onPress={() => void captureMealPhoto()}
            className="h-[76px] w-[76px] items-center justify-center rounded-full border-[5px] border-white disabled:opacity-60"
          >
            <View className="h-[58px] w-[58px] rounded-full bg-white" />
          </Pressable>
          <View className="min-w-[98px]" />
        </View>
      </View>
    </Modal>
  );
}
