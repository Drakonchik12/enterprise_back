import User from "../models/user.model.js";
import jwt from "jsonwebtoken";
import { sendEmail } from "../utils/sendEmail.js";
import bcrypt from "bcrypt"; 
/**
 * @swagger
 * tags:
 *   name: Users
 *   description: User registration and email verification
 */

/**
 * @swagger
 * /users/register:
 *   post:
 *     summary: Register a new user
 *     tags: [Users]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - firstName
 *               - lastName
 *               - login
 *               - phone
 *               - email
 *               - password
 *             properties:
 *               firstName:
 *                 type: string
 *                 example: John
 *               lastName:
 *                 type: string
 *                 example: Doe
 *               middleName:
 *                 type: string
 *                 example: Alan
 *               login:
 *                 type: string
 *                 example: johndoe123
 *               phone:
 *                 type: string
 *                 example: "+380971234567"
 *               email:
 *                 type: string
 *                 example: johndoe@gmail.com
 *               password:
 *                 type: string
 *                 example: "StrongPass123"
 *     responses:
 *       201:
 *         description: User created. Verification code sent to email.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 userId:
 *                   type: string
 *       400:
 *         description: User already exists or invalid data
 *       500:
 *         description: Server error
 */
export const registerUser = async (req, res) => {
  try {
    const { firstName, lastName, middleName, login, phone, email, password } = req.body;

    const existingUser = await User.findOne({ $or: [{ email }, { phone }, { login }] });
    if (existingUser) {
      return res.status(400).json({ message: "User with this email, phone, or login already exists." });
    }

    const verificationCode = Math.floor(100000 + Math.random() * 900000).toString();

    const newUser = await User.create({
      firstName,
      lastName,
      middleName,
      login,
      phone,
      email,
      password,
      verificationCode,
      verificationCodeExpires: Date.now() + 15 * 60 * 1000,
    });

    await sendEmail(email, "Email Verification Code", `Your verification code is: ${verificationCode}`);

    res.status(201).json({
      message: "User created. Verification code sent to email.",
      userId: newUser._id,
    });
  } catch (error) {
    console.error("Register error:", error);
    res.status(500).json({ message: "Server error during registration." });
  }
};

/**
 * @swagger
 * /users/verify:
 *   post:
 *     summary: Verify user email
 *     tags: [Users]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - code
 *             properties:
 *               email:
 *                 type: string
 *                 example: johndoe@gmail.com
 *               code:
 *                 type: string
 *                 example: "123456"
 *     responses:
 *       200:
 *         description: Email verified successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 token:
 *                   type: string
 *                 user:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: string
 *                     firstName:
 *                       type: string
 *                     lastName:
 *                       type: string
 *                     email:
 *                       type: string
 *                     isAdmin:
 *                       type: boolean
 *       400:
 *         description: Invalid or expired code
 *       404:
 *         description: User not found
 *       500:
 *         description: Server error
 */export const verifyEmail = async (req, res) => {
  try {
    const { email, code } = req.body;

    const user = await User.findOne({ email }).select("+verificationCode +verificationCodeExpires +password");
    if (!user) return res.status(404).json({ message: "User not found." });

    if (user.isEmailVerified)
      return res.status(400).json({ message: "Email is already verified." });

    if (user.verificationCode !== code)
      return res.status(400).json({ message: "Invalid verification code." });

    if (user.verificationCodeExpires < Date.now())
      return res.status(400).json({ message: "Verification code has expired." });

    // Подтверждаем email
    user.isEmailVerified = true;
    user.verificationCode = undefined;
    user.verificationCodeExpires = undefined;
    await user.save();

    // Получаем объект пользователя без пароля
    const { password, ...userData } = user.toObject();

    // Генерируем токен с полной инфой о пользователе (кроме пароля)
    const token = jwt.sign(userData, process.env.JWT_SECRET, { expiresIn: "7d" });

    res.status(200).json({
      message: "Email verified successfully.",
      token,  // здесь вся инфа пользователя зашифрована
      user: userData, // можно вернуть для фронтенда, но токен уже содержит всё
    });

  } catch (error) {
    console.error("Verify error:", error);
    res.status(500).json({ message: "Server error during verification." });
  }
};


/**
 * @swagger
 * /users/auth:
 *   post:
 *     summary: Login user by email and password
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *             properties:
 *               email:
 *                 type: string
 *                 example: johndoe123
 *               password:
 *                 type: string
 *                 example: StrongPass123
 *     responses:
 *       200:
 *         description: Login successful
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 token:
 *                   type: string
 *                 user:
 *                   type: object
 */
