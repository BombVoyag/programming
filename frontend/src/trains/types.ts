export interface Train {
    id: string;
    number: string;
    name?: string;
}

export type TrainInput = Omit<Train, 'id'>;
