import type { Template } from './types';

export const DEFAULT_TEMPLATES: Template[] = [
  {
    id: 'where-is-my-order',
    name: 'Where is my order?',
    instructions:
      'The buyer asks where their order is. Reassure them, give the expected delivery window from the shop profile and invite them to share the order number if they have not.',
  },
  {
    id: 'shipping-delay',
    name: 'Shipping delay',
    instructions:
      'The order is delayed. Apologise sincerely, explain that it is on its way or being prepared, and give the expected timing from the shop profile. Do not invent a new date.',
  },
  {
    id: 'custom-order',
    name: 'Custom order request',
    instructions:
      'The buyer wants a custom or personalised item. If custom orders are accepted, ask for the details needed (size, colour, text, deadline). If not, decline kindly and suggest existing items.',
  },
  {
    id: 'return-refund',
    name: 'Return or refund',
    instructions:
      'The buyer wants to return an item or get a refund. Follow the return policy in the shop profile exactly and explain the next step. Never promise more than the policy allows.',
  },
  {
    id: 'damaged-item',
    name: 'Item arrived damaged',
    instructions:
      'The item arrived damaged. Apologise, ask for a photo of the damage and the packaging, and say you will make it right according to the shop policy.',
  },
  {
    id: 'price-offer',
    name: 'Price offer',
    instructions:
      'The buyer proposes a lower price or asks for a discount. Answer politely. Do not accept or name a specific discount; say the seller will consider it, or keep the current price kindly.',
  },
  {
    id: 'thank-you-review',
    name: 'Thank you + review request',
    instructions:
      'Thank the buyer warmly for the purchase and, if the item has arrived, kindly ask them to leave a review if they are happy with it.',
  },
].map((t) => ({ ...t, builtIn: true }));

export function customTemplateCount(templates: Template[]): number {
  return templates.filter((t) => !t.builtIn).length;
}

export function addTemplate(templates: Template[], name: string, instructions: string): Template[] {
  const id = `custom-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  return [
    ...templates,
    { id, name: name.trim(), instructions: instructions.trim(), builtIn: false },
  ];
}

export function updateTemplate(
  templates: Template[],
  id: string,
  changes: Pick<Template, 'name' | 'instructions'>,
): Template[] {
  return templates.map((t) =>
    t.id === id
      ? { ...t, name: changes.name.trim(), instructions: changes.instructions.trim() }
      : t,
  );
}

export function removeTemplate(templates: Template[], id: string): Template[] {
  return templates.filter((t) => t.id !== id);
}

/** Restores the built-in templates and keeps the seller's own ones after them. */
export function resetTemplates(templates: Template[]): Template[] {
  return [...DEFAULT_TEMPLATES, ...templates.filter((t) => !t.builtIn)];
}
