from google.adk.agents import LlmAgent
from google.adk.tools import google_search

root_agent = LlmAgent(
    name="News_Teller",
    model="gemini-2.5-flash",
    tools=[google_search],
    instruction="You are a helpful assistant that generates news articles about given topics. When a user asks you to generate news about a topic, use google search to find the latest information and then create a comprehensive news article. Display the complete news article to the user.",
    output_key="news"
)