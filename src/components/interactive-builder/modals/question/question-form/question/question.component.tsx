import React, { useCallback, useState } from 'react';
import { Button, RadioButton, RadioButtonGroup, Select, SelectItem, Stack, TextInput } from '@carbon/react';
import { useTranslation } from 'react-i18next';
import RenderTypeComponent from '../rendering-types/rendering-type.component';
import QuestionTypeComponent from '../question-types/question-type.component';
import RequiredLabel from '../common/required-label/required-label.component';
import { useFormField } from '../../form-field-context';
import type { FormField, RenderType } from '@openmrs/esm-form-engine-lib';
import {
  questionTypeOptionFields,
  questionTypeOptions,
  questionTypes,
  renderTypeOptions,
  renderingTypes,
} from '@constants';
import styles from './question.scss';

interface QuestionProps {
  checkIfQuestionIdExists: (idToTest: string) => boolean;
}

const Question: React.FC<QuestionProps> = ({ checkIfQuestionIdExists }) => {
  const { t } = useTranslation();
  const { formField, setFormField, setConcept } = useFormField();
  const [isQuestionInfoVisible, setIsQuestionInfoVisible] = useState(!!formField?.questionInfo);

  const convertLabelToCamelCase = () => {
    const camelCasedLabel = formField.label
      ?.toLowerCase()
      ?.replace(/(?:^\w|[A-Z]|\b\w)/g, (word, index) => {
        return index === 0 ? word.toLowerCase() : word.toUpperCase();
      })
      .replace(/\s+/g, '');
    setFormField({ ...formField, id: camelCasedLabel });
  };

  const isQuestionIdDuplicate = useCallback(() => {
    return checkIfQuestionIdExists(formField.id);
  }, [formField.id, checkIfQuestionIdExists]);

  const handleQuestionInfoToggle = useCallback(
    (value: string) => {
      setFormField((prevFormField) => {
        if (value === 'false') {
          const { questionInfo, ...updatedFormField } = prevFormField;
          return updatedFormField;
        }
        return prevFormField;
      });
      setIsQuestionInfoVisible(value === 'true');
    },
    [setFormField],
  );

  const handleQuestionTypeChange = useCallback(
    (event: React.ChangeEvent<HTMLSelectElement>) => {
      const newQuestionType = event.target.value;
      const fieldsUsedByNewQuestionType =
        questionTypeOptionFields[newQuestionType as keyof typeof questionTypeOptionFields] ?? [];

      if (!fieldsUsedByNewQuestionType.includes('concept')) {
        setConcept(null as never);
      }
      setFormField((prevFormField) => {
        const hasPreviousRenderingType = prevFormField?.questionOptions?.rendering;
        const cleanedQuestionOptions = { ...prevFormField?.questionOptions };

        questionTypeOptions.forEach((field) => {
          if (field === 'answers' || !fieldsUsedByNewQuestionType.includes(field)) {
            delete cleanedQuestionOptions[field as keyof typeof cleanedQuestionOptions];
          }
        });

        if (hasPreviousRenderingType) {
          const isQuestionTypeObs = newQuestionType === 'obs' ? true : false;
          if (!isQuestionTypeObs) {
            const isRenderingTypeValidForQuestionType =
              questionTypes.includes(newQuestionType as keyof typeof renderTypeOptions) &&
              renderTypeOptions[newQuestionType]?.includes(prevFormField.questionOptions.rendering as RenderType);
            if (!isRenderingTypeValidForQuestionType) {
              return {
                ...prevFormField,
                questionOptions: { ...cleanedQuestionOptions, rendering: null },
                type: newQuestionType,
              };
            }
          }
        }
        return {
          ...prevFormField,
          questionOptions: cleanedQuestionOptions,
          type: newQuestionType,
        };
      });
    },
    [setFormField, setConcept],
  );

  const handleQuestionInfoChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      setFormField((prevFormField) => ({
        ...prevFormField,
        questionInfo: event.target.value,
      }));
    },
    [setFormField],
  );

  return (
    <Stack gap={5}>
      {formField.questionOptions && formField.questionOptions.rendering !== 'markdown' && (
        <TextInput
          id="questionLabel"
          labelText={<RequiredLabel isRequired text={t('questionLabel', 'Label')} t={t} />}
          placeholder={t('labelPlaceholder', 'e.g. Type of Anaesthesia')}
          value={formField?.label}
          onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
            setFormField({ ...formField, label: event.target.value })
          }
          required
        />
      )}
      <TextInput
        id="questionId"
        invalid={!!formField?.id && isQuestionIdDuplicate()}
        invalidText={t('questionIdExists', 'This question ID already exists in your schema')}
        labelText={
          <div className={styles.questionIdLabel}>
            <span>
              <RequiredLabel isRequired text={t('questionId', 'Question ID')} t={t} />
            </span>
            {formField?.label && (
              <Button kind={'ghost'} onClick={convertLabelToCamelCase} size="sm">
                {t('convertLabelToCamelCase', 'Convert label to camel-case')}
              </Button>
            )}
          </div>
        }
        helperText={t('questionIdHelper', 'Prefer camel-case; must be unique within this form')}
        value={formField?.id}
        onChange={(event: React.ChangeEvent<HTMLInputElement>) => {
          setFormField({ ...formField, id: event.target.value });
        }}
        placeholder={t(
          'questionIdPlaceholder',
          'Enter a unique ID e.g. "anaesthesiaType" for a question asking about the type of anaesthesia.',
        )}
        required
      />
      <Select
        value={formField?.type ?? 'control'}
        onChange={handleQuestionTypeChange}
        id="questionType"
        invalidText={t('typeRequired', 'Type is required')}
        labelText={<RequiredLabel isRequired text={t('questionType', 'Question type')} t={t} />}
        required
      >
        {!formField?.type && <SelectItem text={t('chooseQuestionType', 'Choose a question type')} value="" />}
        {questionTypes.map((questionType, key) => (
          <SelectItem text={questionType} value={questionType} key={key} />
        ))}
      </Select>
      <Select
        value={formField?.questionOptions?.rendering}
        onChange={(event: React.ChangeEvent<HTMLSelectElement>) => {
          const updatedObject: FormField =
            formField === null
              ? { ...formField, questionOptions: { rendering: event.target.value as RenderType } }
              : {
                  ...formField,
                  questionOptions: {
                    ...formField.questionOptions,
                    rendering: event.target.value as RenderType,
                  },
                };
          setFormField(updatedObject);
        }}
        id="renderingType"
        invalidText={t('validRenderingTypeRequired', 'A valid rendering type value is required')}
        labelText={<RequiredLabel isRequired text={t('renderingType', 'Rendering type')} t={t} />}
        required
      >
        {!formField.questionOptions?.rendering && (
          <SelectItem text={t('chooseRenderingType', 'Choose a rendering type')} value="" />
        )}
        {formField.type &&
        formField.type !== 'obs' &&
        questionTypes.includes(formField.type as keyof typeof renderTypeOptions)
          ? renderTypeOptions[formField?.type].map((type, key) => (
              <SelectItem key={`${type}-${key}`} text={type} value={type} />
            ))
          : renderingTypes.map((type, key) => <SelectItem key={key} text={type} value={type} />)}
      </Select>
      {formField.questionOptions && formField.questionOptions.rendering !== 'markdown' && (
        <>
          <RadioButtonGroup
            name="isQuestionRequired"
            legendText={t(
              'isQuestionRequiredOrOptional',
              'Is this question a required or optional field? Required fields must be answered before the form can be submitted.',
            )}
          >
            <RadioButton
              id="questionIsNotRequired"
              checked={formField.required ? !formField.required : true}
              labelText={t('optional', 'Optional')}
              onClick={() => setFormField({ ...formField, required: false })}
              value="optional"
            />
            <RadioButton
              id="questionIsRequired"
              checked={!!formField.required}
              labelText={t('required', 'Required')}
              onClick={() => setFormField({ ...formField, required: true })}
              value="required"
            />
          </RadioButtonGroup>
        </>
      )}
      {formField.type && <QuestionTypeComponent />}
      {formField.questionOptions?.rendering && <RenderTypeComponent />}
      <RadioButtonGroup
        name="isQuestionInfoProvided"
        legendText={t('isQuestionInfoProvided', 'Would you like to provide additional details about the question?')}
      >
        <RadioButton
          id="questionInfoProvided"
          checked={!!formField?.questionInfo}
          labelText={t('yes', 'Yes')}
          onClick={() => handleQuestionInfoToggle('true')}
          value="true"
        />
        <RadioButton
          id="questionInfoNotProvided"
          checked={!formField?.questionInfo}
          labelText={t('no', 'No')}
          onClick={() => handleQuestionInfoToggle('false')}
          value="false"
        />
      </RadioButtonGroup>
      {isQuestionInfoVisible && (
        <TextInput
          id="questionInfo"
          labelText={t('questionInfo', 'Additional Question Info')}
          placeholder={t(
            'questionInfoPlaceholder',
            'Enter any relevant info about the question to provide more context.',
          )}
          value={formField?.questionInfo}
          onChange={handleQuestionInfoChange}
        />
      )}
    </Stack>
  );
};

export default Question;
