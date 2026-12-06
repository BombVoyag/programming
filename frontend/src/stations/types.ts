export interface Station {
    id: string;
    name: string;
    code?: string;
}

export type StationInput = Omit<Station, 'id'>;
