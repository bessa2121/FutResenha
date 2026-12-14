const ball = '<circle cx="12" cy="12" r="9"/><path d="M12 8l4 3-1.500 4.500h-5L8 11zM12 8V3M16 11l4.500-2M14.500 15.500l3 3.500M9.500 15.500l-3 3.500M8 11L3.500 9"/>';
const paths = { ball,
  plus: '<path d="M12 5v14M5 12h14"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-8 15-8 16 0"/>'
};
export const icon = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${paths[n]}</svg>`;
export const logo = `<svg class="logo" viewBox="0 0 24 24" aria-hidden="true">${ball}</svg>`;
