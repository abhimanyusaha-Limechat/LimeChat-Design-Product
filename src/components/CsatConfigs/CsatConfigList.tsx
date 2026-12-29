/** Settings → CSAT configurations: the list, with search, a type filter and delete. */
import { useState } from 'react';
import { BotTemplatesTable, type BotTemplateRow } from '../BotTemplatesTable';
import { Button } from '../Button';
import { Modal } from '../Modal';
import { PLURAL, TYPE_ICON, TYPE_LABEL, configSummary, type CsatConfig } from './csatConfigs';
import { assignedTargets, type CsatTargets } from './targets';
import '../InboxSettings/InboxSettings.css';

const TYPE_TABS = [{ id: 'all', label: 'All' }, ...Object.entries(TYPE_LABEL).map(([id, label]) => ({ id, label }))];
export function CsatConfigList({
  configs,
  targets,
  loading,
  failed,
  readOnly,
  onRetry,
  onOpen,
  onClone,
  onDelete,
}: {
  configs: CsatConfig[];
  targets: CsatTargets;
  loading: boolean;
  failed: boolean;
  readOnly: boolean;
  onRetry: () => void;
  onOpen: (id: string) => void;
  onClone: (config: CsatConfig) => void;
  onDelete: (id: string) => void;
}) {
  const [search, setSearch] = useState('');
  const [type, setType] = useState('all');
  // `open` is separate so the dialog keeps its configuration's name while it closes.
  const [deleting, setDeleting] = useState<{ config: CsatConfig; open: boolean } | null>(null);
  const closeDialog = () => setDeleting((d) => d && { ...d, open: false });

  if (failed) {
    return (
      <div className="lc-inbs">
        <div className="lc-inbs__empty" role="alert">
          <span>Couldn't load the configurations.</span>
          <Button variant="default" size="xs" onClick={onRetry}>
            Retry
          </Button>
        </div>
      </div>
    );
  }

  const byId = new Map(configs.map((c) => [c.id, c]));
  const rows: BotTemplateRow[] = configs
    .filter((c) => (type === 'all' || c.type === type) && c.name.toLowerCase().includes(search.trim().toLowerCase()))
    .map((c) => ({
      id: c.id,
      name: c.name,
      description: c.description || configSummary(c),
      icon: TYPE_ICON[c.type],
      type: 'task',
      usecases: [],
      industries: [],
      scope: 'account',
      kind: TYPE_LABEL[c.type],
      scopes: assignedTargets(c, targets).map((t) => t.label),
    }));
  const config = deleting?.config;
  const kind = config?.type ?? 'inbox';
  const count = config ? assignedTargets(config, targets).length : 0;

  return (
    <div className="lc-inbs-configs" data-anchor="csat-config-list">
      <BotTemplatesTable
        variant="csat"
        loading={loading}
        templates={rows}
        searchPlaceholder="Search for configurations"
        searchValue={search}
        onSearchChange={setSearch}
        hideFilters
        tabs={TYPE_TABS}
        activeTab={type}
        onTabChange={setType}
        iconActions
        onRowEdit={readOnly ? undefined : (row) => onOpen(row.id)}
        onRowClone={readOnly ? undefined : (row) => onClone(byId.get(row.id)!)}
        onRowDelete={readOnly ? undefined : (row) => setDeleting({ config: byId.get(row.id)!, open: true })}
      />
      <Modal
        open={!!deleting?.open}
        onClose={closeDialog}
        title={`Delete ${config?.name ?? ''}?`}
        description={`${
          count ? `${count} ${count === 1 ? `${kind} goes back to its` : `${PLURAL[kind]} go back to their`} current CSAT settings. ` : 'It is not assigned to anything. '
        }Surveys already sent are not changed.`}
        footer={
          <>
            <Button variant="default" onClick={closeDialog}>
              Cancel
            </Button>
            <Button
              color="red"
              onClick={() => {
                if (config) onDelete(config.id);
                closeDialog();
              }}
            >
              Delete
            </Button>
          </>
        }
      />
    </div>
  );
}
