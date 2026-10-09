import jwt from 'jsonwebtoken';
import { validateSession } from '../grpc/clients/authClient.js';
import logger from '../utils/appLogger.js';

// Global toggle for session validation strategy.
// Initialized as null — resolved lazily on first request to ensure secrets are loaded.
let isGrpcSessionValidationEnabled = null;
let isToggleManuallySet = false;

logger.info('gRPC Session Validation: will resolve from env on first request', 'AuthMiddleware');

// --- Start of new logic with feature toggle ---

// Resolve the toggle value (lazy, safe for pre-secret module load)
const resolveGrpcToggle = () => {
  if (isToggleManuallySet) return isGrpcSessionValidationEnabled;
  if (isGrpcSessionValidationEnabled === null) {
    isGrpcSessionValidationEnabled = process.env.SESSION_VALIDATION_ENABLED !== 'false';
    logger.info(`gRPC Session Validation resolved to: ${isGrpcSessionValidationEnabled}`, 'AuthMiddleware');
  }
  return isGrpcSessionValidationEnabled;
};

// Expose functions to manage the toggle at runtime
export const toggleGrpcSessionValidation = (status) => {
  if (typeof status !== 'boolean') {
    throw new Error('Status must be a boolean.');
  }
  isGrpcSessionValidationEnabled = status;
  isToggleManuallySet = true;
  logger.info(`gRPC Session Validation Enabled set to: ${isGrpcSessionValidationEnabled}`, 'AuthMiddleware');
};

export const getSessionValidationStatus = () => ({ isGrpcSessionValidationEnabled: resolveGrpcToggle() });

// The main authentication middleware
export const protect = async (req, res, next) => {
  if (resolveGrpcToggle()) {
    return await protectWithGrpc(req, res, next);
  } else {
    return protectWithJwt(req, res, next);
  }
};

// --- Logic 1: New gRPC-based validation ---
const protectWithGrpc = async (req, res, next) => {
  let token;
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      token = req.headers.authorization.split(' ')[1];
      if (!token) {
        return res.status(401).json({ success: false, message: "Not authorized, no token provided." });
      }

      const decoded = jwt.decode(token); // Decode without verification

      if (!decoded) {
      return res.status(401).json({ success: false, message: "Not authorized, token is invalid." });
    }
    if (!decoded.sessionId) {
      // [backward-compat] token lacks sessionId; fall back to JWT verification
      return protectWithJwt(req, res, next);
    }

      // Validate session via gRPC
      const { is_valid, user } = await validateSession(decoded.sessionId);

      if (!is_valid) {
        // Session was revoked (logout / displaced by login on another device).
        // Reject hard — falling back to JWT verification would keep a revoked
        // token alive until expiry and defeat single-session enforcement.
        return res.status(401).json({ success: false, message: "Session expired or signed in on another device. Please log in again.", code: "SESSION_REVOKED" });
      }
      
      // Using the old req.user structure to prevent breaking changes
      req.user = {
        _id: user.id,
        account_type: user.account_type,
        role: user.account_type ? user.account_type.toLowerCase() : undefined,
      
      };

      logger.info(`✅ Auth (gRPC): User ID ${req.user._id}`, 'protectWithGrpc');
      next();
    } catch (error) {
      logger.error('❌ Auth (gRPC) Verification Error:', 'protectWithGrpc', error);
      // Fallback for resilience: if gRPC service fails, trust the JWT
      logger.warn('gRPC session validation failed. Falling back to JWT verification.', 'protectWithGrpc');
      return protectWithJwt(req, res, next);
    }
  } else {
    logger.warn('Auth (gRPC): No token provided.', 'protectWithGrpc');
    return res.status(401).json({ success: false, message: 'Not authorized, no token provided.' });
  }
};

// --- Logic 2: Original JWT-based validation ---
const protectWithJwt = (req, res, next) => {
  let token;
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      token = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      if (typeof decoded._id === 'object' && decoded._id._id) {
        req.user = {
          _id: decoded._id._id,
          account_type: decoded._id.account_type,
          role: decoded._id.account_type ? decoded._id.account_type.toLowerCase() : undefined,
          business_id : decoded._id.business_id || decoded._id.business || decoded.business_id
        };
      } else {
        req.user = {
          ...decoded,
          role: decoded.account_type ? decoded.account_type.toLowerCase() : undefined,
        };
      }

      logger.info(`✅ Auth (JWT): User ID ${req.user._id}`, 'protectWithJwt');
      next();
    } catch (error) {
      logger.error('❌ Auth (JWT) Verification Error:', 'protectWithJwt', error);
      if (error.name === 'TokenExpiredError') {
        return res.status(401).json({ success: false, message: 'Not authorized, token has expired.' });
      } else if (error.name === 'JsonWebTokenError') {
        return res.status(401).json({ success: false, message: 'Not authorized, token invalid or malformed.' });
      } else {
        return res.status(500).json({ success: false, message: 'An unexpected authentication error occurred.' });
      }
    }
  } else {
    logger.warn('Auth (JWT): No token provided.', 'protectWithJwt');
    return res.status(401).json({ success: false, message: 'Not authorized, no token provided.' });
  }
};

// --- End of new logic ---


// Was a no-op that let every caller through, so routes guarded with
// authorizeRoles('admin') were open to any logged-in user. Matches account_type
// or role, case-insensitively. An admin route also admits SubAdmin: the admin
// panel and product-management log in with both.
export const authorizeRoles = (...roles) => {
  return (req, res, next) => {
    if (roles.length === 0) return next();
    const allowed = roles.map((r) => String(r).toLowerCase());
    if (allowed.includes('admin')) allowed.push('subadmin');
    const accountType = String(
      req.user?.account_type || req.user?._id?.account_type || ''
    ).toLowerCase();
    const role = String(req.user?.role || '').toLowerCase();
    if (allowed.includes(accountType) || allowed.includes(role)) return next();
    return res
      .status(403)
      .json({ success: false, message: 'Forbidden: insufficient role.' });
  };
};

export const authorizeCompany = authorizeRoles();
