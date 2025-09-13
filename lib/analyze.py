import nltk
from nltk.sentiment.vader import SentimentIntensityAnalyzer
from nltk.tokenize import word_tokenize
from textstat import flesch_reading_ease, gunning_fog
import re

# Download necessary NLTK data
try:
    nltk.data.find('sentiment/vader_lexicon.zip')
except LookupError:
    nltk.download('vader_lexicon')

try:
    nltk.data.find('tokenizers/punkt')
except LookupError:
    nltk.download('punkt')

def analyze_content(text):
    """
    Analyzes the extracted text for sentiment, readability, and other metrics.
    """
    sid = SentimentIntensityAnalyzer()
    sentiment = sid.polarity_scores(text)

    # Readability scores
    readability = {
        "flesch": flesch_reading_ease(text),
        "grade": gunning_fog(text) # Gunning Fog is a grade-level indicator
    }

    # Length metrics
    words = word_tokenize(text)
    length = {
        "chars": len(text),
        "words": len(words)
    }

    # Basic keyword/hashtag suggestions
    # This is a very simplistic implementation. A real-world scenario would use more advanced techniques.
    keywords = [word for word in words if len(word) > 5 and word.isalpha()]
    hashtags = [f"#{word.capitalize()}" for word in keywords[:5]] # Suggest up to 5 hashtags
    
    # Actionable suggestions (heuristic-based)
    suggestions = []
    if sentiment['compound'] < 0.05:
        suggestions.append("Consider a more positive tone for better engagement.")
    if readability['grade'] > 12:
        suggestions.append("Simplify language for a broader audience (aim for grade 8-10).")
    if "call to action" not in text.lower() and "link in bio" not in text.lower():
        suggestions.append("Add a clear call to action (e.g., 'learn more', 'shop now').")
    if len(hashtags) > 5:
        suggestions.append("Aim for 1-3 relevant hashtags for better focus.")
    elif len(hashtags) == 0:
        suggestions.append("Add relevant hashtags to increase discoverability.")

    return {
        "sentiment": {"compound": sentiment['compound']},
        "readability": readability,
        "length": length,
        "keywords": list(set(keywords[:10])), # Top 10 unique keywords
        "hashtags": list(set(hashtags)),
        "suggestions": suggestions
    }
