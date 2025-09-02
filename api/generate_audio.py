import sys
from gtts import gTTS
import os

if __name__ == "__main__":
    if len(sys.argv) != 4:
        print("Usage: python generate_audio.py <text> <language_code> <output_path>")
        print(f"Received arguments: {sys.argv}")
        sys.exit(1)

    text = sys.argv[1]
    language_code = sys.argv[2]
    output_path = sys.argv[3]

    try:
        tts = gTTS(text=text, lang=language_code, slow=False)
        tts.save(output_path)
        print(f"Audio generated at {output_path}")
    except Exception as e:
        print(f"Error generating audio: {e}")
        sys.exit(1)
