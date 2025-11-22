# ADK API Server Guide

## Architecture

```
Frontend <-> Backend <-> ADK API Server
```

---

## How to Use ADK API Server

### 1. Start the API Server

Run the `adk api_server` command inside the root folder where all root agents reside. ADK automatically recognizes all different root agents by scanning for `agent.py` files in subdirectories.

**Example:**
```bash
cd /path/to/agents
adk api_server . --port 8000
```

### 2. Create a Session for the User

Sessions differ for different agents. Each user needs a separate session for each agent they interact with.

**Session Creation Endpoint:**
```
POST /apps/{app_name}/users/{user_id}/sessions/{session_id}
```

### 3. Make POST Requests to `/run` Endpoint

After creating a session, use POST requests to the `/run` endpoint with your query text.

**Run Endpoint:**
```
POST /run
```

---

## Common Doubts / Points to Note / Workflow

### 1. Where to Run API Server Command

**Answer:** Run it in the root directory containing all the root agents.

**Example:** In our case, we run it from the `agents` directory. Only then will all root agents be identified as apps (the `agent_name` will be determined from `root_agent.name`).

#### Procedure: How ADK API Server Identifies Agents

When you run `adk api_server .`, ADK scans the directory (and subdirectories) for folders containing:

- **`__init__.py`** - Marks it as a Python package
- **`agent.py`** - Contains `root_agent`

ADK reads `root_agent.name` from each `agent.py` and uses that as the app name.

**In your case:**
- `agents/Story_Teller/agent.py` → `root_agent.name = "Story_Teller"`
- `agents/News_Teller/agent.py` → `root_agent.name = "News_Teller"`

#### List-Apps Endpoint

There is a GET endpoint that returns all discovered root agents:

```bash
curl http://localhost:8000/list-apps
```

**Response:**
```json
["Story_Teller", "News_Teller"]
```

---

### 2. Session and User Association

#### Do Sessions Differ for Different Agents?

**Yes!** For each agent, a separate session must be made. For each user, sessions are created per agent.

**Example:**
- For **Story_Teller** agent and User **'Ayush'** → session: `"Ayush_Story_Teller"`
- For **News_Teller** agent and User **'Ayush'** → session: `"Ayush_News_Teller"`

#### API Endpoint to Create a Session

A session creation requires:
- **`user_id`** (unique identifier - typically user email)
- **`session_id`** (unique session identifier)
- **`app_name`** (agent name)

**Endpoint:**
```
POST /apps/{app_name}/users/{user_id}/sessions/{session_id}
```

**Example Request:**
```bash
curl -X POST "http://localhost:8000/apps/Story_Teller/users/ayush@example.com/sessions/session_1234567890" \
  -H "Content-Type: application/json" \
  -d '{}'
```

**Response:**
```json
{
  "id": "session_1234567890",
  "appName": "Story_Teller",
  "userId": "ayush@example.com",
  "state": {},
  "events": [],
  "lastUpdateTime": 1234567890.123
}
```

---

### 3. How Backend Handles Session Creation and Requests (The `/run` Endpoint)

#### Complete Flow:

**Step 1: User Makes Request**
- User clicks on Frontend (in our case, topic is selected as query)
- Frontend sends: `POST /story/generate` or `POST /news/generate`
- Body: `{ "topic": "AI" }`
- Headers: `{ Authorization: "Bearer <JWT_TOKEN>" }`

**Step 2: Backend Extracts User Information**
- Backend extracts user email from JWT token
- Gets topic from request body
- Creates prompt: `"Generate a short story about AI"` or `"Tell latest news related to AI"`
- Calls: `adkService.runAgent(agentName, userEmail, prompt)`

**Step 3: Session Management (Get or Create)**
- Backend checks if session exists for this user-agent combination
- Session key format: `${userEmail}_${agentName}`
  - Example: `"ayush@example.com_Story_Teller"`
- If session exists in memory → reuse it
- If not → create new session:
  ```javascript
  const sessionId = `session_${Date.now()}`;
  const sessionUrl = `${ADK_API_URL}/apps/${agentName}/users/${encodedUserEmail}/sessions/${sessionId}`;
  await axios.post(sessionUrl, {});
  ```

**Step 4: Run Agent**
- Backend calls the `/run` endpoint with session information

**API Endpoint (`/run`):**
```javascript
const runUrl = `${ADK_API_URL}/run`;

await axios.post(runUrl, {
  app_name: agentName,        // "Story_Teller" or "News_Teller"
  user_id: userEmail,         // "ayush@example.com"
  session_id: sessionId,      // "session_1234567890"
  new_message: {
    role: 'user',
    parts: [{ text: prompt }]  // "Generate a short story about AI"
  },
  streaming: false
});
```

**Step 5: ADK Server Processes**
- ADK receives request at `/run`
- Looks up session: `apps/{app_name}/users/{user_id}/sessions/{session_id}`
- Loads the appropriate agent (Story_Teller or News_Teller)
- Runs agent with the message
- Returns events array with generated content

