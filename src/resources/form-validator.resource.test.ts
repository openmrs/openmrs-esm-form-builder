import { describe, expect, it, vi } from 'vitest';
import { type FetchResponse, openmrsFetch } from '@openmrs/esm-framework';
import type { TFunction } from 'i18next';
import type { Schema } from '@types';
import { handleFormValidation } from './form-validator.resource';

const mockOpenmrsFetch = vi.mocked(openmrsFetch);
const t = ((key: string, fallback: string) => fallback) as unknown as TFunction;

function formWithQuestions(questions: Array<Record<string, unknown>>) {
  return {
    name: 'Test form',
    pages: [{ label: 'Page', sections: [{ label: 'Section', questions }] }],
  } as unknown as Schema;
}

describe('handleFormValidation', () => {
  it('does not ask for a concept on questions that are not saved as obs', async () => {
    mockOpenmrsFetch.mockResolvedValue({ data: { uuid: 'identifier-type-uuid' } } as FetchResponse);

    const [errors] = await handleFormValidation(
      formWithQuestions([
        { id: 'visitDate', type: 'encounterDatetime', questionOptions: { rendering: 'date' } },
        { id: 'location', type: 'encounterLocation', questionOptions: { rendering: 'ui-select-extended' } },
        { id: 'provider', type: 'encounterProvider', questionOptions: { rendering: 'ui-select-extended' } },
        { id: 'role', type: 'encounterRole', questionOptions: { rendering: 'ui-select-extended' } },
        {
          id: 'identifier',
          type: 'patientIdentifier',
          questionOptions: { rendering: 'text', identifierType: 'identifier-type-uuid' },
        },
        {
          id: 'state',
          type: 'programState',
          questionOptions: { rendering: 'select', programUuid: 'program-uuid', workflowUuid: 'workflow-uuid' },
        },
        { id: 'note', type: 'control', questionOptions: { rendering: 'markdown' }, value: ['Fill in every field'] },
        { id: 'oldNote', type: 'obs', questionOptions: { rendering: 'markdown' }, value: ['Fill in every field'] },
      ]),
      {},
      t,
    );

    expect(errors).toEqual([]);
  });

  it('asks for a concept on an obs question without one', async () => {
    const [errors] = await handleFormValidation(
      formWithQuestions([{ id: 'weight', type: 'obs', questionOptions: { rendering: 'number' } }]),
      {},
      t,
    );

    expect(errors.map((error) => error.errorMessage)).toEqual(['No UUID']);
  });
});
