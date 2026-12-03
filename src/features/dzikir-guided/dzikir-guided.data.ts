import { getLocalizedText, t } from '../../shared/i18n.js';
import type { DzikirPage } from '../../shared/state.schema.js';
import { state } from '../../shared/store.js';
import dzikirPagi from './pagi.data.json';
import dzikirPetang from './petang.data.json';
import wiridReadings from './wirid.data.json';

export { dzikirPagi, dzikirPetang, getLocalizedText, wiridReadings };

export interface SessionData {
  name: string;
  pages: DzikirPage[];
}

export function getSessionData(type: string | null | undefined, id?: string | number | null): SessionData {
  let rawPages: DzikirPage[] = [];
  let name = t('player_title_default');

  if (type === 'custom') {
    const item = (state.customList || []).find((i) => String(i.id) === String(id));
    if (item) {
      name = getLocalizedText(item.name);
      rawPages = item.pages ?? [];
    }
  } else if (type === 'pagi') {
    name = t('dzikir_pagi_title');
    rawPages = state.guidedData.pagi ?? (dzikirPagi as DzikirPage[]);
  } else if (type === 'petang') {
    name = t('dzikir_petang_title');
    rawPages = state.guidedData.petang ?? (dzikirPetang as DzikirPage[]);
  } else if (type === 'wirid') {
    name = t('wirid_title');
    rawPages = state.guidedData.wirid ?? (wiridReadings as DzikirPage[]);
  }

  return { name, pages: rawPages };
}
