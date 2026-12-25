export function isValidPreCheckoutOrder(order, query) {
  return Boolean(
    order &&
    typeof query?.invoice_payload === 'string' &&
    query.invoice_payload.length > 0 &&
    String(order.telegram_user_id) === String(query.from?.id) &&
    Number.isSafeInteger(query.total_amount) && query.total_amount > 0 &&
    Number(order.amount) === Number(query.total_amount) &&
    order.currency === 'XTR' &&
    query.currency === 'XTR' &&
    order.status === 'pending'
  );
}

export function matchesSuccessfulPaymentOrder(order, payment, userId) {
  return Boolean(
    order &&
    payment &&
    typeof payment.invoice_payload === 'string' &&
    payment.invoice_payload.length > 0 &&
    String(order.telegram_user_id) === String(userId) &&
    Number.isSafeInteger(payment.total_amount) && payment.total_amount > 0 &&
    Number(order.amount) === Number(payment.total_amount) &&
    order.currency === 'XTR' &&
    payment.currency === 'XTR' &&
    typeof payment.telegram_payment_charge_id === 'string' &&
    payment.telegram_payment_charge_id.trim().length > 0
  );
}

export function isValidSubscriptionPayment(payment, now = Date.now()) {
  const expirySeconds = Number(payment?.subscription_expiration_date);
  return Boolean(
    payment?.is_recurring === true &&
    typeof payment.telegram_payment_charge_id === 'string' &&
    payment.telegram_payment_charge_id.trim().length > 0 &&
    payment.currency === 'XTR' &&
    payment.total_amount === 299 &&
    Number.isSafeInteger(expirySeconds) && expirySeconds <= 8640000000000 &&
    expirySeconds * 1000 > now
  );
}

export function isValidSubscriptionRenewal(payment, now = Date.now()) {
  return Boolean(
    payment?.is_recurring === true &&
    (payment?.is_first_recurring === false || payment?.is_first_recurring === undefined) &&
    isValidSubscriptionPayment(payment, now)
  );
}
