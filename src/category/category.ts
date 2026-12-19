// Written out in full: Tailwind only generates the classes it finds as literal strings.
const CATEGORIES = [
    { text: 'text-category-1', surface: 'bg-category-1-soft text-category-1' },
    { text: 'text-category-2', surface: 'bg-category-2-soft text-category-2' },
    { text: 'text-category-3', surface: 'bg-category-3-soft text-category-3' },
    { text: 'text-category-4', surface: 'bg-category-4-soft text-category-4' },
    { text: 'text-category-5', surface: 'bg-category-5-soft text-category-5' },
    { text: 'text-category-6', surface: 'bg-category-6-soft text-category-6' }
] as const;

export type CategoryClasses = (typeof CATEGORIES)[number];

/** Number of colors in the categorical palette: from this index on, colors repeat. */
export const CATEGORY_COUNT = CATEGORIES.length;

/**
 * Classes of the categorical color at `index` (0-based, wrapping past the palette): `text` for a name on the page,
 * `surface` for a soft background with its text, such as an avatar. Colour only helps to find an entity again:
 * the text must still say which one it is.
 */
export function categoryClasses(index: number): CategoryClasses {
    const position = Number.isFinite(index) ? Math.trunc(index) : 0;
    return CATEGORIES[((position % CATEGORY_COUNT) + CATEGORY_COUNT) % CATEGORY_COUNT] ?? CATEGORIES[0];
}
