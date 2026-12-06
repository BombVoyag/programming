import { useDirectory } from '../components/useDirectory';
import type { Directory } from '../components/useDirectory';
import { getStations } from './api';
import type { Station } from './types';

export type StationDirectory = Omit<Directory<Station>, 'items'> & { stations: readonly Station[] };

/** Предоставляет список станций и состояние загрузки через общий хук справочников. */
export function useStations(enabled: boolean): StationDirectory {
    const { items, ...state } = useDirectory(getStations, enabled);
    return { ...state, stations: items };
}
