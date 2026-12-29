import { type OrderDetail, formatCurrency, getServiceLabel } from '@restaurant/shared';
import { formatTime } from '@/lib/format-date';
import classes from './print-documents.module.css';

const expandCups = ({ items }: OrderDetail) =>
  items.flatMap((item) => Array.from({ length: item.quantity }, (_, copy) => ({ item, key: `${item.id}-${copy}` })));

export function CupLabels({ order }: { order: OrderDetail }) {
  const cups = expandCups(order);
  return cups.map(({ item, key }, index) => (
    <article key={key} className={classes.label}>
      <div className={classes.labelTop}>
        <strong className={classes.labelNumber}>{order.queueNumber ?? order.code}</strong>
        <span>
          {index + 1}/{cups.length} {order.tableName ? `Bàn ${order.tableName}` : getServiceLabel(order)}
        </span>
      </div>
      <strong>{item.productName}</strong>
      <span className={classes.labelOptions}>{item.options.map(({ optionName }) => optionName).join(', ')}</span>
      {item.note && <em className={classes.labelOptions}>{item.note}</em>}
      <div className={classes.labelBottom}>
        <span>{formatTime(order.createdAt)}</span>
        <span>{formatCurrency(item.lineTotal / item.quantity)}</span>
      </div>
    </article>
  ));
}
