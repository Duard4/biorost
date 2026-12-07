// Site colours that can be changed in the editor. theme.json holds only the
// changed ones; an empty file means the original design (css/tokens.css).
const shade = (color, percent, other = "black") =>
  `color-mix(in oklab, ${color} ${percent}%, ${other})`;

export const COLORS = [
  {
    key: "brand",
    label: "Основний (теракота): заголовки та кольорові блоки",
    initial: "#974a24",
    vars: (c) => ({
      "--brand": c,
      "--brand-strong": shade(c, 84),
      "--brand-deep": shade(c, 68),
      "--brand-ink": shade(c, 84),
      "--brand-wash": shade(c, 10, "white"),
    }),
  },
  {
    key: "accent",
    label: "Кнопки та посилання (зелений)",
    initial: "#287c42",
    vars: (c) => ({ "--accent": c, "--accent-strong": shade(c, 86), "--accent-wash": shade(c, 10, "white") }),
  },
  {
    key: "spark",
    label: "Виділення (бурштиновий)",
    initial: "#eeb154",
    vars: (c) => ({ "--spark": c, "--spark-strong": shade(c, 90) }),
  },
  {
    key: "soil",
    label: "Темні блоки та підвал",
    initial: "#41261a",
    vars: (c) => ({ "--soil": c, "--soil-2": shade(c, 90, "white") }),
  },
  {
    key: "bg",
    label: "Фон сторінок",
    initial: "#fcf9f7",
    vars: (c) => ({
      "--bg": c,
      "--surface-sunk": shade(c, 97),
      "--line": shade(c, 90),
      "--line-strong": shade(c, 80),
    }),
  },
  {
    key: "ink",
    label: "Текст",
    initial: "#2a201b",
    vars: (c) => ({ "--ink": c, "--muted": shade(c, 78, "white") }),
  },
];

export const isColor = (value) => /^#[0-9a-f]{6}$/i.test(value);

export function applyTheme(theme, root = document.documentElement) {
  for (const color of COLORS) {
    const value = theme[color.key];
    for (const [name, css] of Object.entries(color.vars(value))) {
      if (isColor(value)) root.style.setProperty(name, css);
      else root.style.removeProperty(name);
    }
  }
}

const luminance = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const contrast = (a, b) => {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
};

// Pairs of colours that must stay readable together.
export function readability(theme) {
  const pick = (key) => (isColor(theme[key]) ? theme[key] : COLORS.find((c) => c.key === key).initial);
  const pairs = [
    [pick("ink"), pick("bg"), "Текст погано видно на фоні сторінки"],
    [pick("brand"), pick("bg"), "Заголовки погано видно на фоні сторінки"],
    ["#ffffff", pick("brand"), "Білий текст погано видно на основному кольорі"],
    ["#ffffff", pick("accent"), "Білий текст погано видно на кнопках"],
    ["#ffffff", pick("soil"), "Білий текст погано видно в темних блоках"],
    [pick("soil"), pick("spark"), "Темний текст погано видно на кольорі виділення"],
  ];
  return pairs.filter(([a, b]) => contrast(a, b) < 4.5).map(([, , message]) => message);
}
