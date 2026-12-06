import { useEffect, useId, useRef } from 'react';
import type { ReactNode } from 'react';
import { X } from 'lucide-react';

interface DrawerProps {
    title: string;
    onClose: () => void;
    busy?: boolean;
    children: ReactNode;
}

/** Открывает нативный модальный диалог и блокирует закрытие во время операции. */
export function Drawer({ title, onClose, busy = false, children }: DrawerProps) {
    const ref = useRef<HTMLDialogElement>(null);
    const titleId = useId();

    useEffect(() => {
        const dialog = ref.current;
        dialog?.showModal();
        return () => dialog?.close();
    }, []);

    return (
        <dialog
            ref={ref}
            className="drawer"
            aria-labelledby={titleId}
            onCancel={(event) => {
                event.preventDefault();
                if (!busy) onClose();
            }}
            onClick={(event) => {
                if (event.target === event.currentTarget && !busy) onClose();
            }}
        >
            <header className="drawer-header">
                <h2 id={titleId}>{title}</h2>
                <button
                    type="button"
                    className="icon-button"
                    disabled={busy}
                    onClick={onClose}
                    aria-label="Закрыть"
                >
                    <X size={21} aria-hidden="true" />
                </button>
            </header>
            {children}
        </dialog>
    );
}
