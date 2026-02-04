
import React from 'react';
import {TouchableOpacity, Text} from 'react-native';
import renderer from 'react-test-renderer';
import {SplitTunnelScreen} from '../SplitTunnelScreen';
import {useSettingsStore} from '../../../stores';

// Mock the store
jest.mock('../../../stores', () => ({
  useSettingsStore: jest.fn(),
}));

// Mock navigation
const mockNavigation = {
  goBack: jest.fn(),
  navigate: jest.fn(),
} as any;

const mockRoute = {} as any;

describe('SplitTunnelScreen Performance', () => {
  it('calls setExcludedApps once when "Exclude All" is pressed', () => {
    const addExcludedApp = jest.fn();
    const setExcludedApps = jest.fn();
    const settings = { excludedApps: [] };

    (useSettingsStore as unknown as jest.Mock).mockReturnValue({
      settings,
      addExcludedApp,
      setExcludedApps, // Ensure this is available even if not used yet
      removeExcludedApp: jest.fn(),
    });

    const component = renderer.create(
      <SplitTunnelScreen navigation={mockNavigation} route={mockRoute} />
    );

    const root = component.root;

    // Find the "Exclude All" button
    // It's a TouchableOpacity containing a Text with "Exclude All"
    const buttons = root.findAllByType(TouchableOpacity);
    const excludeAllBtn = buttons.find(btn => {
      try {
        // Look for Text child
        const textChild = btn.findByType(Text);
        return textChild.props.children === 'Exclude All';
      } catch (e) {
        return false;
      }
    });

    if (!excludeAllBtn) {
      throw new Error('Could not find "Exclude All" button');
    }

    // Trigger onPress
    excludeAllBtn.props.onPress();

    // Expect setExcludedApps to be called once with all apps
    expect(setExcludedApps).toHaveBeenCalledTimes(1);
    expect(addExcludedApp).not.toHaveBeenCalled();

    // Verify the arguments passed to setExcludedApps
    const calledArgs = setExcludedApps.mock.calls[0][0];
    // There are 15 mock apps.
    expect(calledArgs.length).toBe(15);
    // Check if some expected package names are present
    expect(calledArgs).toContain('com.google.chrome');
    expect(calledArgs).toContain('org.telegram.messenger');
  });
});
