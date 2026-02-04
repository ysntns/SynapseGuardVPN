import { act } from 'react-test-renderer';
import React from 'react';
import TestRenderer from 'react-test-renderer';
import { useVpn } from '../useVpn';
import { useVpnStore } from '../../stores';
import { VpnService } from '../../services/VpnService';

// Mock VpnService
jest.mock('../../services/VpnService', () => ({
  VpnService: {
    addStateListener: jest.fn(() => jest.fn()),
    addStatsListener: jest.fn(() => jest.fn()),
    getStats: jest.fn(() => Promise.resolve({
        bytesReceived: 0,
        bytesSent: 0,
        packetsReceived: 0,
        packetsSent: 0,
        duration: 0,
        downloadSpeedBps: 0,
        uploadSpeedBps: 0,
        sessionStartTime: 0,
    })),
    connect: jest.fn(),
    disconnect: jest.fn(),
  },
}));

const TestComponent = () => {
  useVpn();
  return null;
};

describe('useVpn Benchmark', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    useVpnStore.setState({
      vpnState: { status: 'idle' },
      stats: {
        bytesReceived: 0,
        bytesSent: 0,
        packetsReceived: 0,
        packetsSent: 0,
        duration: 0,
        downloadSpeedBps: 0,
        uploadSpeedBps: 0,
        sessionStartTime: 0,
      },
    });
    jest.clearAllMocks();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('Benchmark: Polling frequency', async () => {
    // Mount component
    await act(async () => {
      TestRenderer.create(<TestComponent />);
    });

    // Set connected state to trigger the polling effect
    act(() => {
        useVpnStore.getState().setVpnStatus('connected');
    });

    // Advance time by 3 seconds
    await act(async () => {
      jest.advanceTimersByTime(3000);
    });

    // Check calls
    // It polls every 1000ms. So roughly 3 calls.
    // Optimization: Should be 0 calls now as polling is removed.
    expect(VpnService.getStats).toHaveBeenCalledTimes(0);
  });

  it('Verification: Event updates', async () => {
    let statsCallback: any;
    (VpnService.addStatsListener as jest.Mock).mockImplementation((cb) => {
        statsCallback = cb;
        return jest.fn();
    });

    // Mount component
    await act(async () => {
      TestRenderer.create(<TestComponent />);
    });

    // Trigger update
    const newStats = {
        bytesReceived: 100,
        bytesSent: 200,
        packetsReceived: 10,
        packetsSent: 20,
        duration: 5,
        downloadSpeedBps: 1000,
        uploadSpeedBps: 2000,
        sessionStartTime: 123456789,
    };

    act(() => {
        if (statsCallback) {
            statsCallback(newStats);
        }
    });

    // Check store state
    expect(useVpnStore.getState().stats).toEqual(expect.objectContaining(newStats));
  });
});
