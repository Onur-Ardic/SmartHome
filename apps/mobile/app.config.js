module.exports = {
  expo: {
    name: "SmartHome Energy AI",
    slug: "smarthome-energy-ai",
    scheme: "smarthomeenergy",
    version: "1.0.0",
    ios: { bundleIdentifier: "edu.smarthome.energyai" },
    android: {
      googleServicesFile: process.env.GOOGLE_SERVICES_JSON,
      package: "edu.smarthome.energyai",
    },
    plugins: ["expo-router", "expo-notifications", "expo-secure-store"],
    extra: { eas: { projectId: process.env.EXPO_PUBLIC_EAS_PROJECT_ID } },
  },
};
