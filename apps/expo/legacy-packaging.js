// eslint-disable-next-line @typescript-eslint/no-var-requires
const { createRunOncePlugin, withAppBuildGradle } = require("expo/config-plugins");

const withAppBuildGradleModified = config => {
  return withAppBuildGradle(config, async file => {
    const modResults = file.modResults;
    modResults.contents = modResults.contents + "\nandroid.packagingOptions.jniLibs.useLegacyPackaging = true\n";
    // reactNativeArchitectures only limits what is compiled here; prebuilt libraries (MapLibre, ML Kit, React Native)
    // came along for every processor. Limit the whole APK to the same list.
    modResults.contents += `
def nfhArchitectures = findProperty("reactNativeArchitectures")
if (nfhArchitectures) {
    android.defaultConfig.ndk.abiFilters.addAll(nfhArchitectures.toString().split(",").collect { it.trim() })
}
`;
    return file;
  });
};

module.exports = createRunOncePlugin(withAppBuildGradleModified, "withAppBuildGradleModified", "1.0.0");
