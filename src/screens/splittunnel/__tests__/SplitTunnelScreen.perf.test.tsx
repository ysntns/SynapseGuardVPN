import React from 'react';
import {create, act} from 'react-test-renderer';
import {SplitTunnelScreen} from '../SplitTunnelScreen';
import * as SettingsStoreModule from '../../../stores/settingsStore';

// Mock navigation
const mockNavigation = {
  goBack: jest.fn(),
  navigate: jest.fn(),
} as any;

// Capture the store actions/state accessor before spying
const storeApi = SettingsStoreModule.useSettingsStore;

describe('SplitTunnelScreen Performance', () => {
  let useSettingsStoreSpy: jest.SpyInstance;

  beforeEach(() => {
    storeApi.getState().resetSettings();
    try {
      useSettingsStoreSpy = jest.spyOn(SettingsStoreModule, 'useSettingsStore');
    } catch (e) {
      console.warn('Spy failed', e);
    }
  });

  afterEach(() => {
    if (useSettingsStoreSpy) {
      useSettingsStoreSpy.mockRestore();
    }
  });

  it('does NOT re-render when unrelated settings change (optimized)', () => {
    // Initial render
    act(() => {
      create(<SplitTunnelScreen navigation={mockNavigation} route={{} as any} />);
    });

    const initialCallCount = useSettingsStoreSpy.mock.calls.length;
    expect(initialCallCount).toBeGreaterThan(0);

    // Update unrelated setting (language)
    act(() => {
      storeApi.getState().setLanguage('es');
    });

    const afterUpdateCallCount = useSettingsStoreSpy.mock.calls.length;

    console.log(`Hook calls: Initial=${initialCallCount}, After=${afterUpdateCallCount}`);

    // OPTIMIZED BEHAVIOR: It SHOULD NOT re-render
    expect(afterUpdateCallCount).toBe(initialCallCount);
  });
});
