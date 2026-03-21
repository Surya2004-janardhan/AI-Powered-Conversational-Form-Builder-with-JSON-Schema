import React, { useMemo } from 'react';
import { PlusCircle, MinusCircle, ArrowRightLeft } from 'lucide-react';

interface SchemaDiffPanelProps {
  previousSchema: any;
  currentSchema: any;
}

interface DiffItem {
  key: string;
  type: 'added' | 'removed' | 'modified';
  prevType?: string;
  nextType?: string;
}

/**
 * Performs a shallow diff of JSON Schema `properties` objects,
 * detecting added, removed, and modified (type change) fields.
 */
function diffSchemaProperties(prev: any, next: any): DiffItem[] {
  const prevProps: Record<string, any> = prev?.properties ?? {};
  const nextProps: Record<string, any> = next?.properties ?? {};

  const allKeys = new Set([...Object.keys(prevProps), ...Object.keys(nextProps)]);
  const diffs: DiffItem[] = [];

  allKeys.forEach(key => {
    const inPrev = key in prevProps;
    const inNext = key in nextProps;

    if (inPrev && !inNext) {
      diffs.push({ key, type: 'removed', prevType: prevProps[key].type });
    } else if (!inPrev && inNext) {
      diffs.push({ key, type: 'added', nextType: nextProps[key].type });
    } else if (JSON.stringify(prevProps[key]) !== JSON.stringify(nextProps[key])) {
      diffs.push({
        key,
        type: 'modified',
        prevType: prevProps[key]?.type,
        nextType: nextProps[key]?.type
      });
    }
  });

  return diffs;
}

const SchemaDiffPanel: React.FC<SchemaDiffPanelProps> = ({ previousSchema, currentSchema }) => {
  const diffs = useMemo(
    () => diffSchemaProperties(previousSchema, currentSchema),
    [previousSchema, currentSchema]
  );

  if (diffs.length === 0) {
    return (
      <div className="diff-panel" data-testid="schema-diff-panel">
        <p className="diff-no-changes">No structural field changes detected.</p>
      </div>
    );
  }

  const added = diffs.filter(d => d.type === 'added');
  const removed = diffs.filter(d => d.type === 'removed');
  const modified = diffs.filter(d => d.type === 'modified');

  return (
    <div className="diff-panel" data-testid="schema-diff-panel">
      <div className="diff-summary">
        {added.length > 0 && (
          <span className="diff-badge diff-badge-added">
            <PlusCircle size={12} /> {added.length} added
          </span>
        )}
        {removed.length > 0 && (
          <span className="diff-badge diff-badge-removed">
            <MinusCircle size={12} /> {removed.length} removed
          </span>
        )}
        {modified.length > 0 && (
          <span className="diff-badge diff-badge-modified">
            <ArrowRightLeft size={12} /> {modified.length} modified
          </span>
        )}
      </div>

      <ul className="diff-list">
        {added.map(d => (
          <li key={d.key} className="diff-item diff-item-added" data-testid={`diff-added-${d.key}`}>
            <PlusCircle size={14} className="diff-icon" />
            <code className="diff-key">{d.key}</code>
            {d.nextType && <span className="diff-type">{d.nextType}</span>}
          </li>
        ))}
        {removed.map(d => (
          <li key={d.key} className="diff-item diff-item-removed" data-testid={`diff-removed-${d.key}`}>
            <MinusCircle size={14} className="diff-icon" />
            <code className="diff-key">{d.key}</code>
            {d.prevType && <span className="diff-type">{d.prevType}</span>}
          </li>
        ))}
        {modified.map(d => (
          <li key={d.key} className="diff-item diff-item-modified" data-testid={`diff-modified-${d.key}`}>
            <ArrowRightLeft size={14} className="diff-icon" />
            <code className="diff-key">{d.key}</code>
            {d.prevType && d.nextType && (
              <span className="diff-type">{d.prevType} → {d.nextType}</span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
};

export default SchemaDiffPanel;
