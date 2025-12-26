import News from "../models/news.model.js";

/**
 * @swagger
 * tags:
 *   name: News
 *   description: API endpoints for managing news articles
 */

/**
 * @swagger
 * /news:
 *   post:
 *     summary: Create a news article (admin only)
 *     description: Creates a new news article. Only accessible to users with admin privileges.
 *     tags: [News]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - title
 *               - text
 *             properties:
 *               title:
 *                 type: string
 *                 example: "Opening of the new community center"
 *               text:
 *                 type: string
 *                 example: "Today, the new community support center was officially opened in Kyiv."
 *               imageUrl:
 *                 type: string
 *                 example: "https://example.com/image.jpg"
 *               tags:
 *                 type: array
 *                 items:
 *                   type: string
 *                 example: ["community", "announcement"]
 *     responses:
 *       201:
 *         description: News article successfully created
 *       400:
 *         description: Missing required fields
 *       403:
 *         description: Access denied — admin only
 *       500:
 *         description: Server error while creating news
 */
export const createNews = async (req, res) => {
  try {
    if (!req.user.isAdmin) {
      return res.status(403).json({ message: "Access denied. Admins only." });
    }

    const { title, text, imageUrl, tags } = req.body;
    if (!title || !text) {
      return res.status(400).json({ message: "Title and text are required." });
    }

    const news = new News({ title, text, imageUrl, tags });
    await news.save();

    res.status(201).json({
      message: "News created successfully",
      news,
    });
  } catch (error) {
    console.error("Create news error:", error);
    res.status(500).json({ message: "Server error while creating news" });
  }
};

/**
 * @swagger
 * /news:
 *   get:
 *     summary: Get all news articles
 *     description: Returns all news articles available in the system. Publicly accessible.
 *     tags: [News]
 *     responses:
 *       200:
 *         description: Successfully retrieved all news
 *       500:
 *         description: Server error while fetching news
 */
export const getAllNews = async (req, res) => {
  try {
    const newsList = await News.find().sort({ createdAt: -1 });
    res.status(200).json({ news: newsList });
  } catch (error) {
    console.error("Get news error:", error);
    res.status(500).json({ message: "Server error while fetching news" });
  }
};

/**
 * @swagger
 * /news/{id}:
 *   get:
 *     summary: Get news article by ID
 *     description: Retrieves a single news article using its unique identifier.
 *     tags: [News]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: News article ID
 *     responses:
 *       200:
 *         description: Successfully retrieved the news article
 *       404:
 *         description: News not found
 *       500:
 *         description: Server error while fetching the news
 */
export const getNewsById = async (req, res) => {
  try {
    const { id } = req.params;
    const news = await News.findById(id);

    if (!news) {
      return res.status(404).json({ message: "News not found" });
    }

    res.status(200).json(news);
  } catch (error) {
    console.error("Get news by ID error:", error);
    res.status(500).json({ message: "Server error while fetching news" });
  }
};

/**
 * @swagger
 * /news/{id}:
 *   put:
 *     summary: Update a news article (admin only)
 *     description: Fully updates an existing news article by ID. Only accessible to admins.
 *     tags: [News]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: News article ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               title:
 *                 type: string
 *                 example: "Updated news title"
 *               text:
 *                 type: string
 *                 example: "Updated text of the news article."
 *               imageUrl:
 *                 type: string
 *                 example: "https://example.com/updated.jpg"
 *               tags:
 *                 type: array
 *                 items:
 *                   type: string
 *                 example: ["update", "city"]
 *     responses:
 *       200:
 *         description: News successfully updated
 *       403:
 *         description: Access denied — admin only
 *       404:
 *         description: News not found
 *       500:
 *         description: Server error while updating news
 */
export const updateNews = async (req, res) => {
  try {
    if (!req.user.isAdmin) {
      return res.status(403).json({ message: "Access denied. Admins only." });
    }

    const { id } = req.params;
    const { title, text, imageUrl, tags } = req.body;

    const news = await News.findByIdAndUpdate(
      id,
      { title, text, imageUrl, tags },
      { new: true }
    );

    if (!news) {
      return res.status(404).json({ message: "News not found" });
    }

    res.status(200).json({
      message: "News updated successfully",
      news,
    });
  } catch (error) {
    console.error("Update news error:", error);
    res.status(500).json({ message: "Server error while updating news" });
  }
};

