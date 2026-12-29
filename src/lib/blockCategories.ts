// Keep legacy categories valid for previously saved plans and time slots.
export const PLANNING_CATEGORIES = ['work', 'health', 'personal', 'learning', 'admin', 'creative'] as const
export const BLOCK_CATEGORIES = [...PLANNING_CATEGORIES, 'deep-work', 'communication', 'break'] as const
export type BlockCategory = typeof BLOCK_CATEGORIES[number]
