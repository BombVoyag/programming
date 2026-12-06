import { ChevronDown } from 'lucide-react';
import type { Train } from './types';

interface TrainSelectProps {
    trains: readonly Train[];
    value: string;
    onChange: (id: string) => void;
    name?: string;
}

/** Показывает номер и название поезда, передавая его идентификатор при выборе. */
export function TrainSelect({ trains, value, onChange, name }: TrainSelectProps) {
    return (
        <label className="field">
            <span>Поезд</span>
            <span className="select-control">
                <select
                    name={name}
                    required
                    disabled={!trains.length}
                    value={trains.some((train) => train.id === value) ? value : ''}
                    onChange={(event) => onChange(event.target.value)}
                >
                    <option value="" disabled>
                        Выберите поезд
                    </option>
                    {trains.map((train) => (
                        <option key={train.id} value={train.id}>
                            {train.name ? `${train.number} · ${train.name}` : train.number}
                        </option>
                    ))}
                </select>
                <ChevronDown size={16} aria-hidden="true" />
            </span>
        </label>
    );
}
