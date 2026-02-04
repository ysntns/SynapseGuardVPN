import React from 'react';
import {create, act} from 'react-test-renderer';
import {SplitTunnelScreen} from '../SplitTunnelScreen';
import {useSettingsStore} from '../../../stores/settingsStore';
import {Switch} from 'react-native';

// Mock navigation
const mockNavigation = {
  goBack: jest.fn(),
  navigate: jest.fn(),
} as any;

const mockRoute = {
  key: 'SplitTunnel',
  name: 'SplitTunnel',
} as any;

describe('SplitTunnelScreen Performance', () => {
  beforeEach(() => {
    // Reset store state if needed, though toggle is fine
  });

  it('maintains referential equality of inline functions on re-render', () => {
    // 1. Initial Render
    let renderer;
    act(() => {
      renderer = create(
        <SplitTunnelScreen navigation={mockNavigation} route={mockRoute} />
      );
    });

    const root = renderer.root;

    // Find the first Switch component
    // Note: We use findAllByType(Switch) to find the Switch components rendered by FlatList items
    const switches = root.findAllByType(Switch);
    expect(switches.length).toBeGreaterThan(0);

    const firstSwitch = switches[0];
    const initialOnValueChange = firstSwitch.props.onValueChange;

    // 2. Trigger Re-render
    // Update a setting that doesn't affect the list data but triggers component re-render
    act(() => {
      useSettingsStore.getState().toggleNotifications();
    });

    // 3. Capture new prop
    const switchesAfter = root.findAllByType(Switch);
    const firstSwitchAfter = switchesAfter[0];
    const newOnValueChange = firstSwitchAfter.props.onValueChange;

    // 4. Assert Equality
    // With optimization, onValueChange should be stable.
    expect(newOnValueChange).toBe(initialOnValueChange);
  });
});
