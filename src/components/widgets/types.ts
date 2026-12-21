import type { WidgetConfigMap, WidgetType } from '../../types/workspace';

export interface WidgetProps<K extends WidgetType> {
  config: WidgetConfigMap[K];
  elementId: string;
  /** Merge a partial config change. Notes-style live edits use non-undoable updates. */
  updateConfig: (patch: Partial<WidgetConfigMap[K]>) => void;
  editMode: boolean;
}
