import React, { useState } from 'react';

interface CollapsibleSectionProps {
  title: string;
  defaultExpanded?: boolean;
  children: React.ReactNode;
}

export const CollapsibleSection: React.FC<CollapsibleSectionProps> = ({
  title,
  defaultExpanded = false,
  children,
}) => {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);

  return (
    <div className="collapsible-section">
      <button
        type="button"
        className="collapsible-section-header"
        onClick={() => setIsExpanded(!isExpanded)}
        aria-expanded={isExpanded}
      >
        <h5 className="font-title collapsible-section-title">{title}</h5>
        <span className="collapsible-section-chevron">{isExpanded ? '▼' : '▶'}</span>
      </button>
      {isExpanded && <div className="collapsible-section-body">{children}</div>}
    </div>
  );
};
