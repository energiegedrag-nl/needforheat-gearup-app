const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

config.resolver.disableHierarchicalLookup = true;

// @rneui/base refers to every icon set of react-native-vector-icons, so all their fonts (about 1.5 MB) ended up in
// the app. Only the sets in icon-sets.json are bundled; any other set resolves to MaterialIcons. To use another set,
// add it there (src/lib/iconSets.test.tsx checks this). babel-preset-expo may rename the package, hence both names.
const iconSets = require('./icon-sets.json');
const ICON_SET = /^(react-native-vector-icons|@expo\/vector-icons)\/([A-Z]\w*)$/;

// use-latest-callback >= 0.2.4 exposes an ESM wrapper (esm.mjs) through package exports. Under
// Expo SDK 54 its default export comes out undefined, so React Navigation 6 crashed at startup in
// PreventRemoveProvider ("undefined is not a function"). Use the CommonJS build next to it instead.
config.resolver.resolveRequest = (context, moduleName, platform) => {
  const iconSet = moduleName.match(ICON_SET);
  if (iconSet && !iconSets.includes(iconSet[2])) {
    return context.resolveRequest(context, `${iconSet[1]}/MaterialIcons`, platform);
  }
  const result = context.resolveRequest(context, moduleName, platform);
  if (
    result.type === 'sourceFile' &&
    result.filePath.split(path.sep).join('/').endsWith('/use-latest-callback/esm.mjs')
  ) {
    return { type: 'sourceFile', filePath: path.join(path.dirname(result.filePath), 'lib', 'src', 'index.js') };
  }
  return result;
};

module.exports = config;
