export async function notifyActiveStaff(executor, title, body) {
  await executor.execute(
    `INSERT INTO notifications (recipient_id, title, body)
     SELECT sp.account_id, ?, ?
     FROM staff_profiles sp
     JOIN accounts a ON a.id = sp.account_id
     WHERE a.status = 'active'`,
    [title, body]
  );
}
