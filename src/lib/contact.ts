import site from '../data/site.json';

export const mailto = `mailto:${site.email}?subject=${encodeURIComponent(site.contactSubject)}&body=${encodeURIComponent(site.contactBody)}`;

export const whatsapp = `${site.whatsapp}?text=${encodeURIComponent(site.whatsappText)}`;
