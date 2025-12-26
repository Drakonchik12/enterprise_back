import Request from "../models/request.model.js";

/**
 * @swagger
 * /requests/requests:
 *   post:
 *     summary: Create a new request
 *     description: Creates a new repair/construction request. User is taken from JWT token.
 *     tags: [Requests]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - address
 *               - objectType
 *               - problem
 *             properties:
 *               address:
 *                 type: string
 *                 example: "вул. Шевченка, 25, Київ"
 *               objectType:
 *                 type: string
 *                 example: "житловий будинок"
 *               problem:
 *                 type: string
 *                 example: "пошкоджено дах після обстрілу"
 *               budget:
 *                 type: number
 *                 example: 15000
 *               comment:
 *                 type: string
 *                 example: "Потрібно терміново дощенту відновити дах"
 *     responses:
 *       201:
 *         description: Request created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Request created successfully
 *                 request:
 *                   $ref: '#/components/schemas/Request'
 *       400:
 *         description: Missing required fields
 *       500:
 *         description: Server error
 */
export const createRequest = async (req, res) => {
  try {
    const { address, objectType, problem, budget, comment } = req.body;

    if (!address || !objectType || !problem) {
      return res.status(400).json({ message: "Address, objectType, and problem are required." });
    }

    const newRequest = new Request({
      user: req.user._id, // пользователь из токена
      address,
      objectType,
      problem,
      budget,
      comment,
    });

    await newRequest.save();

    res.status(201).json({
      message: "Request created successfully",
      request: newRequest,
    });
  } catch (error) {
    console.error("Create request error:", error);
    res.status(500).json({ message: "Server error while creating request." });
  }
};


/**
 * @swagger
 * /requests/my:
 *   get:
 *     summary: Get all requests of the logged-in user
 *     description: Returns all requests created by the user (based on token).
 *     tags: [Requests]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of user's requests
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 requests:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Request'
 *       401:
 *         description: Unauthorized (no or invalid token)
 *       500:
 *         description: Server error
 */
export const getMyRequests = async (req, res) => {
  try {
    const userId = req.user._id; // берём ID пользователя из токена

    const requests = await Request.find({ user: userId }).sort({ createdAt: -1 });

    res.status(200).json({ requests });
  } catch (error) {
    console.error("Get user requests error:", error);
    res.status(500).json({ message: "Server error while fetching requests." });
  }
};

/**
 * @swagger
 * /requests/all:
 *   get:
 *     summary: Get all requests (admin only)
 *     description: Returns all requests in the system. Only available for admin users.
 *     tags: [Requests]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of all requests
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 requests:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Request'
 *       401:
 *         description: Unauthorized (no or invalid token)
 *       403:
 *         description: Access denied — only admin can view all requests
 *       500:
 *         description: Server error
 */
export const getAllRequests = async (req, res) => {
  try {
    const user = req.user; // пользователь берется из токена (authMiddleware)

    if (!user.isAdmin) {
      return res.status(403).json({ message: "Access denied. Admins only." });
    }

    const requests = await Request.find().populate("user", "firstName lastName email login").sort({ createdAt: -1 });

    res.status(200).json({ requests });
  } catch (error) {
    console.error("Get all requests error:", error);
    res.status(500).json({ message: "Server error while fetching all requests." });
  }
};


/**
 * @swagger
 * /requests/requests/{id}:
 *   put:
 *     summary: Update user request by ID
 *     description: Allows a user to update their own request only if its status is "submitted".
 *     tags: [Requests]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Request ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               address:
 *                 type: string
 *               objectType:
 *                 type: string
 *               problem:
 *                 type: string
 *               budget:
 *                 type: number
 *               comment:
 *                 type: string
 *     responses:
 *       200:
 *         description: Request updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 request:
 *                   $ref: '#/components/schemas/Request'
 *       400:
 *         description: Request cannot be edited (wrong status)
 *       403:
 *         description: Access denied (not owner)
 *       404:
 *         description: Request not found
 *       500:
 *         description: Server error
 */
