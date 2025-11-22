const express = require('express');
const authMiddleware = require('../middleware/auth');
const adkService = require('../services/adkService');

const router = express.Router();

// Generate news
router.post('/generate', authMiddleware, async (req, res) => {
  try {
    const { topic } = req.body;
    const userEmail = req.user.email;

    if (!topic || !topic.trim()) {
      return res.status(400).json({ error: 'Topic is required' });
    }

    // Create prompt
    const prompt = `Tell latest news related to ${topic}`;

    // Call ADK service
    const result = await adkService.runAgent('News_Teller', userEmail, prompt);

    res.json({
      success: true,
      news: result.content,
      sessionId: result.sessionId,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({ 
      error: 'Failed to generate news', 
      details: error.message 
    });
  }
});

module.exports = router;

