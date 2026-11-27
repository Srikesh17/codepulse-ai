import { env } from '../config/env.js';

export function requireAdmin(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ success: false, error: 'Authentication required' });
  }

  const isAdminRole = req.user.role === 'admin';
  const isAdminEmail = req.user.email?.toLowerCase().endsWith('@codepulse.ai') ||
    (process.env.ADMIN_EMAILS && process.env.ADMIN_EMAILS.split(',').map(e => e.trim().toLowerCase()).includes(req.user.email?.toLowerCase()));

  if (isAdminRole || isAdminEmail) {
    return next();
  }

  return res.status(403).json({ success: false, error: 'Administrative privileges required.' });
}