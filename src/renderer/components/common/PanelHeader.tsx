import React from 'react';
import { ChevronLeft } from 'lucide-react';

interface PanelHeaderProps {
  title: string;
  onCollapse?: () => void;
  collapseTitle?: string;
  actions?: React.ReactNode;
}

export const PanelHeader: React.FC<PanelHeaderProps> = ({
  title,
  onCollapse,
  collapseTitle = 'Collapse Panel',
  actions,
}) => {
  return (
    <div className="save-manager-header panel-header-full">
      <div className="save-manager-header-title">
        {onCollapse && (
          <button
            type="button"
            onClick={onCollapse}
            className="save-manager-collapse-btn"
            title={collapseTitle}
            aria-label={collapseTitle}
          >
            <ChevronLeft size={14} />
          </button>
        )}
        <h4 className="font-title panel-header-heading">{title}</h4>
      </div>
      {actions && <div className="panel-header-actions">{actions}</div>}
    </div>
  );
};
