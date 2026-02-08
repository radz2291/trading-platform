import React from 'react';
import { ConfigField, ActiveScanner, ScannerMetadata } from '../../types/Scanner';
import { Trash2, Settings, Play, Pause, ChevronRight } from 'lucide-react';

interface ConfigFieldProps {
    field: ConfigField;
    value: any;
    onChange: (val: any) => void;
}

export const ConfigFieldInput: React.FC<ConfigFieldProps> = ({ field, value, onChange }) => {
    switch (field.type) {
        case 'number':
            return (
                <div className="flex flex-col gap-1">
                    <label className="text-[10px] text-white/40">{field.label}</label>
                    <input
                        type="number"
                        value={value ?? field.default}
                        onChange={(e) => onChange(parseFloat(e.target.value))}
                        className="bg-black/40 border border-white/10 rounded px-2 py-1 text-white focus:outline-none focus:border-blue-500/50"
                    />
                </div>
            );
        case 'boolean':
            return (
                <div className="flex items-center justify-between py-1">
                    <label className="text-[10px] text-white/40">{field.label}</label>
                    <input
                        type="checkbox"
                        checked={value ?? field.default}
                        onChange={(e) => onChange(e.target.checked)}
                        className="accent-blue-500"
                    />
                </div>
            );
        default:
            return <div className="text-[10px] text-red-400">Unsupported field: {field.type}</div>;
    }
};


