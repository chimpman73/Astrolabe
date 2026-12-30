import React from 'react';

interface FormRowProps {
  children: React.ReactNode;
  className?: string;
}

export const FormRow: React.FC<FormRowProps> = ({ children, className }) => {
  return <div className={className ? `editor-row ${className}` : 'editor-row'}>{children}</div>;
};
