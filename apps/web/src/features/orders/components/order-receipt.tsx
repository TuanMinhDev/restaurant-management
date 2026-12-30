import {
  type OrderDetail,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  POINT_VALUE,
  formatCurrency,
  getServiceLabel,
} from '@restaurant/shared';
import { BRAND } from '@/config/brand';
import { formatDateTime } from '@/lib/format-date';
import classes from './print-documents.module.css';

function getTotals(order: OrderDetail): [string, number][] {
  return [
    ['Tạm tính', order.subtotal],
    ['Phí giao hàng', order.deliveryFee],
    ['Giảm giá', -order.discountAmount],
    ['Dùng điểm', -order.pointsUsed * POINT_VALUE],
  ];
}

export function OrderReceipt({ order }: { order: OrderDetail }) {
  return (
    <article className={classes.receipt}>
      <h1 className={classes.receiptBrand}>{BRAND.name}</h1>
      <p className={classes.center}>{order.branch.name}</p>
      {order.queueNumber && <p className={classes.receiptNumber}>Số {order.queueNumber}</p>}
      <p>
        Đơn {order.code}, {getServiceLabel(order)}
        <br />
        {formatDateTime(order.createdAt)}
        <br />
        {order.customerName}
        {order.customerPhone && `, ${order.customerPhone}`}
        {order.deliveryAddress && (
          <>
            <br />
            {order.deliveryAddress}
          </>
        )}
      </p>
      {order.items.map((item) => (
        <div key={item.id} className={classes.receiptItem}>
          <div className={classes.receiptRow}>
            <strong>
              {item.quantity} x {item.productName}
            </strong>
            <span>{formatCurrency(item.lineTotal)}</span>
          </div>
          <small>{item.options.map(({ optionName }) => optionName).join(', ')}</small>
          {item.note && <p className={classes.receiptNote}>Ghi chú: {item.note}</p>}
        </div>
      ))}
      {order.note && <p className={classes.receiptNote}>Ghi chú cả đơn: {order.note}</p>}
      {getTotals(order)
        .filter(([, amount]) => amount !== 0)
        .map(([label, amount]) => (
          <div key={label} className={classes.receiptRow}>
            <span>{label}</span>
            <span>{formatCurrency(amount)}</span>
          </div>
        ))}
      <div className={classes.receiptTotal}>
        <span>Tổng cộng</span>
        <span>{formatCurrency(order.total)}</span>
      </div>
      <p className={classes.center}>
        {PAYMENT_METHOD_LABELS[order.paymentMethod]}, {PAYMENT_STATUS_LABELS[order.paymentStatus].toLowerCase()}
        <br />
        Cảm ơn quý khách
      </p>
    </article>
  );
}
