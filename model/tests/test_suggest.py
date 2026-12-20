"""Photo-level category rules from AGENTS.md section 8."""

from infer import suggest, to_category


def det(category: str, confidence: float) -> dict:
    return {"category": category, "confidence": confidence}


def test_no_detection_is_unknown():
    assert suggest([]) == ("unknown", 0.0)


def test_one_category_takes_its_highest_confidence():
    assert suggest([det("wood", 0.7), det("wood", 0.9)]) == ("wood", 0.9)


def test_two_categories_are_mixed_at_the_lowest_top_confidence():
    dets = [det("wood", 0.7), det("metal", 0.4), det("metal", 0.6)]
    assert suggest(dets) == ("mixedCd", 0.6)


def test_detector_class_names_map_to_waste_categories():
    names = ["Brick", "Concrete", "PlasticBottle", "Reinforcement", "Timber"]
    assert [to_category(n) for n in names] == [
        "brickCeramic",
        "concreteRubble",
        "plastic",
        "metal",
        "wood",
    ]
