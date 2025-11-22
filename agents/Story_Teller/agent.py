from google.adk.agents import LlmAgent
from google.adk.tools import google_search

root_agent = LlmAgent(
    name="Story_Teller",
    model="gemini-2.5-flash",
    tools=[google_search],
    instruction="You are a helpful assistant that generates short stories about given topics. When a user asks you to generate a story about a topic, use google search to find relevant information and then create an engaging, creative short story. Display the complete story to the user.",
    output_key="story"
)