export const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required." });
    }

    // Ищем пользователя строго по email (регистронезависимо)
    const user = await User.findOne({ email: { $regex: `^${email}$`, $options: "i" } })
      .select("+password");

    if (!user) return res.status(404).json({ message: "User not found." });
    

    const isMatch = await bcrypt.hash(password, user.password);
    if (!isMatch) return res.status(401).json({ message: "Invalid password." });

    // Убираем пароль из объекта
    const { password: pwd, ...userData } = user.toObject();

    // Генерируем токен с полной информацией о пользователе
    const token = jwt.sign(userData, process.env.JWT_SECRET, { expiresIn: "7d" });

    res.status(200).json({
      message: "Login successful",
      token,
      user: userData
    });

  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ message: "Server error during login." });
  }
};


/**
 * @swagger
 * /users/account:
 *   put:
 *     summary: Update the authenticated user's account
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               firstName:
 *                 type: string
 *                 example: Inga
 *               lastName:
 *                 type: string
 *                 example: Matynina
 *               middleName:
 *                 type: string
 *                 example: Oleksandrivna
 *               login:
 *                 type: string
 *                 example: dracoshaaa
 *               phone:
 *                 type: string
 *                 example: "+380971234567"
 *               email:
 *                 type: string
 *                 example: ingamatynina392@gmail.com
 *     responses:
 *       200:
 *         description: Account updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "Account updated successfully"
 *                 user:
 *                   type: object
 *                   properties:
 *                     _id:
 *                       type: string
 *                     firstName:
 *                       type: string
 *                     lastName:
 *                       type: string
 *                     middleName:
 *                       type: string
 *                     login:
 *                       type: string
 *                     phone:
 *                       type: string
 *                     email:
 *                       type: string
 *                     isAdmin:
 *                       type: boolean
 *                     isEmailVerified:
 *                       type: boolean
 *       401:
 *         description: Unauthorized (no token or invalid token)
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "No token provided"
 *       500:
 *         description: Server error while updating account
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "Server error while updating account"
 *
 * components:
 *   securitySchemes:
 *     bearerAuth:
 *       type: http
 *       scheme: bearer
 *       bearerFormat: JWT
 */

export const updateAccount = async (req, res) => {
  try {
    const user = req.user; // пользователь из middleware (auth)
    const { firstName, lastName, middleName, login, phone, email } = req.body;

    // Обновляем только переданные поля
    if (firstName) user.firstName = firstName;
    if (lastName) user.lastName = lastName;
    if (middleName) user.middleName = middleName;
    if (login) user.login = login;
    if (phone) user.phone = phone;
    if (email) user.email = email;

    await user.save();

    const { password, ...userData } = user.toObject();

    // 🔐 Генерация нового токена со всеми данными пользователя
    const newToken = jwt.sign(userData, process.env.JWT_SECRET, {
      expiresIn: "30d",
    });

    res.status(200).json({
      message: "Account updated successfully",
      user: userData,
      token: newToken, // возвращаем новый токен с обновлёнными данными
    });
  } catch (err) {
    console.error("Update account error:", err);
    res.status(500).json({ message: "Server error while updating account" });
  }
};
/**
 * @swagger
 * /users/change-password:
 *   put:
 *     summary: Change user's password
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - oldPassword
 *               - newPassword
 *             properties:
 *               oldPassword:
 *                 type: string
 *                 example: "OldPass123"
 *               newPassword:
 *                 type: string
 *                 example: "NewPass456"
 *     responses:
 *       200:
 *         description: Password updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *       400:
 *         description: Invalid old password
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */
export const changePassword = async (req, res) => {
  try {
    const { oldPassword, newPassword } = req.body;

    if (!oldPassword || !newPassword) {
      return res.status(400).json({ message: "Old and new passwords are required." });
    }

    // Берём пользователя с паролем
    const userWithPassword = await User.findById(req.user._id).select("+password");
    if (!userWithPassword) return res.status(404).json({ message: "User not found." });

    const isMatch = await bcrypt.hash(oldPassword, userWithPassword.password);
    if (!isMatch) return res.status(400).json({ message: "Old password is incorrect." });

    const salt = await bcrypt.genSalt(10);
    userWithPassword.password = await bcrypt.hash(newPassword, salt);

    await userWithPassword.save();

    res.status(200).json({ message: "Password updated successfully." });
  } catch (err) {
    console.error("Change password error:", err);
    res.status(500).json({ message: "Server error while changing password." });
  }
};


/**
 * @swagger
 * tags:
 *   name: Admin
 *   description: User management and statistics (admin only)
 */

