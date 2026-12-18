import React from 'react';

interface SpatialButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean;
  compact?: boolean;
}

export const SpatialButton: React.FC<SpatialButtonProps> = ({
  active = false,
  compact = false,
  style,
  children,
  ...rest
}) => {
  return (
    <button
      data-spatial-clickable="true"
      {...rest}
      style={{
        minHeight: compact ? 36 : 48,
        minWidth: compact ? 36 : 48,
        padding: compact ? '4px 10px' : '8px 16px',
        borderRadius: 999,
        border: active ? '1px solid #ffffff' : '1px solid rgba(255, 255, 255, 0.25)',
        backgroundColor: active ? 'rgba(255, 255, 255, 0.18)' : 'rgba(0, 0, 0, 0.8)',
        color: '#ffffff',
        fontSize: compact ? 12 : 13,
        fontWeight: 500,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        ...style,
      }}
    >
      {children}
    </button>
  );
};
