
import os
import requests
from dotenv import load_dotenv

load_dotenv()

URL = os.getenv(
    "TR_URL",
    "http://localhost:8080/translator-restfull-webservice-1.0-SNAPSHOT/api/translator/translate"
)

USERNAME = "taha"
PASSWORD = "2004"


def translate(text):
    data = {
        "text": text,
        "sourceLanguage": "English",
        "targetLanguage": "Moroccan Darija"
    }

    response = requests.post(
        URL,
        auth=(USERNAME, PASSWORD),
        json=data,
        timeout=60
    )

    response.raise_for_status()
    return response.json()["translatedText"]


text = input("Enter text to translate: ").strip()

if text:
    print("Translation:", translate(text))
else:
    print("No text provided.")
