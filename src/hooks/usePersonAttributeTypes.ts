import { restBaseUrl, useOpenmrsFetchAll } from '@openmrs/esm-framework';
import type { PersonAttributeType } from '@types';

export function usePersonAttributeTypes() {
  const customRepresentation = 'custom:(uuid,display,format,concept)';
  const url = `${restBaseUrl}/personattributetype?v=${customRepresentation}`;

  const { data, error, isLoading } = useOpenmrsFetchAll<PersonAttributeType>(url);

  return {
    personAttributeTypes: data ?? [],
    personAttributeTypeLookupError: error,
    isLoadingPersonAttributeTypes: isLoading,
  };
}
