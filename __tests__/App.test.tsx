import React from 'react';
import renderer from 'react-test-renderer';
import App from '../App';

// Mock the RootNavigator
jest.mock('../src/navigation', () => ({
  RootNavigator: () => null,
}));

// Mock NavigationContainer to avoid native dependencies issues in tests
jest.mock('@react-navigation/native', () => {
  const actualNav = jest.requireActual('@react-navigation/native');
  return {
    ...actualNav,
    NavigationContainer: ({children}: any) => <>{children}</>,
  };
});

test('renders correctly', () => {
  renderer.create(<App />);
});
