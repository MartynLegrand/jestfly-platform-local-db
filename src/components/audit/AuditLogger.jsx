import { base44 } from "@/api/base44Client";

/**
 * Audit Logger Utility
 * Logs critical user actions for compliance and analytics
 */

// Action types
export const AuditActions = {
  // Airdrop
  CLAIM_AIRDROP: 'claim_airdrop',
  CREATE_AIRDROP: 'create_airdrop',
  END_AIRDROP: 'end_airdrop',
  
  // NFT/Token
  CREATE_NFT: 'create_nft',
  MINT_NFT: 'mint_nft',
  TRANSFER_NFT: 'transfer_nft',
  LIST_NFT: 'list_nft',
  
  // Store
  PURCHASE_ITEM: 'purchase_item',
  CREATE_STORE_ITEM: 'create_store_item',
  
  // Booking
  CREATE_BOOKING: 'create_booking',
  ACCEPT_BOOKING: 'accept_booking',
  REJECT_BOOKING: 'reject_booking',
  CANCEL_BOOKING: 'cancel_booking',
  
  // Planner
  CREATE_FLOW: 'create_flow',
  EXECUTE_FLOW: 'execute_flow',
  DELETE_FLOW: 'delete_flow',
  
  // Community
  CREATE_POST: 'create_post',
  DELETE_POST: 'delete_post',
  
  // Economy
  EARN_JESTCOIN: 'earn_jestcoin',
  SPEND_JESTCOIN: 'spend_jestcoin',
  TRANSFER_JESTCOIN: 'transfer_jestcoin',
  
  // Admin
  UPDATE_USER_ROLE: 'update_user_role',
  UPDATE_PLATFORM_CONFIG: 'update_platform_config',
  DELETE_USER: 'delete_user',
  
  // Auth
  LOGIN: 'login',
  LOGOUT: 'logout',
};

/**
 * Log an audit event
 * @param {string} action - Action type from AuditActions
 * @param {object} options - Additional options
 * @param {string} options.entityType - Type of entity affected
 * @param {string} options.entityId - ID of entity affected
 * @param {object} options.details - Additional details
 * @param {string} options.persona - User persona
 */
export const logAuditEvent = async (action, options = {}) => {
  try {
    const user = await base44.auth.me().catch(() => null);
    
    await base44.entities.AuditLog.create({
      user_id: user?.id || 'anonymous',
      user_email: user?.email || 'anonymous',
      action,
      entity_type: options.entityType || null,
      entity_id: options.entityId || null,
      details: {
        ...options.details,
        timestamp: new Date().toISOString(),
        url: window.location.href,
      },
      persona: options.persona || 'unknown',
      user_agent: navigator.userAgent,
    });
  } catch (error) {
    // Don't throw - audit logging should not break the app
    console.warn('Audit log failed:', error);
  }
};

/**
 * Hook for audit logging with user context
 */
export const useAuditLogger = () => {
  const log = async (action, options = {}) => {
    return logAuditEvent(action, options);
  };

  return { log, AuditActions };
};

export default logAuditEvent;