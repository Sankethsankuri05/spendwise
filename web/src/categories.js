/** Every category keeps the same colour in every chart. Colours come from CSS variables so dark mode can adjust them. */
export const categoryColor = (key) => `var(--c-${key})`;