**Step 6: Backend Extracts and Parses Response**
- Response is an array of events:
  ```json
  [
    {
      "content": {
        "parts": [
          {
            "text": "Generated story or news content here..."
          }
        ],
        "role": "model"
      },
      "author": "Story_Teller",
      "id": "...",
      "timestamp": 1234567890.123
    }
  ]
  ```
- Backend extracts: `events[0].content.parts[0].text`
- Returns to frontend: `{ success: true, story/news: content, sessionId, timestamp }`

---

## Key Points to Remember

### Session Lifecycle

1. **First Request:**
   - Create session → Store in backend memory (Map) → Use session

2. **Subsequent Requests:**
   - Lookup in Map → Reuse existing session

3. **Server Restart:**
   - Map is cleared → New sessions created on next request

### Session Storage

- **Backend:** In-memory `Map` storing `userEmail_agentName` → `sessionId`
- **ADK Server:** Maintains actual session state (conversation history, context)

### Benefits of This Design

- ✅ Each user maintains separate conversation context per agent
- ✅ Sessions are reused efficiently (same user + same agent = same session)
- ✅ Clean separation: Frontend → Backend → ADK API Server
- ✅ Each agent maintains its own conversation history for each user

---

## Example: Complete Request Flow

```
┌─────────────────────────────────────────────────────────────┐
│ 1. Frontend: User clicks "Generate Story" with topic "AI"   │
└────────────────────┬────────────────────────────────────────┘
                     ↓
┌─────────────────────────────────────────────────────────────┐
│ 2. Backend Route (story.js)                                 │
│    - Auth middleware extracts userEmail from JWT            │
│    - Gets topic from body                                   │
│    - Creates prompt: "Generate a short story about AI"      │
│    - Calls: adkService.runAgent('Story_Teller', userEmail, prompt) │
└────────────────────┬────────────────────────────────────────┘
                     ↓
┌─────────────────────────────────────────────────────────────┐
│ 3. ADK Service: Session Management                          │
│    - Check: userSessions.has('ayush@example.com_Story_Teller') │
│    - If exists → reuse sessionId                           │
│    - If not → create new session via POST /apps/.../sessions/... │
└────────────────────┬────────────────────────────────────────┘
                     ↓
┌─────────────────────────────────────────────────────────────┐
│ 4. ADK Service: Run Agent                                    │
│    - POST /run with app_name, user_id, session_id, new_message │
└────────────────────┬────────────────────────────────────────┘
                     ↓
┌─────────────────────────────────────────────────────────────┐
│ 5. ADK Server: Process Request                              │
│    - Lookup session                                         │
│    - Load Story_Teller agent                                │
│    - Run agent with prompt                                  │
│    - Return events array                                    │
└────────────────────┬────────────────────────────────────────┘
                     ↓
┌─────────────────────────────────────────────────────────────┐
│ 6. Backend: Extract Content                                │
│    - Parse events[0].content.parts[0].text                  │
│    - Return to frontend                                     │
└────────────────────┬────────────────────────────────────────┘
                     ↓
┌─────────────────────────────────────────────────────────────┐
│ 7. Frontend: Display Generated Story                       │
└─────────────────────────────────────────────────────────────┘
```

---

## Quick Reference

### Endpoints

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/apps` or `/list-apps` | GET | List all discovered agents |
| `/apps/{app_name}/users/{user_id}/sessions/{session_id}` | POST | Create a session |
| `/run` | POST | Run an agent with a message |

### Environment Variables

- `GOOGLE_API_KEY` - Required for Gemini models (set before starting server)
- `ADK_API_URL` - Backend environment variable (default: `http://localhost:8000`)

### Session Key Format

```
{userEmail}_{agentName}
```

**Examples:**
- `"ayush@example.com_Story_Teller"`
- `"ayush@example.com_News_Teller"`
- `"john@example.com_Story_Teller"` (different user)

---

## Troubleshooting

### Common Issues

1. **404 Not Found on `/run`**
   - Check if session was created successfully
   - Verify `app_name`, `user_id`, and `session_id` match the created session

2. **500 Internal Server Error**
   - Check if `GOOGLE_API_KEY` is set as environment variable
   - Verify agent code has no syntax errors
   - Check ADK server terminal logs for detailed error messages

3. **Session Not Found**
   - Ensure session was created before calling `/run`
   - Verify session ID matches exactly (case-sensitive)

4. **Agents Not Discovered**
   - Ensure `__init__.py` exists in agent directory
   - Ensure `agent.py` contains `root_agent` with correct `name`
   - Run `adk api_server` from correct directory

---

## Summary

1. **Start ADK server** from root directory containing agents
2. **Create sessions** per user-agent combination
3. **Use `/run` endpoint** to execute agents with messages
4. **Sessions are persistent** per user-agent pair (maintained in backend memory)
5. **Each agent maintains** its own conversation context per user

