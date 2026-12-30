import React from 'react';
import { Sparkles, Folder, StickyNote, HelpCircle } from 'lucide-react';

import starSvgUrl from '../../../assets/objects/star.svg';
import moonSvgUrl from '../../../assets/objects/moon.svg';
import cloudSvgUrl from '../../../assets/objects/cloud.svg';
import livingWorldSvgUrl from '../../../assets/objects/living_world.svg';
import stationSvgUrl from '../../../assets/objects/station.svg';
import asteroidSvgUrl from '../../../assets/objects/asteroid.svg';
import planetSvgUrl from '../../../assets/objects/planet.svg';
import customSvgUrl from '../../../assets/objects/custom.svg';

const svgUrls: Record<string, string> = {
  star: starSvgUrl,
  moon: moonSvgUrl,
  cloud: cloudSvgUrl,
  living_world: livingWorldSvgUrl,
  station: stationSvgUrl,
  asteroid: asteroidSvgUrl,
  planet: planetSvgUrl,
  custom: customSvgUrl
};

interface ObjectIconProps {
  type: string;
  className?: string;
  size?: number;
}

export const ObjectIcon: React.FC<ObjectIconProps> = ({ type, className = "", size = 32 }) => {
  if (svgUrls[type]) {
    let iconColor = 'var(--color-text-main)';
    switch (type) {
      case 'star': iconColor = '#d97706'; break;
      case 'planet': iconColor = '#2563eb'; break;
      case 'moon': iconColor = '#64748b'; break;
      case 'asteroid': iconColor = '#78716c'; break;
      case 'station': iconColor = '#0891b2'; break;
      case 'cloud': iconColor = '#6366f1'; break;
      case 'living_world': iconColor = '#16a34a'; break;
      case 'custom': iconColor = '#ec4899'; break;
    }

    return (
      <div
        className={className}
        style={{
          backgroundColor: iconColor,
          WebkitMaskImage: `url("${svgUrls[type]}")`,
          maskImage: `url("${svgUrls[type]}")`,
          WebkitMaskSize: 'contain',
          maskSize: 'contain',
          WebkitMaskRepeat: 'no-repeat',
          maskRepeat: 'no-repeat',
          WebkitMaskPosition: 'center',
          maskPosition: 'center',
          display: 'inline-block',
          width: `${size}px`,
          height: `${size}px`,
          minWidth: `${size}px`,
          flexShrink: 0,
        }}
      />
    );
  }

  const commonStyle: React.CSSProperties = { width: size, height: size, flexShrink: 0 };

  switch (type) {
    case 'constellation': return <Sparkles className={className} style={{ ...commonStyle, color: '#a855f7' }} />;
    case 'group': return <Folder className={className} style={{ ...commonStyle, color: '#8b7355' }} />;
    case 'note': return <StickyNote className={className} style={{ ...commonStyle, color: '#e2b34a' }} />;
    default: return <HelpCircle className={className} style={{ ...commonStyle, color: '#6b7280' }} />;
  }
};
