const express = require('express');
const authMiddleware = require('../middleware/auth');
const adkService = require('../services/adkService');

const router = express.Router();

// Generate story
router.post('/generate', authMiddleware, async (req, res) => {
  try {
    const { topic } = req.body;
    const userEmail = req.user.email;

    if (!topic || !topic.trim()) {
      return res.status(400).json({ error: 'Topic is required' });
    }

    // Create prompt
    const prompt = `Generate a short story about ${topic}`;

    // Call ADK service
    const result = await adkService.runAgent('Story_Teller', userEmail, prompt);

    res.json({
      success: true,
      story: result.content,
      sessionId: result.sessionId,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({ 
      error: 'Failed to generate story', 
      details: error.message 
    });
  }
});

module.exports = router;

