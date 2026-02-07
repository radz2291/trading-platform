import React from 'react';
import { IndicatorStyle, LineStyle } from '../../types/Indicator';
import { StylePicker } from './StylePicker';

interface StyleInputProps {
    value: IndicatorStyle;
    onChange: (val: IndicatorStyle) => void;
}

export const StyleInput: React.FC<StyleInputProps> = ({ value, onChange }) => {
    // Ensure defaults
    const style = {
        color: value?.color || '#2962FF',
        lineWidth: value?.lineWidth || 1,
        lineStyle: value?.lineStyle ?? LineStyle.Solid
    };

    return (
        <div className="w-full">
            <StylePicker
                style={style}
                onChange={onChange}
            />
        </div>
    );
};
