import type { CategoryId, TagId } from './types';

/** Classic festive ideas, shown for courses that still need dishes. */
export interface BuiltinIdea {
  dish_name: string;
  category: CategoryId;
  tags: TagId[];
  note: string;
}

export const BUILTIN_IDEAS: BuiltinIdea[] = [
  { category: 'starters', dish_name: 'Fresh spring rolls (gỏi cuốn)', tags: ['dairy_free', 'gluten_free'], note: 'With peanut dipping sauce on the side' },
  { category: 'starters', dish_name: 'Pigs in blankets', tags: ['dairy_free'], note: 'Always the first thing to go' },
  { category: 'starters', dish_name: 'Cheese & crackers board', tags: ['vegetarian'], note: '' },
  { category: 'starters', dish_name: 'Prawn cocktail cups', tags: ['gluten_free'], note: '' },
  { category: 'mains', dish_name: 'Roast turkey crown', tags: ['gluten_free', 'dairy_free'], note: 'Carve before you leave home' },
  { category: 'mains', dish_name: 'Honey-glazed ham', tags: ['gluten_free', 'dairy_free'], note: 'Great hot or cold' },
  { category: 'mains', dish_name: 'Mushroom Wellington', tags: ['vegetarian'], note: 'A centrepiece for the veggies' },
  { category: 'mains', dish_name: 'Lemongrass roast chicken', tags: ['gluten_free', 'dairy_free'], note: '' },
  { category: 'sides', dish_name: 'Crispy roast potatoes', tags: ['vegan', 'vegetarian', 'gluten_free', 'dairy_free'], note: 'Reheat 20 mins at 200°C' },
  { category: 'sides', dish_name: 'Honey-roast carrots & parsnips', tags: ['vegetarian', 'gluten_free'], note: '' },
  { category: 'sides', dish_name: 'Garlic fried rice', tags: ['vegan', 'vegetarian', 'dairy_free'], note: '' },
  { category: 'sides', dish_name: 'Winter slaw', tags: ['vegetarian', 'gluten_free'], note: '' },
  { category: 'sides', dish_name: 'Stuffing balls', tags: ['dairy_free'], note: '' },
  { category: 'desserts', dish_name: 'Christmas pudding', tags: ['vegetarian', 'contains_alcohol'], note: 'With brandy butter or custard' },
  { category: 'desserts', dish_name: 'Pavlova with berries', tags: ['vegetarian', 'gluten_free'], note: '' },
  { category: 'desserts', dish_name: 'Mince pies', tags: ['vegetarian'], note: '' },
  { category: 'desserts', dish_name: 'Mango sticky rice', tags: ['vegan', 'vegetarian', 'gluten_free', 'dairy_free'], note: '' },
  { category: 'drinks', dish_name: 'Mulled wine', tags: ['vegan', 'vegetarian', 'contains_alcohol'], note: '' },
  { category: 'drinks', dish_name: 'Sparkling elderflower', tags: ['vegan', 'vegetarian', 'gluten_free', 'dairy_free'], note: 'Good for drivers and kids' },
  { category: 'drinks', dish_name: 'Vietnamese iced coffee', tags: ['vegetarian', 'gluten_free'], note: 'For after the food coma' },
  { category: 'drinks', dish_name: 'Prosecco', tags: ['vegan', 'vegetarian', 'contains_alcohol'], note: '' },
];

export const sameDish = (a: string, b: string) =>
  a.trim().toLowerCase().replace(/[^a-z0-9à-ỹ]+/g, ' ') === b.trim().toLowerCase().replace(/[^a-z0-9à-ỹ]+/g, ' ');
