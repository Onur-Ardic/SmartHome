import * as Notifications from "expo-notifications";
import Constants from "expo-constants";
import { Platform } from "react-native";
import type { client } from "@home/shared";
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});
export async function enablePush(api: ReturnType<typeof client>) {
  const projectId =
    Constants.easConfig?.projectId ??
    Constants.expoConfig?.extra?.eas?.projectId;
  if (!projectId)
    throw Error("Bildirimler için EAS proje kimliği yapılandırılmalıdır.");
  if (Platform.OS === "android")
    await Notifications.setNotificationChannelAsync("critical", {
      name: "Kritik tüketim",
      importance: Notifications.AndroidImportance.HIGH,
    });
  let { status } = await Notifications.getPermissionsAsync();
  if (status !== "granted")
    ({ status } = await Notifications.requestPermissionsAsync());
  if (status !== "granted")
    throw Error("Bildirim izni verilmedi. Cihaz ayarlarından açabilirsiniz.");
  await api.device(
    (await Notifications.getExpoPushTokenAsync({ projectId })).data,
  );
}
