import React from 'react';
import { vi, describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { FormField, FormSchema } from '@openmrs/esm-form-engine-lib';
import QuestionModal from './question.modal';

// The question type inputs look up concepts and other metadata from the backend; these tests
// only cover the question form and when the modal lets a question be saved.
vi.mock('./question-form/question-types/question-type.component', () => ({ default: () => null }));

const childQuestion: FormField = {
  id: 'weight',
  label: 'Weight',
  type: 'control',
  questionOptions: { rendering: 'text' },
};

const buildSchema = (questions: Array<FormField>): FormSchema =>
  ({
    name: 'Test form',
    pages: [{ label: 'Page', sections: [{ label: 'Section', isExpanded: 'true', questions }] }],
  }) as unknown as FormSchema;

const renderQuestionModal = (formField: FormField, schema: FormSchema) =>
  render(
    <QuestionModal
      formField={formField}
      schema={schema}
      closeModal={vi.fn()}
      onSchemaChange={vi.fn()}
      pageIndex={0}
      sectionIndex={0}
      questionIndex={0}
      resetIndices={vi.fn()}
    />,
  );

// The parent question's inputs come first; nested questions repeat the same labels.
const getQuestionTypeSelect = () => screen.getAllByLabelText(/question type/i)[0];
const getRenderingTypeSelect = () => screen.getAllByLabelText(/rendering type/i)[0];
const getSaveButton = () => screen.getByRole('button', { name: /save/i });

describe('QuestionModal', () => {
  it('does not save a question with a group rendering type its question type cannot use', async () => {
    const user = userEvent.setup();
    const formField: FormField = {
      id: 'notes',
      label: 'Notes',
      type: 'control',
      questionOptions: { rendering: 'repeating' },
    };
    renderQuestionModal(formField, buildSchema([formField]));

    expect(getRenderingTypeSelect()).toHaveValue('');
    expect(getSaveButton()).toBeDisabled();

    await user.selectOptions(getRenderingTypeSelect(), 'text');

    expect(getSaveButton()).toBeEnabled();
  });

  it.each([
    ['disables', 'notes', true],
    ['enables', 'vitals', false],
  ])('%s Save after an obsGroup with nested questions becomes a control with id %s', async (_, id, isDuplicate) => {
    const user = userEvent.setup();
    const obsGroup: FormField = {
      id,
      label: 'Vitals',
      type: 'obsGroup',
      questionOptions: { rendering: 'group' },
      questions: [childQuestion],
    };
    const otherQuestion: FormField = { id: 'notes', type: 'control', questionOptions: { rendering: 'text' } };
    renderQuestionModal(obsGroup, buildSchema([obsGroup, otherQuestion]));

    await user.selectOptions(getQuestionTypeSelect(), 'control');
    await user.selectOptions(getRenderingTypeSelect(), 'text');

    // The nested questions aren't saved with a control, so the duplicate id check applies
    expect(getSaveButton()).toHaveProperty('disabled', isDuplicate);
  });

  it('only shows nested questions while the question type can group them', async () => {
    const user = userEvent.setup();
    const obsGroup: FormField = {
      id: 'vitals',
      label: 'Vitals',
      type: 'obsGroup',
      questionOptions: { rendering: 'group' },
      questions: [childQuestion],
    };
    renderQuestionModal(obsGroup, buildSchema([obsGroup]));

    expect(screen.getByRole('button', { name: 'Weight' })).toBeInTheDocument();

    await user.selectOptions(getQuestionTypeSelect(), 'control');
    expect(screen.queryByRole('button', { name: 'Weight' })).not.toBeInTheDocument();

    await user.selectOptions(getQuestionTypeSelect(), 'obsGroup');
    expect(screen.getByRole('button', { name: 'Weight' })).toBeInTheDocument();
  });
});