export const updateRequest = async (req, res) => {
  try {
    const userId = req.user._id; // пользователь из токена
    const { id } = req.params; // ID заявки из URL

    // Находим заявку
    const request = await Request.findById(id);
    if (!request) {
      return res.status(404).json({ message: "Request not found" });
    }

    // Проверяем, что пользователь — владелец заявки
    if (request.user.toString() !== userId.toString()) {
      return res.status(403).json({ message: "Access denied. You can only edit your own requests." });
    }

    // Разрешено редактировать только заявки в статусе "submitted"
    if (request.status !== "submitted") {
      return res.status(400).json({ message: "Request cannot be edited after submission review." });
    }

    // Обновляем только переданные поля
    const { address, objectType, problem, budget, comment } = req.body;
    if (address) request.address = address;
    if (objectType) request.objectType = objectType;
    if (problem) request.problem = problem;
    if (budget !== undefined) request.budget = budget;
    if (comment) request.comment = comment;

    await request.save();

    res.status(200).json({
      message: "Request updated successfully",
      request
    });
  } catch (error) {
    console.error("Update request error:", error);
    res.status(500).json({ message: "Server error while updating request." });
  }
};

/**
 * @swagger
 * /requests/requests/{id}/status:
 *   patch:
 *     summary: Изменить статус заявки (только для администратора)
 *     description: Позволяет администратору изменить статус заявки по её ID.
 *     tags: [Requests]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: ID заявки, статус которой нужно изменить.
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - status
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [submitted, under_review, approved, rejected, in_progress, completed]
 *                 example: approved
 *     responses:
 *       200:
 *         description: Статус заявки успешно изменён.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Статус заявки успешно обновлён
 *                 request:
 *                   $ref: '#/components/schemas/Request'
 *       400:
 *         description: Недопустимый статус.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Недопустимый статус
 *       403:
 *         description: Пользователь не является администратором.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Доступ запрещён. Только админ может менять статус заявки.
 *       404:
 *         description: Заявка не найдена.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Заявка не найдена
 *       500:
 *         description: Ошибка сервера при обновлении статуса заявки.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Ошибка сервера при обновлении статуса заявки
 */



export const updateRequestStatus = async (req, res) => {
  try {
    const user = req.user; // из токена (authMiddleware)
    const { id } = req.params;
    const { status } = req.body;

    // Проверяем, что пользователь администратор
    if (!user.isAdmin) {
      return res.status(403).json({
        message: "Доступ запрещён. Только админ может менять статус заявки.",
      });
    }

    // Проверяем, что статус передан
    if (!status) {
      return res.status(400).json({ message: "Не указан новый статус." });
    }

    // Проверяем, что статус валидный
    const allowedStatuses = [
      "submitted",
      "under_review",
      "approved",
      "rejected",
      "in_progress",
      "completed",
    ];
    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({ message: "Недопустимый статус." });
    }

    // Находим заявку
    const request = await Request.findById(id);
    if (!request) {
      return res.status(404).json({ message: "Заявка не найдена." });
    }

    // Обновляем статус
    request.status = status;
    await request.save();

    res.status(200).json({
      message: "Статус заявки успешно обновлён",
      request,
    });
  } catch (error) {
    console.error("Update request status error:", error);
    res
      .status(500)
      .json({ message: "Ошибка сервера при обновлении статуса заявки." });
  }
};


/**
 * @swagger
 * /requests/requests/status/{status}:
 *   get:
 *     summary: Get all requests with a specific status (admin sees all, user only their own)
 *     tags: [Requests]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: status
 *         schema:
 *           type: string
 *           enum: [submitted, under_review, approved, rejected, in_progress, completed]
 *         required: true
 *         description: Status of the requests to retrieve
 *     responses:
 *       200:
 *         description: Successfully retrieved requests
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Request'
 *       400:
 *         description: Invalid status
 *       401:
 *         description: Unauthorized (no or invalid token)
 *       500:
 *         description: Server error
 */
export const getRequestsByStatus = async (req, res) => {
  try {
    const { status } = req.params;
    const user = req.user; // получен из authMiddleware

    // Проверка на допустимые статусы
    const validStatuses = [
      "submitted",
      "under_review",
      "approved",
      "rejected",
      "in_progress",
      "completed",
    ];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: "Invalid status value" });
    }

    // Если пользователь админ — получает все заявки
    // Если нет — только свои
    const filter = user.isAdmin
      ? { status }
      : { status, user: user._id };

    const requests = await Request.find(filter)
      .populate("user", "firstName lastName email login");

    res.status(200).json(requests);
  } catch (err) {
    console.error("Get requests by status error:", err);
    res.status(500).json({ message: "Server error while fetching requests" });
  }
};

