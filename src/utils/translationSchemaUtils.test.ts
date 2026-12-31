import { describe, expect, it } from 'vitest';
import { mergeTranslatedSchema } from './translationSchemaUtils';

const schema = {
  name: 'Intake',
  pages: [
    {
      label: 'Page 1',
      sections: [
        {
          label: 'Section 1',
          questions: [
            {
              id: 'intro',
              type: 'markdown',
              questionOptions: { rendering: 'markdown' },
              value: ['# Welcome', 'Fill in every field.'],
            },
            {
              id: 'note',
              type: 'markdown',
              questionOptions: { rendering: 'markdown' },
              value: 'Ask the patient first.',
            },
          ],
        },
      ],
    },
  ],
  translations: {
    fr: { '# Welcome': '# Bienvenue' },
  },
};

describe('mergeTranslatedSchema', () => {
  it('keeps the markdown that has no translation', () => {
    const [intro, note] = mergeTranslatedSchema(schema, 'fr').pages[0].sections[0].questions;

    expect(intro.value).toEqual(['# Bienvenue', 'Fill in every field.']);
    expect(note.value).toBe('Ask the patient first.');
  });
});
