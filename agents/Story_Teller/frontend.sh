#!/bin/bash

# Configuration
BASE_URL="http://localhost:8001"
APP_NAME="Story_Teller"
USER_ID="user_$(date +%s)"
SESSION_ID="session_$(date +%s)"

echo "Creating session..."
curl -X POST "$BASE_URL/apps/$APP_NAME/users/$USER_ID/sessions/$SESSION_ID" \
  -H "Content-Type: application/json" \
  -d '{}'

echo -e "\n\nSending story request..."
curl -X POST "$BASE_URL/run" \
  -H "Content-Type: application/json" \
  -d "{
    \"app_name\": \"$APP_NAME\",
    \"user_id\": \"$USER_ID\",
    \"session_id\": \"$SESSION_ID\",
    \"new_message\": {
      \"role\": \"user\",
      \"parts\": [{
        \"text\": \"Read the story from the saved state\"
      }]
    }
  }"