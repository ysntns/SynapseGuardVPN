import React from 'react';
import TestRenderer from 'react-test-renderer';

// Mock setup
const mockSelectServer = jest.fn();
const mockSetVpnStatus = jest.fn();
const mockSetConnectedServer = jest.fn();

let mockState = {
  vpnState: {status: 'idle', server: null},
  selectedServer: null,
  selectServer: mockSelectServer,
  setVpnStatus: mockSetVpnStatus,
  setConnectedServer: mockSetConnectedServer,
};

// Mock stores
jest.mock('../../../stores', () => {
  const useVpnStore = jest.fn();
  (useVpnStore as any).getState = jest.fn();
  return { useVpnStore };
});

// Mock dependencies
jest.mock('../../../components', () => ({
  ServerListItem: jest.fn(() => null),
}));
jest.mock('react-native-vector-icons/MaterialCommunityIcons', () => 'Icon');

// Import after mocks
import {ServersScreen} from '../ServersScreen';
import {ServerListItem} from '../../../components';
import {useVpnStore} from '../../../stores';

const mockNavigation = {
  navigate: jest.fn(),
  goBack: jest.fn(),
  setOptions: jest.fn(),
  dispatch: jest.fn(),
  isFocused: jest.fn(() => true),
  addListener: jest.fn(),
  removeListener: jest.fn(),
} as any;
const mockRoute = { key: 'Servers', name: 'Servers' } as any;

describe('ServersScreen Performance', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockState = {
      vpnState: {status: 'idle', server: null},
      selectedServer: null,
      selectServer: mockSelectServer,
      setVpnStatus: mockSetVpnStatus,
      setConnectedServer: mockSetConnectedServer,
    };
    (useVpnStore as unknown as jest.Mock).mockImplementation(() => mockState);
    (useVpnStore.getState as jest.Mock).mockImplementation(() => mockState);
  });

  it('re-renders list items unnecessarily', () => {
    let testRenderer: any;

    // 1. Initial Render
    TestRenderer.act(() => {
      testRenderer = TestRenderer.create(
        <ServersScreen navigation={mockNavigation} route={mockRoute} />
      );
    });

    const initialRenderCount = (ServerListItem as jest.Mock).mock.calls.length;
    console.log(`Initial Render Count: ${initialRenderCount}`);

    expect(initialRenderCount).toBeGreaterThan(0);

    // 2. Update store state (change something that shouldn't affect list items)
    // Changing vpnState.status to 'connecting'
    mockState = {
      ...mockState,
      vpnState: {status: 'connecting', server: null} as any,
    };
    (useVpnStore as unknown as jest.Mock).mockImplementation(() => mockState);
    (useVpnStore.getState as jest.Mock).mockImplementation(() => mockState);

    // Force update
    TestRenderer.act(() => {
      testRenderer.update(<ServersScreen navigation={mockNavigation} route={mockRoute} />);
    });

    const totalRenderCount = (ServerListItem as jest.Mock).mock.calls.length;
    const reRenderCount = totalRenderCount - initialRenderCount;
    console.log(`Re-render Count: ${reRenderCount}`);

    // With optimization, reRenderCount should be 0.
    // Without optimization, it was 9.
  });
});
