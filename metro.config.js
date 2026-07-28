const {getDefaultConfig, mergeConfig} = require('@react-native/metro-config');
const exclusionList = require('metro-config/src/defaults/exclusionList');

/**
 * Metro configuration
 * https://reactnative.dev/docs/metro
 *
 * @type {import('metro-config').MetroConfig}
 */
const config = {
  resolver: {
    // Never crawl native build output — it's not JS source, and Metro's
    // file-map watcher racing against Gradle writing/deleting files there
    // during a release build causes ENOENT/EINVAL crashes.
    blockList: exclusionList([
      /android\/(app\/)?build\/.*/,
      /android\/\.gradle\/.*/,
      // node_modules/*/android/** — native module Java/Kotlin/C++/Gradle
      // source and build output, never contains JS, not worth crawling.
      /node_modules\/[^/]+\/android\/.*/,
      /ios\/build\/.*/,
    ]),
  },
};

module.exports = mergeConfig(getDefaultConfig(__dirname), config);
