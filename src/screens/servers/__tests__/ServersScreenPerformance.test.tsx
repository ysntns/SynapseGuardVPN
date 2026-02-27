import React from 'react';
import {FlatList} from 'react-native';
import {act, create} from 'react-test-renderer';
import {ServersScreen} from '../ServersScreen';

// Mock navigation
const mockNavigation = {
  navigate: jest.fn(),
};

describe('ServersScreen Performance', () => {
  it('should have a stable renderItem prop across re-renders', () => {
    const component = create(
      <ServersScreen navigation={mockNavigation as any} route={{params: {}} as any} />
    );

    const flatList = component.root.findByType(FlatList);
    const initialRenderItem = flatList.props.renderItem;

    // Force re-render with same props
    act(() => {
      component.update(
        <ServersScreen navigation={mockNavigation as any} route={{params: {}} as any} />
      );
    });

    const updatedFlatList = component.root.findByType(FlatList);
    const updatedRenderItem = updatedFlatList.props.renderItem;

    expect(updatedRenderItem).toBe(initialRenderItem);
  });
});
