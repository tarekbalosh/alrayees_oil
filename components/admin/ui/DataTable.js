'use client';

import EmptyState from './EmptyState';
import { IconChevronLeft, IconChevronRight } from './AdminIcons';
import { useAdminI18n } from '../AdminI18nProvider';

export default function DataTable({
  columns,
  rows,
  rowKey,
  loading = false,
  skeletonRows = 6,
  sortBy,
  sortDir,
  onSort,
  onRowClick,
  page = 1,
  pageSize = 20,
  total = 0,
  totalPages = 1,
  onPageChange,
  emptyIcon,
  emptyTitle,
  emptyDescription,
  emptyAction,
  renderMobileCard,
  ariaLabel = 'Data table',
}) {
  const { L } = useAdminI18n();
  const resolvedEmptyTitle = emptyTitle || L('No records found', 'لا توجد سجلات');
  const resolvedEmptyDesc = emptyDescription || L('Try adjusting your search or filter criteria.', 'جرّب تعديل معايير البحث أو التصفية.');
  const fromIdx = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const toIdx = Math.min(total, page * pageSize);

  const handleSortClick = (col) => {
    if (!col.sortable || !onSort) return;
    const key = col.sortKey || col.key;
    const nextDir = sortBy === key && sortDir === 'desc' ? 'asc' : 'desc';
    onSort(key, nextDir);
  };

  if (loading) {
    return (
      <div className="adm-table-wrap" aria-busy="true" aria-label={`Loading ${ariaLabel}`}>
        <table className="adm-table">
          <thead>
            <tr>
              {columns.map((col) => (
                <th key={col.key} style={col.align ? { textAlign: col.align } : undefined}>{col.label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: skeletonRows }).map((_, idx) => (
              <tr key={idx}>
                {columns.map((col) => (
                  <td key={col.key}><span className="adm-skel adm-skel--cell" /></td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (!rows || rows.length === 0) {
    return (
      <EmptyState
        icon={emptyIcon}
        title={resolvedEmptyTitle}
        description={resolvedEmptyDesc}
        action={emptyAction}
      />
    );
  }

  return (
    <>
      <div className={`adm-table-wrap${renderMobileCard ? ' adm-table-desktop' : ''}`}>
        <table className="adm-table" aria-label={ariaLabel}>
          <thead>
            <tr>
              {columns.map((col) => {
                const key = col.sortKey || col.key;
                const isSorted = sortBy === key;
                const ariaSort = col.sortable
                  ? isSorted
                    ? (sortDir === 'asc' ? 'ascending' : 'descending')
                    : 'none'
                  : undefined;

                return (
                  <th
                    key={col.key}
                    aria-sort={ariaSort}
                    style={col.align ? { textAlign: col.align } : undefined}
                  >
                    {col.sortable && onSort ? (
                      <button
                        type="button"
                        className={`adm-sort-btn${isSorted ? ' is-sorted' : ''}`}
                        onClick={() => handleSortClick(col)}
                      >
                        <span>{col.label}</span>
                        <span className="adm-sort-arrow" aria-hidden="true">
                          {isSorted ? (sortDir === 'asc' ? '↑' : '↓') : '↕'}
                        </span>
                      </button>
                    ) : (
                      col.label
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const id = typeof rowKey === 'function' ? rowKey(row) : row[rowKey];
              const clickable = typeof onRowClick === 'function';
              return (
                <tr
                  key={id}
                  className={clickable ? 'adm-row-clickable' : undefined}
                  tabIndex={clickable ? 0 : undefined}
                  onClick={clickable ? () => onRowClick(row) : undefined}
                  onKeyDown={
                    clickable
                      ? (e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            onRowClick(row);
                          }
                        }
                      : undefined
                  }
                >
                  {columns.map((col) => (
                    <td key={col.key} style={col.align ? { textAlign: col.align } : undefined}>
                      {col.render ? col.render(row) : row[col.key]}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {renderMobileCard ? (
        <div className="adm-mobile-cards">
          {rows.map((row) => {
            const id = typeof rowKey === 'function' ? rowKey(row) : row[rowKey];
            const clickable = typeof onRowClick === 'function';
            return (
              <div
                key={id}
                className={`adm-mcard${clickable ? ' adm-mcard--clickable' : ''}`}
                role={clickable ? 'button' : undefined}
                tabIndex={clickable ? 0 : undefined}
                onClick={clickable ? () => onRowClick(row) : undefined}
                onKeyDown={
                  clickable
                    ? (e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onRowClick(row);
                        }
                      }
                    : undefined
                }
              >
                {renderMobileCard(row)}
              </div>
            );
          })}
        </div>
      ) : null}

      {onPageChange && total > 0 ? (
        <nav className="adm-pagination" aria-label={L('Pagination', 'التنقل بين الصفحات')}>
          <span className="adm-pagination-info">
            {L('Showing', 'عرض')} <strong>{fromIdx}–{toIdx}</strong> {L('of', 'من')} <strong>{total.toLocaleString('en-US')}</strong>
          </span>
          <div className="adm-pagination-controls">
            <button
              type="button"
              className="adm-btn adm-btn--sm"
              disabled={page <= 1}
              onClick={() => onPageChange(page - 1)}
              aria-label={L('Previous page', 'الصفحة السابقة')}
            >
              <IconChevronLeft size={15} />
              <span>{L('Prev', 'السابق')}</span>
            </button>
            <span className="adm-pagination-page">
              {L('Page', 'صفحة')} {page} / {totalPages}
            </span>
            <button
              type="button"
              className="adm-btn adm-btn--sm"
              disabled={page >= totalPages}
              onClick={() => onPageChange(page + 1)}
              aria-label={L('Next page', 'الصفحة التالية')}
            >
              <span>{L('Next', 'التالي')}</span>
              <IconChevronRight size={15} />
            </button>
          </div>
        </nav>
      ) : null}
    </>
  );
}
