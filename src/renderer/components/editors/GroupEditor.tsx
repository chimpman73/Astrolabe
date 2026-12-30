import React from 'react';
import { CelestialObject, IGroup } from '../../../types/astrolabe';
import { ObjectIcon } from '../ObjectIcon';
import { LoreEditor } from './common/LoreEditor';
import { CollapsibleSection } from './common/CollapsibleSection';

interface GroupEditorProps {
  obj: IGroup;
  allObjects: CelestialObject[];
  handleUpdateObject: (id: string, updated: Partial<CelestialObject>) => void;
}

export const GroupEditor: React.FC<GroupEditorProps> = ({
  obj,
  allObjects,
  handleUpdateObject,
}) => {
  const id = obj.id;
  const children = allObjects.filter((o) => o.groupId === obj.id);

  return (
    <>
      <LoreEditor
        value={obj.description || ''}
        onChange={(val) => handleUpdateObject(id, { description: val })}
        sectionHeader="General Information"
      />

      <CollapsibleSection title="Group Contents">
        <div className="editor-form-group">
          {children.length === 0 ? (
            <div className="editor-group-empty">Empty Group</div>
          ) : (
            <div className="editor-group-list">
              {children.map((c) => (
                <div key={c.id} className="editor-group-item">
                  <ObjectIcon type={c.type} /> {c.name}
                </div>
              ))}
            </div>
          )}
        </div>
      </CollapsibleSection>
    </>
  );
};
