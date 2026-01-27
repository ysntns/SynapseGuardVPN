// Jest setup file
import 'react-native-gesture-handler/jestSetup';

// Mock react-native-reanimated
jest.mock('react-native-reanimated', () => {
  const Reanimated = require('react-native-reanimated/mock');
  Reanimated.default.call = () => {};
  return Reanimated;
});

// Silence the warning: Animated: `useNativeDriver` is not supported
// jest.mock('react-native/Libraries/Animated/NativeAnimatedHelper');

// Mock vector icons
jest.mock('react-native-vector-icons/MaterialCommunityIcons', () => 'Icon');

// Mock react-native-screens
jest.mock('react-native-screens', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    enableScreens: jest.fn(),
    Screen: ({ children }) => React.createElement(View, {}, children),
    ScreenContainer: ({ children }) => React.createElement(View, {}, children),
    ScreenStack: ({ children }) => React.createElement(View, {}, children),
    ScreenStackHeaderConfig: ({ children }) => React.createElement(View, {}, children),
    ScreenStackHeaderSubview: ({ children }) => React.createElement(View, {}, children),
    ScreenStackHeaderRightView: ({ children }) => React.createElement(View, {}, children),
    ScreenStackHeaderLeftView: ({ children }) => React.createElement(View, {}, children),
    ScreenStackHeaderTitleView: ({ children }) => React.createElement(View, {}, children),
    ScreenStackHeaderCenterView: ({ children }) => React.createElement(View, {}, children),
  };
});
