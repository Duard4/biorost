// Content rules shared by the build check and the admin panel.
export const CATEGORIES = [
  { id: "org", name: "Органомінеральні" },
  { id: "ino", name: "Інокулянти" },
  { id: "fun", name: "Біофунгіциди" },
  { id: "ins", name: "Біоінсектициди" },
  { id: "bact", name: "Бактерії ґрунтові" },
  { id: "fito", name: "Фітогормони" },
];

const isEmail = (v) => /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/.test(String(v ?? "").trim());
const isPhone = (v) => /^\+?[\d\s\-()]+$/.test(String(v ?? "").trim()) && /^\d{10,12}$/.test(String(v).replace(/\D/g, ""));
const filled = (v) => !!String(v ?? "").trim();

export function validate(content, imageExists) {
  const errors = [];
  const need = (ok, message) => ok || errors.push(message);
  const image = (path, where) =>
    need(path && imageExists(path), `${where}: немає фото`);
  const { products, managers, news, maps, contacts } = content;

  const ids = new Set();
  need(products.length, "Продукція: список порожній");
  for (const p of products) {
    const where = `Продукт «${p.title || "без назви"}»`;
    need(p.title, `${where}: немає назви`);
    need(p.description, `${where}: немає опису`);
    need(
      p.type?.length && p.type.every((t) => CATEGORIES.some((c) => c.id === t)),
      `${where}: оберіть категорію`,
    );
    image(p.frontImage, `${where}, спереду`);
    image(p.backImage, `${where}, ззаду`);
    const id = p.id || p.title;
    need(!ids.has(id), `${where}: такий продукт уже є`);
    ids.add(id);
  }

  for (const m of managers) {
    const where = `Менеджер «${m.name || "без імені"}»`;
    need(m.name && m.email && m.phones?.filter(Boolean).length, `${where}: заповніть ім'я, e-mail і телефон`);
    image(m.image, where);
  }

  need(news.length, "Новини: потрібна хоча б одна стаття");
  for (const n of news)
    need(n.title && n.content, `Стаття «${n.title || "без назви"}»: заповніть заголовок і текст`);

  const crops = maps.crops || [];
  need(crops.length, "Карти внесення: потрібна хоча б одна культура");
  need(new Set(crops.map((c) => c.id)).size === crops.length, "Карти внесення: коди культур повторюються");
  for (const c of crops) {
    need(c.id && c.name && c.stages?.length, `Культура «${c.name || "без назви"}»: заповніть назву та етапи`);
    for (const s of c.stages || [])
      need(
        s.name && s.products?.length && s.products.every((p) => p.name),
        `Культура «${c.name}»: етап без назви або препаратів`,
      );
  }

  need(isPhone(contacts.phone), "Контакти: головний телефон має бути номером, наприклад +380 67 123 45 67");
  need(isEmail(contacts.email), "Контакти: перевірте e-mail");
  need(
    /^[A-Za-z0-9._]{1,30}$/.test(contacts.instagram || ""),
    "Контакти: в Instagram вкажіть лише ім'я профілю, без посилання та @",
  );
  need(
    [...Object.values(contacts.legalAddress || {}), contacts.productionAddress, contacts.productionAddressFooter].every(filled),
    "Контакти: заповніть адреси",
  );
  for (const person of contacts.team || [])
    need(
      filled(person.name) && person.phones?.length && person.phones.every(isPhone),
      `Контакти, співробітник «${person.name || "без імені"}»: потрібні ім'я та правильні телефони`,
    );
  for (const m of managers)
    need(
      !m.email || (isEmail(m.email) && (m.phones || []).every(isPhone)),
      `Менеджер «${m.name || "без імені"}»: перевірте e-mail і телефони`,
    );
  const { about } = content;
  if (about) {
    need([about.company, about.title, about.text].every(filled), "Про компанію: є порожнє поле");
    need(
      Number.isInteger(about.founded) && about.founded >= 1900 && about.founded <= new Date().getFullYear(),
      "Про компанію: перевірте рік заснування",
    );
    for (const row of about.rows || [])
      need(filled(row.category) && filled(row.description), "Про компанію: розділ без назви або тексту");
  }
  const { vacancies = [] } = content;
  for (const v of vacancies)
    need(v.title?.trim() && v.description?.trim(), `Вакансія «${v.title || "без назви"}»: заповніть посаду та опис`);
  // The title is also an option in the contact form.
  need(new Set(vacancies.map((v) => v.title)).size === vacancies.length, "Вакансії: назви посад повторюються");
  const { images, texts = {}, theme = {}, certificates = [], small = {} } = content;
  for (const c of certificates) image(c.image, `Сертифікат «${c.title || "без назви"}»`);
  const shown = JSON.stringify([products, managers, certificates, images]);
  for (const [path, copy] of Object.entries(small))
    if (shown.includes(JSON.stringify(path))) image(copy, "Фото для телефонів");
  for (const path of Object.values(images || {})) image(path, "Фото сайту");
  for (const group of Object.values(texts))
    need(Object.values(group).every((t) => String(t).trim()), "Тексти сайту: є порожнє поле");
  need(Object.values(theme).every((c) => /^#[0-9a-f]{6}$/i.test(c)), "Кольори: невірне значення");
  return errors;
}
