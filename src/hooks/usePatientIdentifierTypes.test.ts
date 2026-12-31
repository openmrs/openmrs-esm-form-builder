import { vi, describe, it, expect, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { type FetchResponse, openmrsFetch } from '@openmrs/esm-framework';
import { fetchAllPagesWithMockedOpenmrsFetch } from '@tools/test-helpers';
import { usePatientIdentifierTypes } from './usePatientIdentifierTypes';

const mockedOpenmrsFetch = vi.mocked(openmrsFetch);

describe('usePatientIdentifierTypes', () => {
  beforeEach(() => {
    fetchAllPagesWithMockedOpenmrsFetch();
  });

  it('returns the identifier types from every page of the paginated response', async () => {
    mockedOpenmrsFetch.mockImplementation((url: string) => {
      if (url.includes('startIndex=1')) {
        return Promise.resolve({
          data: { results: [{ uuid: 'second-page-identifier-type', name: 'National ID' }] },
        } as unknown as FetchResponse);
      }

      return Promise.resolve({
        data: {
          results: [{ uuid: 'first-page-identifier-type', name: 'OpenMRS ID' }],
          links: [{ rel: 'next', uri: 'http://localhost/openmrs/ws/rest/v1/patientidentifiertype?startIndex=1' }],
        },
      } as unknown as FetchResponse);
    });

    const { result } = renderHook(() => usePatientIdentifierTypes());

    await waitFor(() => expect(result.current.isLoadingPatientIdentifierTypes).toBe(false));

    expect(result.current.patientIdentifierTypes).toEqual([
      { uuid: 'first-page-identifier-type', name: 'OpenMRS ID' },
      { uuid: 'second-page-identifier-type', name: 'National ID' },
    ]);
  });
});