/**
 * @swagger
 * /news/{id}:
 *   patch:
 *     summary: Partially update a news article (admin only)
 *     description: Updates specific fields of a news article by ID. Only accessible to admins.
 *     tags: [News]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: News article ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               title:
 *                 type: string
 *               text:
 *                 type: string
 *               imageUrl:
 *                 type: string
 *               tags:
 *                 type: array
 *                 items:
 *                   type: string
 *     responses:
 *       200:
 *         description: News successfully patched
 *       403:
 *         description: Access denied — admin only
 *       404:
 *         description: News not found
 *       500:
 *         description: Server error while patching news
 */
export const patchNews = async (req, res) => {
  try {
    if (!req.user.isAdmin) {
      return res.status(403).json({ message: "Access denied. Admins only." });
    }

    const { id } = req.params;
    const updates = req.body;

    const news = await News.findByIdAndUpdate(id, updates, { new: true });
    if (!news) {
      return res.status(404).json({ message: "News not found" });
    }

    res.status(200).json({
      message: "News patched successfully",
      news,
    });
  } catch (error) {
    console.error("Patch news error:", error);
    res.status(500).json({ message: "Server error while patching news" });
  }
};

/**
 * @swagger
 * /news/{id}:
 *   delete:
 *     summary: Delete a news article (admin only)
 *     description: Deletes a news article by ID. Only accessible to admins.
 *     tags: [News]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: News article ID
 *     responses:
 *       200:
 *         description: News deleted successfully
 *       403:
 *         description: Access denied — admin only
 *       404:
 *         description: News not found
 *       500:
 *         description: Server error while deleting news
 */
export const deleteNews = async (req, res) => {
  try {
    if (!req.user.isAdmin) {
      return res.status(403).json({ message: "Access denied. Admins only." });
    }

    const { id } = req.params;
    const news = await News.findByIdAndDelete(id);

    if (!news) {
      return res.status(404).json({ message: "News not found" });
    }

    res.status(200).json({ message: "News deleted successfully" });
  } catch (error) {
    console.error("Delete news error:", error);
    res.status(500).json({ message: "Server error while deleting news" });
  }
};


/**
 * @swagger
 * /news/admin/statistics:
 *   get:
 *     summary: Get news statistics (admin only)
 *     description: Returns aggregated statistics about all news articles. Only accessible to admins.
 *     tags: [News]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Returns statistics about news
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 totalNews:
 *                   type: number
 *                   example: 45
 *                 newNewsLast7Days:
 *                   type: number
 *                   example: 4
 *                 tagStats:
 *                   type: object
 *                   additionalProperties:
 *                     type: number
 *                   example:
 *                     community: 10
 *                     announcement: 15
 *                     update: 20
 *                 latestNews:
 *                   type: object
 *                   properties:
 *                     title:
 *                       type: string
 *                       example: "City reconstruction project started"
 *                     date:
 *                       type: string
 *                       example: "2025-10-17T10:20:30.000Z"
 *       403:
 *         description: Access denied — admin only
 *       500:
 *         description: Server error while fetching statistics
 */
export const getNewsStatistics = async (req, res) => {
  try {
    // проверяем права администратора
    if (!req.user?.isAdmin) {
      return res.status(403).json({ message: "Access denied — admin only" });
    }

    // Общее количество новостей
    const totalNews = await News.countDocuments();

    // Количество новостей за последние 7 дней
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const newNewsLast7Days = await News.countDocuments({
      createdAt: { $gte: sevenDaysAgo },
    });

    // Группировка по тегам
    const tagAggregation = await News.aggregate([
      { $unwind: "$tags" },
      { $group: { _id: "$tags", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);
    const tagStats = Object.fromEntries(
      tagAggregation.map((t) => [t._id, t.count])
    );

    // Последняя новость
    const latest = await News.findOne().sort({ createdAt: -1 }).select("title createdAt");

    res.status(200).json({
      totalNews,
      newNewsLast7Days,
      tagStats,
      latestNews: latest
        ? { title: latest.title, date: latest.createdAt }
        : null,
    });
  } catch (error) {
    console.error("News statistics error:", error);
    res.status(500).json({ message: "Server error while fetching statistics" });
  }
};