/**
 * @swagger
 * /requests/requests/{id}:
 *   delete:
 *     summary: Delete a request by ID (only the creator can delete)
 *     tags: [Requests]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: string
 *         required: true
 *         description: ID of the request to delete
 *     responses:
 *       200:
 *         description: Request deleted successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *       403:
 *         description: Forbidden — user is not the creator
 *       404:
 *         description: Request not found
 *       500:
 *         description: Server error
 */
export const deleteRequestById = async (req, res) => {
  try {
    const { id } = req.params;
    const user = req.user; // получаем из authMiddleware

    const request = await Request.findById(id);
    if (!request) {
      return res.status(404).json({ message: "Request not found" });
    }

    // Проверяем, что пользователь — владелец заявки
    if (request.user.toString() !== user._id.toString()) {
      return res.status(403).json({ message: "You can only delete your own requests" });
    }

    // Проверяем, что статус позволяет удаление (опционально)
    if (request.status !== "submitted") {
      return res.status(400).json({ message: "Only requests with status 'submitted' can be deleted" });
    }

    await request.deleteOne();

    res.status(200).json({ message: "Request deleted successfully" });
  } catch (err) {
    console.error("Delete request error:", err);
    res.status(500).json({ message: "Server error while deleting request" });
  }
};


/**
 * @swagger
 * tags:
 *   name: Requests (Admin)
 *   description: Request statistics and management (admin only)
 */

/**
 * @swagger
 * /requests/admin/statistics:
 *   get:
 *     summary: Get request statistics (admin only)
 *     tags: [Requests (Admin)]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Returns general statistics about requests
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 totalRequests:
 *                   type: number
 *                   example: 150
 *                 statusBreakdown:
 *                   type: object
 *                   properties:
 *                     submitted:
 *                       type: number
 *                       example: 25
 *                     under_review:
 *                       type: number
 *                       example: 40
 *                     approved:
 *                       type: number
 *                       example: 35
 *                     in_progress:
 *                       type: number
 *                       example: 30
 *                     completed:
 *                       type: number
 *                       example: 15
 *                     rejected:
 *                       type: number
 *                       example: 5
 *                 totalBudget:
 *                   type: number
 *                   example: 560000
 *                 avgBudget:
 *                   type: number
 *                   example: 18666.67
 *                 newRequestsLast7Days:
 *                   type: number
 *                   example: 8
 *       403:
 *         description: Access denied — admin only
 *       500:
 *         description: Server error
 */
export const getRequestStatistics = async (req, res) => {
  try {
    if (!req.user?.isAdmin)
      return res.status(403).json({ message: "Access denied — admin only." });

    // 🔢 Общее количество заявок
    const totalRequests = await Request.countDocuments();

    // 📊 Подсчёт по статусам
    const statuses = [
      "submitted",
      "under_review",
      "approved",
      "rejected",
      "in_progress",
      "completed",
    ];

    const statusBreakdown = {};
    for (const status of statuses) {
      statusBreakdown[status] = await Request.countDocuments({ status });
    }

    // 💰 Общая и средняя сумма бюджета
    const budgets = await Request.aggregate([
      {
        $group: {
          _id: null,
          total: { $sum: "$budget" },
          avg: { $avg: "$budget" },
        },
      },
    ]);

    const totalBudget = budgets[0]?.total || 0;
    const avgBudget = budgets[0]?.avg || 0;

    // 🕒 Новые заявки за последние 7 дней
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const newRequestsLast7Days = await Request.countDocuments({
      createdAt: { $gte: sevenDaysAgo },
    });

    res.status(200).json({
      totalRequests,
      statusBreakdown,
      totalBudget,
      avgBudget,
      newRequestsLast7Days,
    });
  } catch (error) {
    console.error("Request statistics error:", error);
    res.status(500).json({ message: "Server error while getting statistics." });
  }
};