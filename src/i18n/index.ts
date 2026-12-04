import en from './en.json';
import ko from './ko.json';

export const SITE_NAME = 'Booki Choi';
export const SITE_SHORT = 'BC'; // 헤더용 약칭
export const LANGS = ['en', 'ko'] as const;
export type Lang = (typeof LANGS)[number];
export const getT = (lang: Lang) => (lang === 'ko' ? ko : en);
