import axios from "axios";
import TenderLink from "../models/requestwithtenders.model.js";

// ✅ Универсальная функция получения тендера по ID
export async function fetchTenderDetails(tenderId) {
  const url = `https://public.api.openprocurement.org/api/2.5/tenders/${tenderId}`;
  const res = await axios.get(url);
  return res.data.data;
}

/**
 * @swagger
 * tags:
 *   name: Tenders
 *   description: API for fetching tenders and linking them with user requests
 */

/* ============================================================
   ✅ SCHEMAS
============================================================ */

/**
 * @swagger
 * components:
 *   schemas:
 *     TenderLink:
 *       type: object
 *       properties:
 *         _id:
 *           type: string
 *         requestId:
 *           type: string
 *         tenderId:
 *           type: string
 *         tenderData:
 *           type: object
 *       example:
 *         _id: "67a123456789abcd01234567"
 *         requestId: "679f123456789abcd01234ff"
 *         tenderId: "eb7386581c864e0fab604ce7a231387f"
 *         tenderData:
 *           title: "Construction services"
 *           status: "active"
 */

/* ============================================================
   ✅ GET /tenders — получить последние тендеры
============================================================ */

/**
 * @swagger
 * /tenders:
 *   get:
 *     summary: Get full detailed tenders from Ukraine
 *     tags: [Tenders]
 *     description: Fetches 10 latest tenders from ProZorro and loads detailed info for each one.
 *     responses:
 *       200:
 *         description: Detailed tender data
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 tenders:
 *                   type: array
 *                   items:
 *                     type: object
 *       500:
 *         description: Server error while fetching detailed tenders
 */
export const getTenders = async (req, res) => {
  try {
    const listResponse = await axios.get(
      "https://public.api.openprocurement.org/api/2.5/tenders",
      {
        params: {
          descending: 1,
          limit: 10,
        },
      }
    );

    const tendersList = listResponse.data.data;

    const detailed = await Promise.all(
      tendersList.map(async (t) => {
        try {
          const full = await axios.get(
            `https://public.api.openprocurement.org/api/2.5/tenders/${t.id}`
          );
          return full.data.data;
        } catch (e) {
          console.error("Error loading tender details:", t.id);
          return null;
        }
      })
    );

    const filtered = detailed.filter((d) => d !== null);

    res.status(200).json({
      message: "Detailed tenders fetched successfully",
      tenders: filtered,
    });
  } catch (error) {
    console.error("Tender fetch error:", error);
    res
      .status(500)
      .json({ message: "Server error while fetching detailed tenders" });
  }
};

/* ---------------------------------------------------------
   ✅ CRUD для связки Request → Tender (TenderLink)
--------------------------------------------------------- */

/**
 * @swagger
 * /tenders/tender-link:
 *   post:
 *     summary: Create link between Request and Tender
 *     tags: [Tenders]
 *     description: Creates a link in DB and fetches tender details from ProZorro.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - requestId
 *               - tenderId
 *             properties:
 *               requestId:
 *                 type: string
 *               tenderId:
 *                 type: string
 *     responses:
 *       200:
 *         description: Link created
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/TenderLink'
 *       404:
 *         description: Tender not found
 *       500:
 *         description: Failed to create tender link
 */
