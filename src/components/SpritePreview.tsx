import React from 'react';
import { SpriteMatrix } from '../game/sprites';

interface SpritePreviewProps {
  matrix: SpriteMatrix;
  color: string;
  pixelSize?: number;
  glow?: boolean;
  label?: string;
}

export const SpritePreview: React.FC<SpritePreviewProps> = ({
  matrix,
  color,
  pixelSize = 2.5,
  glow = true,
  label,
}) => {
  const rows = matrix.length;
  const cols = matrix[0]?.length ?? 0;
  const width = cols * pixelSize;
  const height = rows * pixelSize;

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${cols} ${rows}`}
      shapeRendering="crispEdges"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={`shrink-0 block ${glow ? 'drop-shadow-[0_0_5px_currentColor]' : ''}`}
      color={color}
    >
      {matrix.map((line, r) =>
        Array.from(line).map((cell, c) =>
          cell === '1' ? (
            <rect key={`${r}-${c}`} x={c} y={r} width={1} height={1} fill="currentColor" />
          ) : null
        )
      )}
    </svg>
  );
};
