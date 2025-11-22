const axios = require('axios');

const ADK_API_URL = process.env.ADK_API_URL || 'http://localhost:8000';

// Store persistent sessions for users
const userSessions = new Map();

class ADKService {
  // Create or get existing session for user
  async getSession(agentName, userEmail) {
    const sessionKey = `${userEmail}_${agentName}`;
    
    // Check if session already exists
    if (userSessions.has(sessionKey)) {
      console.log(`✅ Reusing existing session for ${sessionKey}`);
      return userSessions.get(sessionKey);
    }

    // Create new session
    const sessionId = `session_${Date.now()}`;
    
    // Clean ADK_API_URL (remove trailing slash if present)
    const baseUrl = ADK_API_URL.replace(/\/$/, '');
    
    // URL encode userEmail to handle special characters
    const encodedUserEmail = encodeURIComponent(userEmail);
    
    const sessionUrl = `${baseUrl}/apps/${agentName}/users/${encodedUserEmail}/sessions/${sessionId}`;
    
    console.log(`🔄 Creating new session: ${sessionUrl}`);
    
    try {
      const response = await axios.post(sessionUrl, {});
      
      console.log(`✅ Session created successfully: ${sessionId}`);
      
      // Store session
      userSessions.set(sessionKey, sessionId);
      return sessionId;
    } catch (error) {
      console.error(`❌ Session creation failed:`);
      console.error(`   URL: ${sessionUrl}`);
      console.error(`   Status: ${error.response?.status || 'N/A'}`);
      console.error(`   Message: ${error.response?.data || error.message}`);
      
      // If 404, provide helpful error message
      if (error.response?.status === 404) {
        throw new Error(`ADK endpoint not found. Check if ADK server is running at ${baseUrl} and agent '${agentName}' exists.`);
      }
      
      throw new Error(`Failed to create session: ${error.response?.data?.detail || error.message}`);
    }
  }

  // Run agent with prompt
  async runAgent(agentName, userEmail, prompt) {
    try {
      // Get or create session
      const sessionId = await this.getSession(agentName, userEmail);

      // Clean ADK_API_URL (remove trailing slash if present)
      const baseUrl = ADK_API_URL.replace(/\/$/, '');
      
      console.log(`🤖 Running agent: ${agentName} for user: ${userEmail}`);
      console.log(`   Session ID: ${sessionId}`);
      console.log(`   Prompt: ${prompt.substring(0, 50)}...`);

      // Call ADK run endpoint (POST /run with app_name, user_id, session_id in body)
      const runUrl = `${baseUrl}/run`;
      
      console.log(`   Run URL: ${runUrl}`);
      
      const response = await axios.post(runUrl, {
        app_name: agentName,
        user_id: userEmail,
        session_id: sessionId,
        new_message: {
          role: 'user',
          parts: [{ text: prompt }]
        },
        streaming: false
      });

      // Extract the generated content
      const events = response.data;
      if (events && events.length > 0) {
        const content = events[0].content.parts[0].text;
        console.log(`✅ Content generated successfully (${content.length} chars)`);
        return {
          success: true,
          content,
          sessionId
        };
      }

      throw new Error('No content generated');
    } catch (error) {
      console.error('❌ ADK Service Error:');
      console.error(`   Agent: ${agentName}`);
      console.error(`   User: ${userEmail}`);
      console.error(`   Status: ${error.response?.status || 'N/A'}`);
      console.error(`   Response Data:`, JSON.stringify(error.response?.data || {}, null, 2));
      console.error(`   Error Message:`, error.message);
      console.error(`   Full Error:`, error);
      
      if (error.response?.status === 404) {
        throw new Error(`ADK endpoint not found. Check if ADK server is running and agent '${agentName}' exists.`);
      }
      
      if (error.response?.status === 500) {
        const errorDetail = error.response?.data?.detail || error.response?.data || error.message;
        throw new Error(`ADK agent error: ${JSON.stringify(errorDetail)}`);
      }
      
      throw new Error(`Failed to generate content: ${error.response?.data?.detail || JSON.stringify(error.response?.data) || error.message}`);
    }
  }
}

module.exports = new ADKService();