export const createTenderLink = async (req, res) => {
  try {
    const { requestId, tenderId } = req.body;

    const tenderData = await fetchTenderDetails(tenderId);

    const link = await TenderLink.create({
      requestId,
      tenderId,
      tenderData,
    });

    res.json({
      message: "Tender link created",
      link,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to create tender link" });
  }
};

/**
 * @swagger
 * /tenders/tender-link/{id}:
 *   get:
 *     summary: Get tender link by ID
 *     tags: [Tenders]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Tender link data
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/TenderLink'
 *       404:
 *         description: Link not found
 *       500:
 *         description: Failed to fetch tender link
 */
export const getTenderLink = async (req, res) => {
  try {
    const link = await TenderLink.findById(req.params.id).populate("requestId");
    res.json(link);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch tender link" });
  }
};

/**
 * @swagger
 * /tenders/tender-link/{id}:
 *   put:
 *     summary: Update tender link with new tender ID
 *     tags: [Tenders]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - tenderId
 *             properties:
 *               tenderId:
 *                 type: string
 *     responses:
 *       200:
 *         description: Link updated
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/TenderLink'
 *       404:
 *         description: Tender not found
 *       500:
 *         description: Failed to update tender link
 */
export const updateTenderLink = async (req, res) => {
  try {
    const { tenderId } = req.body;

    const tenderData = await fetchTenderDetails(tenderId);

    const link = await TenderLink.findByIdAndUpdate(
      req.params.id,
      {
        tenderId,
        tenderData,
      },
      { new: true }
    );

    res.json({
      message: "Tender link updated",
      link,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to update tender link" });
  }
};

/**
 * @swagger
 * /tenders/tender-link/{id}:
 *   delete:
 *     summary: Delete tender link
 *     tags: [Tenders]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Tender link deleted
 *       500:
 *         description: Failed to delete tender link
 */
export const deleteTenderLink = async (req, res) => {
  try {
    await TenderLink.findByIdAndDelete(req.params.id);

    res.json({ message: "Tender link deleted" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to delete tender link" });
  }
};

/**
 * @swagger
 * /tenders/by-request/{requestId}:
 *   get:
 *     summary: Find tender linked to a specific request
 *     tags: [Tenders]
 *     description: Returns the tender data associated with the given request ID.
 *     parameters:
 *       - in: path
 *         name: requestId
 *         required: true
 *         schema:
 *           type: string
 *         description: The ID of the request to find its linked tender
 *     responses:
 *       200:
 *         description: Tender found and returned
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 tender:
 *                   $ref: '#/components/schemas/TenderLink'
 *       404:
 *         description: No tender linked to this request
 *       500:
 *         description: Server error while searching for tender
 */
export const getTenderByRequestId = async (req, res) => {
  try {
    const { requestId } = req.params;

    // Находим связку TenderLink по requestId
    const link = await TenderLink.findOne({ requestId });

    if (!link) {
      return res.status(404).json({
        message: "No tender linked to this request ID",
      });
    }

    res.status(200).json({
      message: "Tender linked to request found",
      tender: link.tenderData,
    });
  } catch (err) {
    console.error("Error fetching tender by requestId:", err);
    res
      .status(500)
      .json({ error: "Server error while fetching tender by requestId" });
  }
};

/**
 * @swagger
 * /tenders/ai/estimate:
 *   post:
 *     summary: Get AI-based reconstruction cost estimation
 *     tags: [AI]
 *     description: Sends a building description to OpenAI and returns the estimated restoration cost in UAH.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - prompt
 *             properties:
 *               prompt:
 *                 type: string
 *                 description: Description of the damaged building for cost estimation
 *                 example: "Two-story residential building, partial roof destruction, broken windows, wall cracks."
 *     responses:
 *       200:
 *         description: AI successfully returned cost estimation
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "AI reconstruction cost estimate generated successfully."
 *                 aiResponse:
 *                   type: string
 *                   example: "Estimated reconstruction cost: 250,000–320,000 ₴. Major costs: roofing, facade repairs, and insulation."
 *       400:
 *         description: Invalid or missing input prompt
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: string
 *                   example: "No prompt provided"
 *       500:
 *         description: OpenAI API or server error
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: string
 *                   example: "Server error while contacting AI"
 */
export const getAiEstimate = async (req, res) => {
  try {
    const { prompt } = req.body;

    if (!prompt) {
      return res.status(400).json({ error: "No prompt provided" });
    }

    // === Запрос к OpenAI ===
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content:
              "You are an expert in construction and building restoration cost estimation in Ukraine. Analyze the prompt and return approximate cost range (in UAH) and short explanation.",
          },
          { role: "user", content: prompt },
        ],
        temperature: 0.4,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      console.error("OpenAI error:", data);
      return res.status(500).json({
        error:
          data.error?.message ||
          "Failed to retrieve data from OpenAI API.",
      });
    }

    const aiResponse =
      data.choices?.[0]?.message?.content ||
      "No meaningful response from AI.";

    res.status(200).json({
      message: "AI reconstruction cost estimate generated successfully.",
      aiResponse,
    });
  } catch (err) {
    console.error("AI estimation error:", err);
    res.status(500).json({ error: "Server error while contacting AI" });
  }
};

