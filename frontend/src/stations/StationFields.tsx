import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import type { Station } from './types';

/** Выбирает станцию из справочника и подставляет её код в поле только для чтения. */
export function StationFields({
    name,
    stations,
    initialStationId = '',
}: {
    name: string;
    stations: readonly Station[];
    initialStationId?: string;
}) {
    const [selectedId, setSelectedId] = useState(initialStationId);
    const selected = stations.find((station) => station.id === selectedId);

    return (
        <>
            <label className="field station-field">
                <span>Станция</span>
                <span className="select-control">
                    <select
                        name={name}
                        required
                        disabled={!stations.length}
                        value={selected?.id ?? ''}
                        onChange={(event) => setSelectedId(event.target.value)}
                    >
                        <option value="" disabled>
                            Выберите станцию
                        </option>
                        {stations.map((station) => (
                            <option key={station.id} value={station.id}>
                                {station.code ? `${station.name} · ${station.code}` : station.name}
                            </option>
                        ))}
                    </select>
                    <ChevronDown size={15} aria-hidden="true" />
                </span>
            </label>
            <label className="field">
                <span>Код станции</span>
                <input value={selected?.code ?? ''} readOnly placeholder="—" />
            </label>
        </>
    );
}
