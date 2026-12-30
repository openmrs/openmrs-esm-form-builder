import type { RenderType } from '@openmrs/esm-form-engine-lib';

export const questionTypes = [
  'control',
  'encounterDatetime',
  'encounterLocation',
  'encounterProvider',
  'encounterRole',
  'obs',
  'obsGroup',
  'patientIdentifier',
  'personAttribute',
  'testOrder',
  'programState',
] as const;

export const questionTypeOptions = [
  'concept',
  'conceptMappings',
  'answers',
  'selectableOrders',
  'identifierType',
  'programUuid',
  'workflowUuid',
  'attributeType',
] as const;

export type QuestionTypeOption = (typeof questionTypeOptions)[number];

export type QuestionType = (typeof questionTypes)[number];

export const renderingTypes: Array<RenderType> = [
  'checkbox',
  'checkbox-searchable',
  'content-switcher',
  'date',
  'datetime',
  'drug',
  'encounter-location',
  'encounter-provider',
  'encounter-role',
  'fixed-value',
  'file',
  'group',
  'number',
  'problem',
  'radio',
  'repeating',
  'select',
  'text',
  'textarea',
  'toggle',
  'ui-select-extended',
  'workspace-launcher',
  'markdown',
  'extension-widget',
  'select-concept-answers',
];

export const renderTypeOptions: Record<QuestionType, Array<RenderType>> = {
  control: ['text', 'markdown'],
  encounterDatetime: ['date', 'datetime'],
  encounterLocation: ['ui-select-extended'],
  encounterProvider: ['ui-select-extended'],
  encounterRole: ['ui-select-extended'],
  obs: renderingTypes,
  obsGroup: ['group', 'repeating'],
  personAttribute: ['text', 'select', 'date', 'radio', 'checkbox', 'textarea', 'toggle', 'ui-select-extended'],
  testOrder: ['group', 'repeating'],
  patientIdentifier: ['text'],
  programState: ['select'],
};

export const questionTypeOptionFields: Partial<Record<QuestionType, Array<QuestionTypeOption>>> = {
  obs: ['concept', 'conceptMappings', 'answers'],
  obsGroup: ['concept', 'conceptMappings'],
  testOrder: ['concept', 'conceptMappings', 'selectableOrders'],
  patientIdentifier: ['identifierType'],
  programState: ['programUuid', 'workflowUuid', 'answers'],
  personAttribute: ['attributeType', 'answers'],
};
