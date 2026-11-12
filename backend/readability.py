import re
from typing import Dict, Any, List

def count_syllables(word: str) -> int:
    """Estimates syllable count using English phonetic vowel rules."""
    word = word.lower().strip(".,!?;:\"'()[]{}")
    if not word:
        return 1
    if len(word) <= 3:
        return 1
    # Count vowel groups
    vowels = "aeiouy"
    count = len(re.findall(r'[aeiouy]+', word))
    # Adjust for silent e
    if word.endswith("e") and not word.endswith("le") and len(word) > 2 and word[-2] not in vowels:
        count -= 1
    return max(1, count)

def calculate_flesch_kincaid_grade(text: str) -> Dict[str, Any]:
    """
    Computes Flesch-Kincaid Grade Level and Reading Ease score.
    WCAG 3.1.5 (Level AAA) recommends lower secondary education reading level (approx grade <= 8-9).
    """
    if not text or len(text.strip()) < 50:
        return {
            "grade_level": 0.0,
            "reading_ease": 100.0,
            "is_difficult": False,
            "word_count": 0,
            "sentence_count": 0,
            "note": "Text sample too brief to assess reading level"
        }

    sentences = [s.strip() for s in re.split(r'[.!?]+', text) if len(s.strip()) > 3]
    words = [w.strip() for w in re.findall(r'\b[A-Za-z]+\b', text) if len(w.strip()) > 0]

    num_sentences = max(1, len(sentences))
    num_words = max(1, len(words))
    total_syllables = sum(count_syllables(w) for w in words)

    # Standard Flesch-Kincaid Grade Level formula
    # 0.39 * (words / sentences) + 11.8 * (syllables / words) - 15.59
    words_per_sentence = num_words / num_sentences
    syllables_per_word = total_syllables / num_words

    grade_level = round(0.39 * words_per_sentence + 11.8 * syllables_per_word - 15.59, 1)
    reading_ease = round(206.835 - 1.015 * words_per_sentence - 84.6 * syllables_per_word, 1)

    is_difficult = grade_level > 10.0 and num_words >= 25

    return {
        "grade_level": max(0.0, grade_level),
        "reading_ease": max(0.0, min(100.0, reading_ease)),
        "is_difficult": is_difficult,
        "word_count": num_words,
        "sentence_count": num_sentences,
        "note": "Higher than grade 10; consider simplifying vocabulary and shortening sentences." if is_difficult else "Readable text"
    }