/**
 * @swagger
 * /users/admin/users:
 *   get:
 *     summary: Get all users (admin only)
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of all users
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 users:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       _id:
 *                         type: string
 *                       firstName:
 *                         type: string
 *                       lastName:
 *                         type: string
 *                       email:
 *                         type: string
 *                       login:
 *                         type: string
 *                       isAdmin:
 *                         type: boolean
 *                       createdAt:
 *                         type: string
 *                       isEmailVerified:
 *                         type: boolean
 *       403:
 *         description: Access denied (admin only)
 *       500:
 *         description: Server error
 */
export const getAllUsers = async (req, res) => {
  try {
    if (!req.user?.isAdmin)
      return res.status(403).json({ message: "Access denied — admin only." });

    const users = await User.find({}, "-password -verificationCode -verificationCodeExpires")
      .sort({ createdAt: -1 });

    res.status(200).json({ users });
  } catch (error) {
    console.error("Get users error:", error);
    res.status(500).json({ message: "Server error while fetching users." });
  }
};


/**
 * @swagger
 * /users/admin/users/{id}/make-admin:
 *   put:
 *     summary: Make a user an admin (admin only)
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         schema:
 *           type: string
 *         description: User ID
 *     responses:
 *       200:
 *         description: User promoted to admin
 *       403:
 *         description: Access denied
 *       404:
 *         description: User not found
 *       500:
 *         description: Server error
 */
export const makeUserAdmin = async (req, res) => {
  try {
    if (!req.user?.isAdmin)
      return res.status(403).json({ message: "Access denied — admin only." });

    const { id } = req.params;
    const user = await User.findById(id);
    if (!user) return res.status(404).json({ message: "User not found." });

    if (user.isAdmin)
      return res.status(400).json({ message: "User is already an admin." });

    user.isAdmin = true;
    await user.save();

    res.status(200).json({
      message: `User ${user.login} is now an admin.`,
      user,
    });
  } catch (error) {
    console.error("Make admin error:", error);
    res.status(500).json({ message: "Server error while updating user role." });
  }
};


/**
 * @swagger
 * /users/admin/users/statistics:
 *   get:
 *     summary: Get user statistics (admin only)
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Returns total user count, verified users, and admins
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 totalUsers:
 *                   type: number
 *                 verifiedUsers:
 *                   type: number
 *                 adminUsers:
 *                   type: number
 *                 newUsersLast7Days:
 *                   type: number
 *       403:
 *         description: Access denied (admin only)
 *       500:
 *         description: Server error
 */
export const getUserStatistics = async (req, res) => {
  try {
    if (!req.user?.isAdmin)
      return res.status(403).json({ message: "Access denied — admin only." });

    const totalUsers = await User.countDocuments();
    const verifiedUsers = await User.countDocuments({ isEmailVerified: true });
    const adminUsers = await User.countDocuments({ isAdmin: true });

    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const newUsersLast7Days = await User.countDocuments({
      createdAt: { $gte: sevenDaysAgo },
    });

    res.status(200).json({
      totalUsers,
      verifiedUsers,
      adminUsers,
      newUsersLast7Days,
    });
  } catch (error) {
    console.error("User statistics error:", error);
    res.status(500).json({ message: "Server error while getting statistics." });
  }
};

/**
 * @swagger
 * /users/resend-code:
 *   post:
 *     summary: Resend verification code (for unverified users)
 *     tags: [Users]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *             properties:
 *               email:
 *                 type: string
 *                 example: johndoe@gmail.com
 *     responses:
 *       200:
 *         description: Verification code resent successfully
 *       400:
 *         description: Email is already verified or invalid
 *       404:
 *         description: User not found
 *       500:
 *         description: Server error
 */
export const resendVerificationCode = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ message: "Email is required." });
    }

    const user = await User.findOne({ email }).select(
      "+verificationCode +verificationCodeExpires"
    );
    if (!user) {
      return res.status(404).json({ message: "User not found." });
    }

    if (user.isEmailVerified) {
      return res.status(400).json({ message: "Email is already verified." });
    }

    // Генерируем новый код и срок действия
    const newCode = Math.floor(100000 + Math.random() * 900000).toString();
    user.verificationCode = newCode;
    user.verificationCodeExpires = Date.now() + 15 * 60 * 1000;

    await user.save();

    // Отправляем код
    await sendEmail(
      email,
      "Email Verification Code (Resent)",
      `Your new verification code is: ${newCode}`
    );

    res.status(200).json({
      message: "New verification code sent to email.",
    });
  } catch (error) {
    console.error("Resend verification code error:", error);
    res.status(500).json({ message: "Server error while resending code." });
  }
};

