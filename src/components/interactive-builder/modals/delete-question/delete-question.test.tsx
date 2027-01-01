import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { showSnackbar } from '@openmrs/esm-framework';
import type { FormField } from '@openmrs/esm-form-engine-lib';
import type { Schema } from '@types';
import DeleteQuestionModal from './delete-question.modal';

const mockShowSnackbar = vi.mocked(showSnackbar);

const createQuestion = (id: string, questions?: Array<FormField>): FormField => ({
  id,
  label: id,
  type: questions ? 'obsGroup' : 'obs',
  questionOptions: { rendering: questions ? 'group' : 'text' },
  ...(questions && { questions }),
});

const createSchema = () =>
  ({
    name: 'Test form',
    pages: [
      {
        label: 'Page',
        sections: [
          {
            label: 'Section',
            isExpanded: 'true',
            questions: [
              createQuestion('first'),
              createQuestion('group', [createQuestion('systolic'), createQuestion('diastolic')]),
            ],
          },
        ],
      },
    ],
  }) as unknown as Schema;

async function deleteQuestion(schema: Schema, questionIndex: number, subQuestionIndex?: number) {
  const user = userEvent.setup();
  const onSchemaChange = vi.fn();
  const question = schema.pages[0].sections[0].questions[questionIndex];

  render(
    <DeleteQuestionModal
      closeModal={vi.fn()}
      onSchemaChange={onSchemaChange}
      pageIndex={0}
      question={subQuestionIndex == null ? question : question.questions[subQuestionIndex]}
      questionIndex={questionIndex}
      schema={schema}
      sectionIndex={0}
      showModal
      subQuestionIndex={subQuestionIndex}
    />,
  );
  await user.click(screen.getByRole('button', { name: /delete question/i }));

  return {
    getSchema: (): Schema => onSchemaChange.mock.lastCall[0],
    undo: () => mockShowSnackbar.mock.lastCall[0].onActionButtonClick(),
  };
}

describe('DeleteQuestionModal', () => {
  it('puts a deleted question back in its place when the deletion is undone', async () => {
    const { getSchema, undo } = await deleteQuestion(createSchema(), 0);
    expect(getSchema().pages[0].sections[0].questions.map(({ id }) => id)).toEqual(['group']);

    undo();
    expect(getSchema()).toEqual(createSchema());
  });

  it('puts a deleted grouped question back in its group when the deletion is undone', async () => {
    const { getSchema, undo } = await deleteQuestion(createSchema(), 1, 0);
    expect(getSchema().pages[0].sections[0].questions[1].questions.map(({ id }) => id)).toEqual(['diastolic']);

    undo();
    expect(getSchema()).toEqual(createSchema());
  });
});
