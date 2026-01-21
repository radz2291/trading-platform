
import React from 'react';

interface ChartWorkspaceProps {
    children: React.ReactNode;
    header?: React.ReactNode;
    footer?: React.ReactNode;
    overlays?: React.ReactNode;
}

export const ChartWorkspace: React.FC<ChartWorkspaceProps> = ({ children, header, footer, overlays }) => {
    return (
        <div className="flex flex-col w-full h-full relative">
            {header && <div className="shrink-0 z-20">{header}</div>}

            <div className="flex-1 relative min-h-0">
                {children}
                {overlays && (
                    <div className="absolute inset-0 pointer-events-none z-10">
                        {overlays}
                    </div>
                )}
            </div>

            {footer && <div className="shrink-0 z-20">{footer}</div>}
        </div>
    );
};
