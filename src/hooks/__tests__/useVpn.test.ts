import { renderHook, act } from '@testing-library/react-native';
import { useVpn } from '../useVpn';
import { VpnService } from '../../services/VpnService';
import { useVpnStore } from '../../stores';

// Mock dependencies
jest.mock('../../services/VpnService', () => ({
  VpnService: {
    getStats: jest.fn(),
    addStateListener: jest.fn(() => jest.fn()),
    addStatsListener: jest.fn(() => jest.fn()),
    connect: jest.fn(),
    disconnect: jest.fn(),
  },
}));

jest.mock('../../stores', () => ({
  useVpnStore: jest.fn(),
}));

describe('useVpn Performance Issue', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.clearAllMocks();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('should optimize polling by waiting for the previous request to complete', async () => {
    const mockUpdateStats = jest.fn();
    (useVpnStore as unknown as jest.Mock).mockReturnValue({
      vpnState: { status: 'connected' },
      stats: {},
      selectedServer: null,
      setVpnStatus: jest.fn(),
      setConnectedServer: jest.fn(),
      disconnect: jest.fn(),
      updateStats: mockUpdateStats,
    });

    // Mock getStats to take 1500ms (longer than the 1000ms interval)
    (VpnService.getStats as jest.Mock).mockImplementation(async () => {
      await new Promise(resolve => setTimeout(resolve, 1500));
      return {};
    });

    renderHook(() => useVpn());

    // Advance time by 3100ms
    // With setInterval (Current):
    // t=1000: call 1 starts
    // t=2000: call 2 starts
    // t=3000: call 3 starts
    // Total 3 calls initiated.

    // With recursive setTimeout (Expected Fix):
    // t=0: Effect runs.
    // t=1000: call 1 starts.
    // t=2500: call 1 finishes. Next schedule in 1000ms.
    // t=3500: call 2 starts.
    // So at t=3100, only 1 call should have happened.

    await act(async () => {
        jest.advanceTimersByTime(3100);
    });

    // We expect 1 call if optimized, 3 calls if not.
    // Since we haven't fixed it yet, this test should FAIL.
    expect(VpnService.getStats).toHaveBeenCalledTimes(1);
  });
});
