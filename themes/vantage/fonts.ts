import type { PackFontSource } from '@catalogue/pack';
import { builtinFont } from '@catalogue/builtin-fonts';

export const ARCHIVO: PackFontSource = {
  family: 'Archivo Variable',
  name: 'Archivo',
  category: 'sans-serif',
  stack: "'Archivo Variable', 'Archivo', 'Helvetica Neue', Arial, sans-serif",
  css: '@fontsource-variable/archivo/standard.css',
  italicCss: '@fontsource-variable/archivo/standard-italic.css',
  noticeFile: '@fontsource-variable/archivo/LICENSE',
  license: 'OFL-1.1'
};

export const VANTAGE_FONTS: PackFontSource[] = [ARCHIVO, builtinFont('Inter')];
