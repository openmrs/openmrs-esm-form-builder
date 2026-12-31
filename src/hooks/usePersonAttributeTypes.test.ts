import { vi, describe, it, expect, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { type FetchResponse, openmrsFetch } from '@openmrs/esm-framework';
import { fetchAllPagesWithMockedOpenmrsFetch } from '@tools/test-helpers';
import { usePersonAttributeTypes } from './usePersonAttributeTypes';

const mockedOpenmrsFetch = vi.mocked(openmrsFetch);

describe('usePersonAttributeTypes', () => {
  beforeEach(() => {
    fetchAllPagesWithMockedOpenmrsFetch();
  });

  it('returns the person attribute types from every page of the paginated response', async () => {
    mockedOpenmrsFetch.mockImplementation((url: string) => {
      if (url.includes('startIndex=1')) {
        return Promise.resolve({
          data: { results: [{ uuid: 'second-page-attribute-type', display: 'Birthplace' }] },
        } as unknown as FetchResponse);
      }

      return Promise.resolve({
        data: {
          results: [{ uuid: 'first-page-attribute-type', display: 'Telephone Number' }],
          links: [{ rel: 'next', uri: 'http://localhost/openmrs/ws/rest/v1/personattributetype?startIndex=1' }],
        },
      } as unknown as FetchResponse);
    });

    const { result } = renderHook(() => usePersonAttributeTypes());

    await waitFor(() => expect(result.current.isLoadingPersonAttributeTypes).toBe(false));

    expect(result.current.personAttributeTypes).toEqual([
      { uuid: 'first-page-attribute-type', display: 'Telephone Number' },
      { uuid: 'second-page-attribute-type', display: 'Birthplace' },
    ]);
  });
});
