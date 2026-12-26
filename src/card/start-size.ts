import type { CardModule, ColumnConfig, MagicCardConfig, ModuleType, NestedColumnConfig, RowConfig } from '../types';

/** The size of a new card in the sections view, stored in its `grid_options`. Cards without one are older cards and never get it. */
export interface StartSize {
  columns: 6 | 12;
  rows: 'auto';
}

/** Modules that need the full width of a section to be readable. */
export const WIDE_MODULES: ReadonlySet<ModuleType> = new Set<ModuleType>(['graphs', 'camera', 'forecast', 'video-bg', 'weather']);

type Columns = readonly (ColumnConfig | NestedColumnConfig)[];
type Container = CardModule & { modules?: unknown; columns?: unknown; tabs?: unknown };

// a card a user wrote by hand can hold anything
const list = <T>(v: unknown): readonly T[] => (Array.isArray(v) ? (v as T[]).filter(Boolean) : []);

const wideColumns = (columns: Columns): boolean => columns.length > 2 || columns.some((c) => wideModules(c.modules));

const wideModules = (modules: unknown): boolean =>
  list<Container>(modules).some(
    (m) => WIDE_MODULES.has(m.type) || wideModules(m.modules) || wideColumns(list(m.columns)) || list<Container>(m.tabs).some((tab) => wideModules(tab.modules)),
  );

/** Full width for a card with three or more columns next to each other or a wide module, at any depth; else half. */
export function startSize(config: Pick<MagicCardConfig, 'rows'>): StartSize {
  return { columns: list<RowConfig>(config.rows).some((r) => wideColumns(list(r.columns))) ? 12 : 6, rows: 'auto' };
}

/** True when `grid_options` still equals the start size of `config`. */
export function untouchedSize(config: MagicCardConfig): boolean {
  const size = (config as { grid_options?: Record<string, unknown> | null }).grid_options;
  return !!size && Object.keys(size).length === 2 && size.rows === 'auto' && size.columns === startSize(config).columns;
}
