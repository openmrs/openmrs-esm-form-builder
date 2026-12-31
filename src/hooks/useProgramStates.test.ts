import { vi, describe, it, expect, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { type FetchResponse, openmrsFetch } from '@openmrs/esm-framework';
import { fetchAllPagesWithMockedOpenmrsFetch } from '@tools/test-helpers';
import { usePrograms } from './useProgramStates';

const mockedOpenmrsFetch = vi.mocked(openmrsFetch);

describe('usePrograms', () => {
  beforeEach(() => {
    fetchAllPagesWithMockedOpenmrsFetch();
  });

  it('returns the programs from every page of the paginated response', async () => {
    mockedOpenmrsFetch.mockImplementation((url: string) => {
      if (url.includes('startIndex=1')) {
        return Promise.resolve({
          data: { results: [{ uuid: 'second-page-program', name: 'TB Program' }] },
        } as unknown as FetchResponse);
      }

      return Promise.resolve({
        data: {
          results: [{ uuid: 'first-page-program', name: 'HIV Care and Treatment' }],
          links: [{ rel: 'next', uri: 'http://localhost/openmrs/ws/rest/v1/program?startIndex=1' }],
        },
      } as unknown as FetchResponse);
    });

    const { result } = renderHook(() => usePrograms());

    await waitFor(() => expect(result.current.isLoadingPrograms).toBe(false));

    expect(result.current.programs).toEqual([
      { uuid: 'first-page-program', name: 'HIV Care and Treatment' },
      { uuid: 'second-page-program', name: 'TB Program' },
    ]);
  });
});
