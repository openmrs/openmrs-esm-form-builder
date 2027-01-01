import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { InlineNotification, MultiSelect, Stack } from '@carbon/react';
import { DndContext, type DragEndEvent } from '@dnd-kit/core';
import { arrayMove, SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { useTranslation } from 'react-i18next';
import { fetchConceptById } from '@resources/concept.resource';
import type { Concept } from '@types';
import { useFormField } from '../../../../form-field-context';
import ConceptSearch from '../../../common/concept-search/concept-search.component';
import { SortableTag } from '../../../common/sortable-tag/sortable-tag.component';
import styles from './select-answers.scss';

interface AnswerItem {
  id: string;
  text: string;
}

const SelectAnswers: React.FC = () => {
  const { t } = useTranslation();
  const { formField, concept, setFormField } = useFormField();
  const [addedAnswers, setAddedAnswers] = useState<AnswerItem[]>([]);
  const [invalidAnswerIds, setInvalidAnswerIds] = useState<string[]>([]);
  const initializedConceptUuid = useRef<string | null>(null);

  // Reset the additionally selected answers when the concept changes
  useEffect(() => {
    if (!concept) {
      setAddedAnswers([]);
    }
  }, [concept]);

  // Initialize the selected answers to the concept's answers, once per concept.
  // The once-per-concept guard keeps a cleared selection cleared instead of
  // re-selecting every answer whenever the answers list becomes empty.
  useEffect(() => {
    if (!concept || initializedConceptUuid.current === concept.uuid) {
      return;
    }
    initializedConceptUuid.current = concept.uuid;

    if (concept.answers?.length && !formField.questionOptions?.answers?.length) {
      const initialAnswers = concept.answers.map((answer) => ({
        concept: answer.uuid,
        label: answer.display,
      }));

      setFormField((prevField) => ({
        ...prevField,
        questionOptions: {
          ...prevField.questionOptions,
          answers: initialAnswers,
        },
      }));
    }
  }, [concept, formField.questionOptions?.answers, setFormField]);

  const selectedAnswers = useMemo(() => {
    const answers =
      formField.questionOptions?.answers?.map((answer) => ({
        id: answer.concept,
        text: answer.label,
      })) ?? [];
    // Filter out any answers that are in addedAnswers
    return answers.filter((answer) => !addedAnswers.some((added) => added.id === answer.id));
  }, [formField.questionOptions?.answers, addedAnswers]);

  const handleSelectAnswers = useCallback(
    ({ selectedItems }: { selectedItems: Array<AnswerItem> }) => {
      const selected = selectedItems.filter((answer) => answer.id !== 'select-all');

      setFormField((prevField) => {
        const currentAnswers = prevField.questionOptions?.answers || [];
        // An answer can have more properties, such as `hide`, so reuse the one in the form. Answers that only
        // have concept mappings have no concept, so tell those apart by their label.
        const findCurrentAnswer = ({ id, text }: AnswerItem) =>
          currentAnswers.find(({ concept, label }) => (id ? concept === id : !concept && label === text));
        const mappedAnswers = [
          ...selected.map((answer) => findCurrentAnswer(answer) ?? { concept: answer.id, label: answer.text }),
          // Added answers have their own list, so the selection doesn't include them
          ...currentAnswers.filter(
            ({ concept }) =>
              addedAnswers.some(({ id }) => id === concept) && !selected.some(({ id }) => id === concept),
          ),
        ];
        if (JSON.stringify(currentAnswers) === JSON.stringify(mappedAnswers)) {
          return prevField;
        }
        return {
          ...prevField,
          questionOptions: {
            ...prevField.questionOptions,
            answers: mappedAnswers,
          },
        };
      });
    },
    [addedAnswers, setFormField],
  );

  const handleSelectAdditionalAnswer = useCallback(
    (concept: Concept) => {
      const newAnswer = { id: concept.uuid, text: concept.display };
      const answerExistsInSelected = selectedAnswers.some((answer) => answer.id === newAnswer.id);
      const answerExistsInAdded = addedAnswers.some((answer) => answer.id === newAnswer.id);
      if (!answerExistsInSelected && !answerExistsInAdded) {
        setAddedAnswers((prevAnswers) => [...prevAnswers, newAnswer]);
        setFormField((prevFormField) => {
          const existingAnswers = prevFormField.questionOptions?.answers ?? [];
          existingAnswers.push({ concept: concept.uuid, label: concept.display });
          return {
            ...prevFormField,
            questionOptions: {
              ...prevFormField.questionOptions,
              answers: existingAnswers,
            },
          };
        });
      }
    },
    [selectedAnswers, addedAnswers, setFormField],
  );

  const handleDeleteAdditionalAnswer = useCallback(
    (id: string) => {
      setAddedAnswers((prevAnswers) => prevAnswers.filter((answer) => answer.id !== id));
      setFormField((prevFormField) => {
        const selectedAnswers = prevFormField.questionOptions?.answers ?? [];
        return {
          ...prevFormField,
          questionOptions: {
            ...prevFormField.questionOptions,
            answers: selectedAnswers.filter((answer) => answer.concept !== id),
          },
        };
      });
    },
    [setFormField],
  );

  const answerItems = useMemo(() => {
    // Convert answers from the concept to items format
    const conceptAnswerItems =
      concept?.answers?.map((answer) => ({
        id: answer.uuid,
        text: answer.display,
      })) ?? [];

    const formFieldAnswers = formField.questionOptions?.answers ?? [];

    // If no answers from concept but we have form field answers, use those
    if (conceptAnswerItems.length === 0 && formFieldAnswers.length > 0) {
      return [
        ...formFieldAnswers.map((answer) => ({
          id: answer.concept,
          text: answer.label,
        })),
        {
          id: 'select-all',
          text: t('selectAllOptions', 'Select all options'),
          isSelectAll: true,
        },
      ];
    }

    const formFieldAnswerLabelsMap = new Map(formFieldAnswers.map((answer) => [answer.concept, answer.label]));

    const answersFromConceptWithLabelsFromFormField = conceptAnswerItems.map((item) => ({
      id: item.id,
      text: formFieldAnswerLabelsMap.get(item.id) ?? item.text,
    }));

    const additionalAnswers = formFieldAnswers
      .filter((answer) => !conceptAnswerItems.some((item) => item.id === answer.concept))
      .map((answer) => ({
        id: answer.concept,
        text: answer.label,
      }));

    return [
      ...answersFromConceptWithLabelsFromFormField,
      ...additionalAnswers,
      {
        id: 'select-all',
        text: t('selectAllOptions', 'Select all options'),
        isSelectAll: true,
      },
    ];
  }, [concept?.answers, formField.questionOptions?.answers, t]);

  const validateAnswers = useCallback(async () => {
    if (!answerItems.length) {
      setInvalidAnswerIds([]);
      return;
    }

    const originalAnswerIds = new Set((concept?.answers || []).map((ans) => ans.uuid));
    const invalidIds: string[] = [];
    // Filter out the 'select-all' option before validation
    const uniqueAnswers = Array.from(
      new Map(answerItems.filter((a) => a.id !== 'select-all').map((a) => [a.id, a])).values(),
    );

    for (const answer of uniqueAnswers) {
      if (!originalAnswerIds.has(answer.id)) {
        try {
          const res = await fetchConceptById(answer.id);
          if (!(res?.data?.uuid === answer.id)) {
            invalidIds.push(answer.id);
          }
        } catch (error) {
          invalidIds.push(answer.id);
        }
      }
    }

    setInvalidAnswerIds(invalidIds);
  }, [answerItems, concept]);

  useEffect(() => {
    if (concept?.answers?.length) {
      validateAnswers();
    }
  }, [answerItems, concept, validateAnswers]);

  const convertAnswerItemsToString = useCallback((item: AnswerItem) => item.text, []);

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      const { active, over } = event;
      if (!over) return;

      if (active.id !== over.id) {
        setFormField((prevFormField) => {
          const currentAnswers = prevFormField.questionOptions?.answers ?? [];
          const oldIndex = currentAnswers.findIndex((a) => a.concept === active.id);
          const newIndex = currentAnswers.findIndex((a) => a.concept === over.id);
          if (oldIndex === -1 || newIndex === -1) return prevFormField;

          const reordered = arrayMove(currentAnswers, oldIndex, newIndex);
          return {
            ...prevFormField,
            questionOptions: {
              ...prevFormField.questionOptions,
              answers: reordered,
            },
          };
        });
      }
    },
    [setFormField],
  );

  /**
   * Reordering additional answers by drag & drop
   */
  const handleAdditionalDragEnd = useCallback(
    (event: DragEndEvent) => {
      const { active, over } = event;
      if (!over) return;

      if (active.id !== over.id) {
        setAddedAnswers((prev) => {
          const oldIndex = prev.findIndex((ans) => ans.id === active.id);
          const newIndex = prev.findIndex((ans) => ans.id === over.id);
          if (oldIndex === -1 || newIndex === -1) return prev;
          const reordered = arrayMove(prev, oldIndex, newIndex);
          return reordered;
        });
      }
    },
    [setAddedAnswers],
  );

  return (
    <Stack gap={5}>
      {answerItems.length > 1 && (
        <MultiSelect
          className={styles.multiSelect}
          direction="bottom"
          id="selectAnswers"
          items={answerItems}
          itemToString={convertAnswerItemsToString}
          label=""
          onChange={handleSelectAnswers}
          size="md"
          selectedItems={selectedAnswers}
          titleText={t('selectAnswersToDisplay', 'Select answers to display')}
        />
      )}

      {selectedAnswers.length > 0 && (
        <DndContext onDragEnd={handleDragEnd}>
          <SortableContext items={selectedAnswers} strategy={verticalListSortingStrategy}>
            <div>
              {selectedAnswers.map((answer) => (
                <SortableTag
                  key={answer.id}
                  id={answer.id}
                  text={answer.text}
                  isInvalid={invalidAnswerIds.includes(answer.id)}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}

      {/* Display an inline notification if any answer fails validation */}
      {invalidAnswerIds.length > 0 && (
        <InlineNotification
          kind="error"
          lowContrast
          className={styles.error}
          title={t('invalidAnswerConcept', 'Invalid Answer Concept Detected')}
          subtitle={t('answerConceptValidation', 'One or more selected answer concepts do not exist in the system. ')}
        />
      )}

      {concept && concept.datatype?.name === 'Coded' && (
        <>
          <ConceptSearch
            label={t('searchForAnswerConcept', 'Search for a concept to add as an answer')}
            onSelectConcept={handleSelectAdditionalAnswer}
            clearSearchAfterSelection={true}
          />
          {addedAnswers.length > 0 && (
            <DndContext onDragEnd={handleAdditionalDragEnd}>
              <SortableContext items={addedAnswers} strategy={verticalListSortingStrategy}>
                <div>
                  {addedAnswers.map((answer) => (
                    <SortableTag
                      key={answer.id}
                      id={answer.id}
                      text={answer.text}
                      onDelete={() => handleDeleteAdditionalAnswer(answer.id)}
                    />
                  ))}
                </div>
              </SortableContext>
            </DndContext>
          )}
        </>
      )}
    </Stack>
  );
};

export default SelectAnswers;
