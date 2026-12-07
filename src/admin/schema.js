// What the editor shows. Field names match the JSON files.
import { CATEGORIES } from "../js/validate.js";

const text = (name, label, type = "string") => ({ name, label, type });
const photo = (name, label, folder) => ({ name, label, type: "image", folder });
// Photos that also have a lighter copy for phones; "side" is its longest side.
const responsive = (field, side = 800) => ({ ...field, small: side });
const list = (name, label, fields, extra = {}) => ({ name, label, type: "list", fields, ...extra });
const newId = () => Date.now().toString(36);

// "hidden" sections are not offered in the editor: page headings and colours are
// easy to break and rarely need changing. Delete the flag to bring one back.
export const SECTIONS = [
  {
    name: "products",
    label: "Продукція",
    ...list("products", "Продукція", [
      text("title", "Назва"),
      { name: "type", label: "Категорії", type: "checks", options: CATEGORIES },
      text("description", "Опис", "text"),
      responsive(photo("frontImage", "Фото спереду", "products")),
      photo("backImage", "Фото ззаду", "products"),
    ], {
      add: "Додати продукт",
      create: () => ({ id: newId(), title: "", type: [], description: "", frontImage: "", backImage: "" }),
    }),
  },
  {
    name: "news",
    label: "Новини та статті",
    ...list("news", "Новини", [text("title", "Заголовок"), text("content", "Текст", "html")], {
      add: "Додати статтю",
      create: () => ({ title: "", content: "" }),
    }),
  },
  {
    name: "maps",
    label: "Карти внесення",
    type: "group",
    fields: [
      list("crops", "Культури", [
        text("name", "Назва культури"),
        list("stages", "Етапи", [
          text("name", "Етап", "text"),
          text("recommendations", "Спосіб внесення", "text"),
          list("products", "Препарати", [text("name", "Препарат"), text("rate", "Норма")], {
            add: "Додати препарат",
            create: () => ({ name: "", rate: "" }),
          }),
        ], { add: "Додати етап", create: () => ({ name: "", recommendations: "", products: [] }) }),
      ], { add: "Додати культуру", create: () => ({ id: newId(), name: "", stages: [] }) }),
    ],
  },
  {
    name: "contacts",
    label: "Контакти",
    type: "group",
    fields: [
      text("phone", "Головний телефон"),
      text("email", "E-mail"),
      {
        name: "legalAddress",
        label: "Юридична адреса",
        type: "group",
        fields: [text("postalCode", "Індекс"), text("city", "Місто"), text("street", "Вулиця")],
      },
      text("productionAddress", "Адреса виробництва (сторінка «Контакти»)"),
      text("productionAddressFooter", "Адреса виробництва (підвал сайту)"),
      text("instagram", "Instagram (ім'я профілю)"),
      list("team", "Телефони співробітників", [
        text("role", "Посада"),
        text("name", "Ім'я"),
        { name: "phones", label: "Телефони (кожен з нового рядка)", type: "lines" },
      ], { add: "Додати співробітника", create: () => ({ role: "", name: "", phones: [] }) }),
    ],
  },
  {
    name: "managers",
    label: "Менеджери («Про нас»)",
    ...list("managers", "Менеджери", [
      text("name", "Ім'я"),
      text("email", "E-mail"),
      { name: "phones", label: "Телефони (кожен з нового рядка)", type: "lines" },
      text("description", "Чим займається", "text"),
      responsive(photo("image", "Фото", "content-images")),
    ], { add: "Додати менеджера", create: () => ({ name: "", email: "", phones: [], description: "", image: "" }) }),
  },
  {
    name: "about",
    label: "Про компанію",
    type: "group",
    fields: [
      text("company", "Юридична назва"),
      text("founded", "Рік заснування", "number"),
      text("title", "Назва вкладки браузера та в пошуку"),
      text("text", "Текст про компанію", "text"),
      list("rows", "Розділи", [text("category", "Назва розділу"), text("description", "Текст", "html")], {
        add: "Додати розділ",
        create: () => ({ category: "", description: "" }),
      }),
    ],
  },
  {
    name: "vacancies",
    label: "Вакансії",
    ...list("vacancies", "Вакансії", [
      text("title", "Посада"),
      text("description", "Що треба робити", "text"),
      { name: "skills", label: "Наші очікування (кожне з нового рядка)", type: "lines" },
    ], { add: "Додати вакансію", create: () => ({ id: newId(), title: "", description: "", skills: [] }) }),
  },
  {
    name: "certificates",
    label: "Сертифікати",
    ...list("certificates", "Сертифікати", [
      text("title", "Назва (у першого фото — верхній рядок картки на телефоні)"),
      text("note", "Підпис під назвою (лише в першого фото, можна не заповнювати)"),
      responsive({ ...photo("image", "Фото документа", "content-images"), wide: true }),
    ], { add: "Додати фото документа", create: () => ({ id: newId(), title: "Сертифікат", image: "" }) }),
  },
  {
    name: "images",
    label: "Фото сайту",
    type: "group",
    warning: "Це великі декоративні фото. Обирайте якісні та не менші за 1200 px, інакше сторінка виглядатиме погано.",
    fields: [
      responsive({ ...photo("hero", "Головне фото на першому екрані", "bg-images"), wide: true }, 1100),
      responsive({ ...photo("story", "Фото біля розповіді про ґрунт", "bg-images"), wide: true }),
    ],
  },
  {
    name: "texts",
    label: "Тексти сайту",
    hidden: true,
    type: "group",
    warning: "Увага: це заголовки та описи самих сторінок. Довгий заголовок може зламати вигляд, особливо на телефоні. Перед публікацією перегляньте сайт.",
    fields: [
      { name: "home", label: "Головна", type: "group", fields: [
        text("heroKicker", "Надзаголовок", "string"),
        text("heroTitle", "Головний заголовок", "text"),
        text("heroText", "Текст під заголовком", "text"),
        text("statYears", "Цифра 1: підпис", "string"),
        text("statProducts", "Цифра 2: підпис", "string"),
        text("statOrganic", "Цифра 3: підпис", "string"),
        text("catalogTitle", "Напрями: заголовок", "string"),
        text("catalogText", "Напрями: опис", "text"),
        text("storyTitle", "Про ґрунт: заголовок", "string"),
        text("storyText", "Про ґрунт: опис", "text"),
        text("mapsTitle", "Карти внесення: заголовок", "string"),
        text("mapsText", "Карти внесення: опис", "text"),
        text("ctaTitle", "Заклик унизу: заголовок", "string"),
        text("ctaText", "Заклик унизу: опис", "text"),
      ] },
      { name: "categories", label: "Описи напрямів на головній", type: "group", fields: [
        text("org", "Органомінеральні", "text"),
        text("ino", "Інокулянти", "string"),
        text("fun", "Біофунгіциди", "text"),
        text("ins", "Біоінсектициди", "string"),
        text("bact", "Бактерії ґрунтові", "string"),
        text("fito", "Фітогормони", "string"),
      ] },
      { name: "products", label: "Сторінка «Продукція»", type: "group", fields: [
        text("title", "Заголовок", "string"),
        text("text", "Опис", "text"),
      ] },
      { name: "maps", label: "Сторінка «Карти внесення»", type: "group", fields: [
        text("kicker", "Надзаголовок", "string"),
        text("title", "Заголовок", "string"),
        text("text", "Опис", "text"),
        text("note", "Примітка під таблицею", "text"),
      ] },
      { name: "about", label: "Сторінка «Про нас»", type: "group", fields: [
        text("title", "Головний заголовок", "text"),
        text("benefitsTitle", "Переваги: заголовок", "string"),
        text("benefitsText", "Переваги: опис", "text"),
        text("teamTitle", "Менеджери: заголовок", "string"),
        text("teamText", "Менеджери: опис", "text"),
        text("certTitle", "Сертифікати: заголовок", "string"),
        text("certText", "Сертифікати: опис", "text"),
        text("jobsTitle", "Вакансії: заголовок", "string"),
        text("jobsText", "Вакансії: опис", "string"),
      ] },
      { name: "news", label: "Сторінка «Новини»", type: "group", fields: [
        text("kicker", "Надзаголовок", "string"),
        text("title", "Заголовок", "string"),
        text("text", "Опис", "text"),
      ] },
      { name: "contacts", label: "Сторінка «Контакти»", type: "group", fields: [
        text("kicker", "Надзаголовок", "string"),
        text("title", "Заголовок", "string"),
        text("text", "Опис", "text"),
        text("formTitle", "Форма: заголовок", "string"),
        text("phonesTitle", "Телефони: заголовок", "string"),
        text("phonesText", "Телефони: опис", "text"),
        text("mapTitle", "Карта: заголовок", "string"),
      ] },
      { name: "footer", label: "Підвал сайту", type: "group", fields: [
        text("tagline", "Короткий опис компанії", "text"),
      ] },
    ],
  },
  {
    name: "theme",
    label: "Кольори",
    hidden: true,
    type: "theme",
  },
];

export const itemTitle = (item) => item.title || item.name || item.category || "Новий запис";
