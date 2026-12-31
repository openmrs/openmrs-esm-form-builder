import { restBaseUrl, useOpenmrsFetchAll } from '@openmrs/esm-framework';
import type { PatientIdentifierType } from '@types';

export function usePatientIdentifierTypes() {
  const customRepresentation = 'custom:(uuid,display,name,description)';
  const url = `${restBaseUrl}/patientidentifiertype?v=${customRepresentation}`;

  const { data, error, isLoading } = useOpenmrsFetchAll<PatientIdentifierType>(url);

  return {
    patientIdentifierTypes: data ?? [],
    patientIdentifierTypeLookupError: error,
    isLoadingPatientIdentifierTypes: isLoading,
  };
}