/**
 * @swagger
 * /users/forgot-password:
 *   post:
 *     summary: Request password reset code
 *     tags: [Users]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *             properties:
 *               email:
 *                 type: string
 *                 example: johndoe@gmail.com
 *     responses:
 *       200:
 *         description: Reset code sent to email
 *       404:
 *         description: User not found
 *       500:
 *         description: Server error
 */export const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email });

    if (!user) return res.status(404).json({ message: "User not found." });

    // Генерируем новый код
    const resetCode = String(Math.floor(100000 + Math.random() * 900000)).padStart(6, "0");

    user.resetPasswordCode = resetCode;
    user.resetPasswordExpires = Date.now() + 15 * 60 * 1000; // +15 минут

    await user.save(); // ✅ сохраняем один раз!

    await sendEmail(email, "Reset Password Code", `Your reset code is: ${resetCode}`);

    res.status(200).json({ message: "Reset code sent to email." });
  } catch (error) {
    console.error("Forgot password error:", error);
    res.status(500).json({ message: "Server error while requesting password reset." });
  }
};


/**
 * @swagger
 * /users/reset-code-verify:
 *   post:
 *     summary: Verify password reset code
 *     tags: [Users]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - code
 *             properties:
 *               email:
 *                 type: string
 *                 example: johndoe@gmail.com
 *               code:
 *                 type: string
 *                 example: "123456"
 *     responses:
 *       200:
 *         description: Code is valid
 *       400:
 *         description: Invalid or expired code
 *       404:
 *         description: User not found
 *       500:
 *         description: Server error
 */// ✅ Надёжная проверка кода сброса
export const verifyResetCode = async (req, res) => {
  try {
    let { email, code } = req.body;

    // 1) Валидация входных данных
    if (!email || !code) {
      return res.status(400).json({ message: "Email and code are required." });
    }

    // 2) Нормализация
    const emailNorm = String(email).trim();
    const codeNorm = String(code).trim();

    // 3) Ищем регистронезависимо (важно при lowercase в схеме)
    const user = await User.findOne({
      email: { $regex: `^${emailNorm}$`, $options: "i" }
    }).select("+resetPasswordCode +resetPasswordExpires");

    if (!user) {
      return res.status(404).json({ message: "User not found." });
    }

    // 4) Проверяем, что код вообще есть
    if (!user.resetPasswordCode || !user.resetPasswordExpires) {
      return res.status(400).json({ message: "No active reset code. Request a new one." });
    }

    // 5) Срок действия
    if (user.resetPasswordExpires < Date.now()) {
      return res.status(400).json({ message: "Code expired." });
    }

    // 6) Сравнение как строк (обрезаем пробелы, сохраняем leading zeros)
    const userCode = String(user.resetPasswordCode).trim();

    if (userCode !== codeNorm) {
      return res.status(400).json({ message: "Invalid code." });
    }

    // (опционально) можно сразу пометить, что код подтверждён, и разрешить смену пароля
    // user.resetPasswordCodeVerified = true; await user.save();

    return res.status(200).json({ message: "Code is valid." });
  } catch (error) {
    console.error("Verify reset code error:", error);
    return res.status(500).json({ message: "Server error while verifying code." });
  }
};


/**
 * @swagger
 * /users/reset-password:
 *   post:
 *     summary: Reset password using code
 *     tags: [Users]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - code
 *               - newPassword
 *             properties:
 *               email:
 *                 type: string
 *                 example: johndoe@gmail.com
 *               code:
 *                 type: string
 *                 example: "123456"
 *               newPassword:
 *                 type: string
 *                 example: "NewPass123"
 *     responses:
 *       200:
 *         description: Password successfully reset
 *       400:
 *         description: Invalid or expired code
 *       404:
 *         description: User not found
 *       500:
 *         description: Server error
 */
export const resetPassword = async (req, res) => {
  try {
    const { email, code, newPassword } = req.body;
    const user = await User.findOne({ email }).select("+resetPasswordCode +resetPasswordExpires +password");

    if (!user) return res.status(404).json({ message: "User not found." });
    if (user.resetPasswordCode !== code) return res.status(400).json({ message: "Invalid code." });
    if (user.resetPasswordExpires < Date.now()) return res.status(400).json({ message: "Code expired." });

    user.password = newPassword;
    user.resetPasswordCode = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    res.status(200).json({ message: "Password reset successfully." });
  } catch (error) {
    console.error("Reset password error:", error);
    res.status(500).json({ message: "Server error while resetting password." });
  }
};
