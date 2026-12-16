import { groupRenderingTypes, nestableQuestionTypes, questionTypes, renderTypeOptions } from '@constants';
import type { QuestionType } from '@constants';
import type { FormField } from '@openmrs/esm-form-engine-lib';

/**
 * Whether the question is rendered as `group`/`repeating` although its type can't hold
 * nested questions, e.g. an `obs` saved as `repeating` before those options were
 * restricted. The form engine can't render such a question, so it mustn't be saved as is.
 */
export function hasUnsupportedGroupRendering(formField: FormField): boolean {
  const rendering = formField.questionOptions?.rendering;
  const type = formField.type as QuestionType;
  return (
    groupRenderingTypes.includes(rendering) &&
    questionTypes.includes(type) &&
    !renderTypeOptions[type].includes(rendering)
  );
}

/**
 * Returns the question as it should be saved: without nested questions unless its type can
 * group them. The editor keeps children in the draft while the question type is being
 * changed, so switching back to a grouping type restores them; this makes sure the saved
 * schema doesn't keep orphaned children, e.g. an `obs` carrying the questions of a former
 * `obsGroup`.
 */
export function withoutOrphanedQuestions(formField: FormField): FormField {
  if (nestableQuestionTypes.includes(formField.type as QuestionType)) {
    return formField;
  }
  const { questions, ...fieldWithoutNestedQuestions } = formField;
  return fieldWithoutNestedQuestions;
}
