// Company contacts, edited in the admin panel (src/content/contacts.json).
import contacts from "../content/contacts.json";

export const { phone: PHONE, email: EMAIL, team: TEAM } = contacts;
export const TEL = PHONE.replace(/\s/g, "");
export const ADDRESS = contacts.legalAddress;
export const PRODUCTION_ADDRESS = contacts.productionAddress;
export const PRODUCTION_ADDRESS_FOOTER = contacts.productionAddressFooter;
export const INSTAGRAM = contacts.instagram;
export const INSTAGRAM_URL = `https://www.instagram.com/${INSTAGRAM}/`;
