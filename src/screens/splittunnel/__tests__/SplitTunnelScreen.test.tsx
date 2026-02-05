import React from 'react';
import renderer from 'react-test-renderer';
import {SplitTunnelScreen} from '../SplitTunnelScreen';

// Mock navigation
const mockNavigation = {
  goBack: jest.fn(),
  navigate: jest.fn(),
  setOptions: jest.fn(),
  addListener: jest.fn(),
};

const mockRoute = {
  key: 'key',
  name: 'SplitTunnel',
  params: undefined,
};

// Mock stores
const mockAddExcludedApp = jest.fn();
const mockRemoveExcludedApp = jest.fn();
const mockSettings = {
  excludedApps: [],
  killSwitch: true,
  autoConnect: false,
  splitTunneling: false,
  preferredProtocol: 'wireguard',
  customDns: [],
  darkMode: true,
  notifications: true,
  language: 'en',
};

jest.mock('../../../stores', () => ({
  useSettingsStore: () => ({
    settings: mockSettings,
    addExcludedApp: mockAddExcludedApp,
    removeExcludedApp: mockRemoveExcludedApp,
  }),
}));

describe('SplitTunnelScreen', () => {
  it('renders correctly', () => {
    const tree = renderer.create(
      <SplitTunnelScreen
        navigation={mockNavigation as any}
        route={mockRoute as any}
      />,
    ).toJSON();
    expect(tree).toBeDefined();
  });
});
