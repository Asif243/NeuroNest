import { Router } from "express";
import * as authController from "../controllers/authController.js";
import { validateRequest } from "../middleware/validateRequest.js";
import { authLimiter } from "../middleware/rateLimiters.js";
import { authenticate } from "../middleware/authenticate.js";
import {
  registerValidator,
  loginValidator,
  emailOnlyValidator,
  resetPasswordValidator,
  verifyEmailValidator,
  changePasswordValidator,
} from "../validators/authValidators.js";

import * as recoverySecurity from "../controllers/recoverySecurityController.js";

const router = Router();
router.use((_req, res, next) => { res.set("Cache-Control", "no-store"); next(); });
router.get("/recovery-security", authenticate, recoverySecurity.recoverySecurityStatus);
router.post("/recovery-security/setup", authenticate, authLimiter, recoverySecurity.setupRecoverySecurity);
router.post("/recovery-security/enable", authenticate, authLimiter, recoverySecurity.enableRecoverySecurity);
router.post("/recovery-security/disable", authenticate, authLimiter, recoverySecurity.disableRecoverySecurity);

router.post("/register", authLimiter, registerValidator, validateRequest, authController.register);
router.post("/login", authLimiter, loginValidator, validateRequest, authController.login);
router.post("/admin-login", authLimiter, loginValidator, validateRequest, authController.adminLogin);
router.post("/refresh", authController.refresh);
router.post("/logout", authController.logout);
router.post("/logout-all", authenticate, authController.logoutAllDevices);
router.patch(
  "/change-password",
  authenticate,
  authLimiter,
  changePasswordValidator,
  validateRequest,
  authController.changePassword
);

router.get("/verify-email/:token", verifyEmailValidator, validateRequest, authController.verifyEmail);
router.post("/resend-verification", authLimiter, emailOnlyValidator, validateRequest, authController.resendVerification);

router.post("/forgot-password", authLimiter, emailOnlyValidator, validateRequest, authController.forgotPassword);
router.post("/reset-password/:token", authLimiter, resetPasswordValidator, validateRequest, authController.resetPassword);
router.get("/google", authController.googleAuth);
router.get("/google/callback", authController.googleCallback);

export default router;
