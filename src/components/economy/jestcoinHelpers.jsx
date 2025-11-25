import { base44 } from "@/api/base44Client";

/**
 * Add JestCoin to a user's balance
 * @param {string} userId - User/Profile ID
 * @param {number} amount - Amount to add
 * @param {string} source - Source of earning (airdrop, reward, refund, transfer)
 * @param {string} description - Optional description
 * @param {string} referenceId - Optional reference to related entity
 */
export async function addJestCoin(userId, amount, source, description = "", referenceId = "") {
  // Get current profile
  const profiles = await base44.entities.Profile.filter({ created_by: userId });
  if (!profiles.length) {
    throw new Error("Profile not found");
  }
  
  const profile = profiles[0];
  const newBalance = (profile.jestcoin_balance || 0) + amount;
  
  // Update profile balance
  await base44.entities.Profile.update(profile.id, {
    jestcoin_balance: newBalance
  });
  
  // Log transaction
  await base44.entities.Transaction.create({
    user_id: userId,
    amount,
    type: "earn",
    source,
    description: description || `Earned ${amount} JestCoin`,
    reference_id: referenceId,
    balance_after: newBalance
  });
  
  return { success: true, newBalance };
}

/**
 * Deduct JestCoin from a user's balance
 * @param {string} userId - User/Profile ID
 * @param {number} amount - Amount to deduct
 * @param {string} source - Source of spending (store, booking, transfer)
 * @param {string} description - Optional description
 * @param {string} referenceId - Optional reference to related entity
 */
export async function deductJestCoin(userId, amount, source, description = "", referenceId = "") {
  // Get current profile
  const profiles = await base44.entities.Profile.filter({ created_by: userId });
  if (!profiles.length) {
    throw new Error("Profile not found");
  }
  
  const profile = profiles[0];
  const currentBalance = profile.jestcoin_balance || 0;
  
  if (currentBalance < amount) {
    throw new Error("Insufficient JestCoin balance");
  }
  
  const newBalance = currentBalance - amount;
  
  // Update profile balance
  await base44.entities.Profile.update(profile.id, {
    jestcoin_balance: newBalance
  });
  
  // Log transaction
  await base44.entities.Transaction.create({
    user_id: userId,
    amount,
    type: "spend",
    source,
    description: description || `Spent ${amount} JestCoin`,
    reference_id: referenceId,
    balance_after: newBalance
  });
  
  return { success: true, newBalance };
}

/**
 * Check if user has enough JestCoin
 * @param {string} userId - User/Profile ID
 * @param {number} amount - Amount to check
 */
export async function hasEnoughJestCoin(userId, amount) {
  const profiles = await base44.entities.Profile.filter({ created_by: userId });
  if (!profiles.length) return false;
  return (profiles[0].jestcoin_balance || 0) >= amount;
}

/**
 * Get user's JestCoin balance
 * @param {string} userId - User/Profile ID
 */
export async function getJestCoinBalance(userId) {
  const profiles = await base44.entities.Profile.filter({ created_by: userId });
  if (!profiles.length) return 0;
  return profiles[0].jestcoin_balance || 0;
}

/**
 * Get user's transaction history
 * @param {string} userId - User/Profile ID
 * @param {number} limit - Max transactions to return
 */
export async function getTransactionHistory(userId, limit = 20) {
  return base44.entities.Transaction.filter(
    { user_id: userId },
    "-created_date",
    limit
  );
}