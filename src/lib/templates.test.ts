import { describe, expect, it } from 'vitest';
import {
  addTemplate,
  customTemplateCount,
  DEFAULT_TEMPLATES,
  removeTemplate,
  resetTemplates,
  updateTemplate,
} from './templates';

describe('templates', () => {
  it('ships seven built-in templates', () => {
    expect(DEFAULT_TEMPLATES).toHaveLength(7);
    expect(customTemplateCount(DEFAULT_TEMPLATES)).toBe(0);
  });

  it('adds, edits and removes a custom template', () => {
    let list = addTemplate(DEFAULT_TEMPLATES, '  Holiday break ', ' We are closed until Monday. ');
    const added = list.at(-1)!;
    expect(added).toMatchObject({ name: 'Holiday break', builtIn: false });
    expect(customTemplateCount(list)).toBe(1);

    list = updateTemplate(list, added.id, { name: 'Closed', instructions: 'Back Monday.' });
    expect(list.at(-1)).toMatchObject({ name: 'Closed', instructions: 'Back Monday.' });

    list = removeTemplate(list, added.id);
    expect(list).toEqual(DEFAULT_TEMPLATES);
  });

  it('restores deleted built-ins and keeps custom ones', () => {
    let list = addTemplate(DEFAULT_TEMPLATES, 'Mine', 'Do it my way.');
    list = removeTemplate(list, 'price-offer');
    const restored = resetTemplates(list);
    expect(restored.slice(0, 7)).toEqual(DEFAULT_TEMPLATES);
    expect(restored.at(-1)!.name).toBe('Mine');
  });
});
