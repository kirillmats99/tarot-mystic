// Access has already been deducted. Only the authenticated owner's unused
// reservations may be resumed. Saving still consumes the claim under FOR UPDATE.
export async function listReservedReadings(db, userId) {
  const { rows } = await db.query(
    `SELECT r.claim_token AS "claimToken", r.spread_id AS "spreadId",
            r.tier_stars AS tier, r.created_at AS "createdAt",
            s.title, s.positions, p.invoice_payload AS "paymentPayload"
       FROM reading_claims r
       LEFT JOIN custom_spreads s ON s.telegram_user_id = r.telegram_user_id
         AND r.spread_id = 'custom_' || s.id::text
       LEFT JOIN payment_transactions p ON p.telegram_user_id = r.telegram_user_id
         AND p.id = r.payment_transaction_id
      WHERE r.telegram_user_id = $1 AND r.status = 'reserved'
        AND (r.spread_id IN ('love','money','choice','past','cross') OR s.id IS NOT NULL)
      ORDER BY r.created_at DESC LIMIT 20`,
    [String(userId)],
  );
  return rows;
}
