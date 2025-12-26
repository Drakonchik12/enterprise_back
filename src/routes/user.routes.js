// src/routes/userRoutes.js

import dotenv from "dotenv";
dotenv.config();

import express from "express";
import { registerUser, verifyEmail, loginUser, updateAccount, changePassword, 
    getAllUsers, makeUserAdmin, getUserStatistics, resendVerificationCode, forgotPassword, verifyResetCode, resetPassword } from "../controllers/user.controller.js";
import { authMiddleware } from "../middleware/authMiddleware.js";
import passport from "../config/passport.js";

import { Strategy as GoogleStrategy } from "passport-google-oauth20";
const router = express.Router();

router.post("/register", registerUser);
router.post("/verify", verifyEmail);
router.post("/auth", loginUser);
router.put("/account", authMiddleware, updateAccount);
router.put("/change-password", authMiddleware, changePassword);
router.get("/admin/users", authMiddleware, getAllUsers);
router.put("/admin/users/:userId/admin", authMiddleware, makeUserAdmin);
router.get("/admin/users/statistics", authMiddleware, getUserStatistics);
router.post("/resend-code", resendVerificationCode);

router.get("/google/login", passport.authenticate("google", { scope: ["profile", "email"] }));

router.post("/forgot-password", forgotPassword);
router.post("/reset-code-verify", verifyResetCode);
router.post("/reset-password", resetPassword);

router.get(
  "/google/callback",
  passport.authenticate("google", { session: false }),
  (req, res) => {
     const token = req.user.token;
    res.redirect(`${process.env.FRONTEND_SUCCESS_URL}?token=${token}`);
  }
);


export default router;


