#!/usr/bin/env python3
"""Build data/keywords.json — the demand-driven backlog the content pipeline works through.

Keywords are commercial or near-commercial long-tail queries about topical pain relief,
with a Canadian tilt where that changes the answer. Each entry carries the content type the
pipeline should produce, the domain writer to use, and the products to feature.

Edit the lists below (or the JSON directly) to steer the pipeline. Re-run to regenerate:
    python scripts/build_keywords.py
"""

import json
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "data" / "keywords.json"

# Brand → (domain, default products to mention)
BRANDS = {
    "Biofreeze": "muscle_pain",
    "Voltaren": "joint_pain",
    "Rub A535": "muscle_pain",
    "Antiphlogistine": "muscle_pain",
    "Tiger Balm": "muscle_pain",
    "Lakota": "joint_pain",
    "Myoflex": "joint_pain",
    "Aspercreme": "joint_pain",
    "Icy Hot": "muscle_pain",
    "Bengay": "muscle_pain",
    "Salonpas": "muscle_pain",
    "Penetrex": "joint_pain",
    "Cryoderm": "muscle_pain",
    "Medistik": "muscle_pain",
    "Motion Medicine": "joint_pain",
    "Arnicare": "muscle_pain",
    "Zostrix": "joint_pain",
    "Deep Relief": "muscle_pain",
    "Blue Emu": "joint_pain",
}

# Hand-picked high-intent queries. (keyword, content_type, domain, products, priority 1-3)
SEED = [
    # ── Head-to-head (comparison) ─────────────────────────────────────
    ("voltaren vs biofreeze", "comparison", "product_review", ["Voltaren", "Biofreeze"], 1),
    ("biofreeze vs icy hot", "comparison", "product_review", ["Biofreeze", "Icy Hot"], 1),
    ("biofreeze vs tiger balm", "comparison", "product_review", ["Biofreeze", "Tiger Balm"], 1),
    ("voltaren vs rub a535", "comparison", "product_review", ["Voltaren", "Rub A535"], 1),
    ("rub a535 vs antiphlogistine", "comparison", "product_review", ["Rub A535", "Antiphlogistine"], 2),
    ("voltaren vs aspercreme arthritis", "comparison", "product_review", ["Voltaren", "Aspercreme"], 2),
    ("lakota vs voltaren", "comparison", "product_review", ["Lakota", "Voltaren"], 2),
    ("myoflex vs voltaren", "comparison", "product_review", ["Myoflex", "Voltaren"], 2),
    ("biofreeze professional vs regular biofreeze", "comparison", "product_review", ["Biofreeze"], 1),
    ("cryoderm vs biofreeze", "comparison", "product_review", ["Cryoderm", "Biofreeze"], 1),
    ("medistik vs biofreeze", "comparison", "product_review", ["Medistik", "Biofreeze"], 2),
    ("motion medicine vs voltaren", "comparison", "product_review", ["Motion Medicine", "Voltaren"], 2),
    ("salonpas vs voltaren", "comparison", "product_review", ["Salonpas", "Voltaren"], 2),
    ("bengay vs icy hot", "comparison", "product_review", ["Bengay", "Icy Hot"], 2),
    ("penetrex vs voltaren", "comparison", "product_review", ["Penetrex", "Voltaren"], 2),
    ("arnica gel vs voltaren", "comparison", "joint_pain", ["Arnicare", "Voltaren"], 2),
    ("lidocaine patch vs voltaren gel", "comparison", "joint_pain", ["Salonpas", "Voltaren"], 2),
    ("diclofenac gel vs ibuprofen gel", "comparison", "joint_pain", ["Voltaren"], 1),
    ("voltaren gel vs oral ibuprofen for knee pain", "comparison", "joint_pain", ["Voltaren"], 1),
    ("menthol vs capsaicin cream", "comparison", "muscle_pain", ["Biofreeze", "Zostrix"], 2),
    # ── Best for (roundups) ───────────────────────────────────────────
    ("best cream for knee arthritis canada", "best-for", "joint_pain", ["Voltaren", "Lakota", "Myoflex", "Motion Medicine"], 1),
    ("best pain relief cream for arthritis in hands", "best-for", "joint_pain", ["Voltaren", "Aspercreme", "Zostrix"], 1),
    ("best muscle rub for back pain", "best-for", "muscle_pain", ["Biofreeze", "Rub A535", "Tiger Balm", "Icy Hot"], 1),
    ("best cooling gel for sore muscles after workout", "best-for", "muscle_pain", ["Biofreeze", "Cryoderm", "Medistik"], 1),
    ("best topical for sciatica pain", "best-for", "joint_pain", ["Biofreeze", "Voltaren", "Salonpas"], 1),
    ("best cream for plantar fasciitis", "best-for", "muscle_pain", ["Voltaren", "Biofreeze", "Penetrex"], 1),
    ("best cream for tennis elbow", "best-for", "muscle_pain", ["Voltaren", "Penetrex", "Biofreeze"], 2),
    ("best topical pain relief for neck and shoulder pain", "best-for", "muscle_pain", ["Biofreeze", "Tiger Balm", "Salonpas"], 1),
    ("best pain cream for neuropathy in feet", "best-for", "joint_pain", ["Zostrix", "Salonpas", "Biofreeze"], 1),
    ("best natural pain relief cream", "best-for", "muscle_pain", ["Arnicare", "Lakota", "Tiger Balm", "Motion Medicine"], 2),
    ("best pain relief roll on", "best-for", "muscle_pain", ["Biofreeze", "Cryoderm", "Medistik"], 2),
    ("best pain relief patch canada", "best-for", "muscle_pain", ["Salonpas", "Icy Hot", "Voltaren"], 2),
    ("best anti inflammatory cream over the counter canada", "best-for", "joint_pain", ["Voltaren", "Myoflex", "Aspercreme"], 1),
    ("best pain cream for seniors with arthritis", "best-for", "joint_pain", ["Voltaren", "Lakota", "Aspercreme"], 2),
    ("best cream for runners knee", "best-for", "muscle_pain", ["Biofreeze", "Voltaren"], 2),
    ("best cream for golfers elbow", "best-for", "muscle_pain", ["Voltaren", "Penetrex"], 3),
    ("best cream for shin splints", "best-for", "muscle_pain", ["Biofreeze", "Rub A535"], 3),
    ("best cream for frozen shoulder pain", "best-for", "joint_pain", ["Voltaren", "Biofreeze"], 3),
    ("best cream for hip bursitis", "best-for", "joint_pain", ["Voltaren", "Biofreeze"], 3),
    ("best cream for carpal tunnel pain", "best-for", "joint_pain", ["Voltaren", "Biofreeze", "Penetrex"], 3),
    ("best pain cream for massage therapists to use on clients", "best-for", "muscle_pain", ["Biofreeze", "Cryoderm", "Medistik", "Motion Medicine"], 2),
    ("best pain cream to buy in bulk for a clinic", "best-for", "muscle_pain", ["Biofreeze", "Cryoderm", "Medistik"], 2),
    # ── Reviews (single product) ──────────────────────────────────────
    ("biofreeze professional gel review", "review", "product_review", ["Biofreeze"], 1),
    ("biofreeze roll on review", "review", "product_review", ["Biofreeze"], 1),
    ("voltaren emulgel extra strength review", "review", "product_review", ["Voltaren"], 1),
    ("cryoderm cold therapy review", "review", "product_review", ["Cryoderm"], 1),
    ("cryoderm heat review", "review", "product_review", ["Cryoderm"], 2),
    ("medistik dual action review", "review", "product_review", ["Medistik"], 2),
    ("medistik ice review", "review", "product_review", ["Medistik"], 2),
    ("motion medicine cream review", "review", "product_review", ["Motion Medicine"], 1),
    ("lakota arthritis roll on review", "review", "product_review", ["Lakota"], 2),
    ("rub a535 extra strength review", "review", "product_review", ["Rub A535"], 2),
    ("myoflex extra strength review", "review", "product_review", ["Myoflex"], 2),
    ("antiphlogistine rub a535 ice review", "review", "product_review", ["Antiphlogistine"], 3),
    ("tiger balm red vs white review", "review", "product_review", ["Tiger Balm"], 2),
    ("arnicare gel review", "review", "product_review", ["Arnicare"], 2),
    ("zostrix capsaicin cream review", "review", "product_review", ["Zostrix"], 3),
    ("salonpas lidocaine patch review", "review", "product_review", ["Salonpas"], 2),
    ("penetrex review does it work", "review", "product_review", ["Penetrex"], 2),
    ("blue emu cream review", "review", "product_review", ["Blue Emu"], 3),
    # ── Questions (faq) ───────────────────────────────────────────────
    ("can you use biofreeze and voltaren together", "faq", "joint_pain", ["Biofreeze", "Voltaren"], 1),
    ("can you use a heating pad with biofreeze", "faq", "muscle_pain", ["Biofreeze"], 1),
    ("can you use a heating pad with voltaren gel", "faq", "joint_pain", ["Voltaren"], 1),
    ("how often can you apply voltaren gel", "faq", "joint_pain", ["Voltaren"], 1),
    ("how long does biofreeze last", "faq", "muscle_pain", ["Biofreeze"], 1),
    ("how long does voltaren take to work", "faq", "joint_pain", ["Voltaren"], 1),
    ("can you take ibuprofen with voltaren gel", "faq", "joint_pain", ["Voltaren"], 1),
    ("is voltaren gel safe for seniors", "faq", "joint_pain", ["Voltaren"], 2),
    ("can you use voltaren gel while pregnant", "faq", "joint_pain", ["Voltaren"], 2),
    ("can you use biofreeze while pregnant", "faq", "muscle_pain", ["Biofreeze"], 2),
    ("can you use biofreeze on your face or neck", "faq", "muscle_pain", ["Biofreeze"], 2),
    ("can you use voltaren on your back", "faq", "joint_pain", ["Voltaren"], 2),
    ("can you use voltaren gel on your neck", "faq", "joint_pain", ["Voltaren"], 2),
    ("does voltaren gel thin your blood", "faq", "joint_pain", ["Voltaren"], 2),
    ("can you use voltaren gel with blood thinners", "faq", "joint_pain", ["Voltaren"], 1),
    ("does biofreeze work for arthritis", "faq", "joint_pain", ["Biofreeze"], 1),
    ("does biofreeze work for sciatica", "faq", "joint_pain", ["Biofreeze"], 2),
    ("does biofreeze help plantar fasciitis", "faq", "muscle_pain", ["Biofreeze"], 2),
    ("does voltaren work for sciatica", "faq", "joint_pain", ["Voltaren"], 2),
    ("does voltaren work for muscle pain", "faq", "joint_pain", ["Voltaren"], 2),
    ("is diclofenac gel better than pills", "faq", "joint_pain", ["Voltaren"], 1),
    ("how much voltaren gel is too much", "faq", "joint_pain", ["Voltaren"], 2),
    ("can you put voltaren gel on your knee and take advil", "faq", "joint_pain", ["Voltaren"], 2),
    ("what is the difference between voltaren and voltaren extra strength", "faq", "product_review", ["Voltaren"], 1),
    ("what is the difference between biofreeze professional and biofreeze", "faq", "product_review", ["Biofreeze"], 1),
    ("where to buy biofreeze professional in canada", "faq", "product_review", ["Biofreeze"], 1),
    ("where to buy cryoderm in canada", "faq", "product_review", ["Cryoderm"], 2),
    ("where to buy medistik in canada", "faq", "product_review", ["Medistik"], 2),
    ("where to buy motion medicine", "faq", "product_review", ["Motion Medicine"], 2),
    ("is biofreeze safe for dogs", "faq", "muscle_pain", ["Biofreeze"], 3),
    ("can you use biofreeze on children", "faq", "muscle_pain", ["Biofreeze"], 2),
    ("can kids use voltaren gel", "faq", "joint_pain", ["Voltaren"], 2),
    ("why does biofreeze burn", "faq", "muscle_pain", ["Biofreeze"], 2),
    ("does icy hot or biofreeze work better", "faq", "muscle_pain", ["Icy Hot", "Biofreeze"], 2),
    ("does rub a535 work for arthritis", "faq", "joint_pain", ["Rub A535"], 2),
    ("is rub a535 anti inflammatory", "faq", "joint_pain", ["Rub A535"], 2),
    ("tiger balm for arthritis does it work", "faq", "joint_pain", ["Tiger Balm"], 2),
    ("what does menthol do for pain", "faq", "muscle_pain", ["Biofreeze", "Icy Hot"], 2),
    ("how does capsaicin cream work and how long until it helps", "faq", "joint_pain", ["Zostrix"], 2),
    ("lidocaine patch vs lidocaine cream which is better", "faq", "joint_pain", ["Salonpas"], 2),
    ("can you use arnica gel every day", "faq", "muscle_pain", ["Arnicare"], 3),
    ("is voltaren covered by insurance in canada", "faq", "joint_pain", ["Voltaren"], 2),
    ("do you need a prescription for diclofenac gel in canada", "faq", "joint_pain", ["Voltaren"], 1),
    ("what percentage diclofenac is voltaren extra strength", "faq", "joint_pain", ["Voltaren"], 2),
    ("how many grams of voltaren per application", "faq", "joint_pain", ["Voltaren"], 2),
    ("can you use pain relief cream before a massage", "faq", "muscle_pain", ["Biofreeze", "Cryoderm"], 3),
    ("can you use biofreeze after a massage", "faq", "muscle_pain", ["Biofreeze"], 3),
    ("can you use voltaren gel on a sprained ankle", "faq", "muscle_pain", ["Voltaren"], 2),
    ("best way to apply biofreeze roll on vs gel", "faq", "muscle_pain", ["Biofreeze"], 3),
    ("does biofreeze expire", "faq", "muscle_pain", ["Biofreeze"], 3),
    ("can you use voltaren gel and biofreeze on the same day", "faq", "joint_pain", ["Voltaren", "Biofreeze"], 2),
    ("topical pain relief that does not smell", "faq", "muscle_pain", ["Voltaren", "Penetrex", "Aspercreme"], 2),
    ("pain relief cream safe with high blood pressure", "faq", "joint_pain", ["Biofreeze", "Voltaren"], 2),
    ("pain relief cream safe with kidney disease", "faq", "joint_pain", ["Biofreeze", "Voltaren"], 2),
    ("can diabetics use voltaren gel", "faq", "joint_pain", ["Voltaren"], 2),
    ("can diabetics use biofreeze on feet", "faq", "muscle_pain", ["Biofreeze"], 2),
]

# ── Beyond physio: OTC skin & ointment topicals (priority 3 until we stock them) ──
SEED += [
    ("polysporin vs neosporin canada", "comparison", "product_review", [], 3),
    ("hydrocortisone cream vs calamine for itch", "comparison", "product_review", [], 3),
    ("best over the counter eczema cream canada", "best-for", "product_review", [], 3),
    ("best antifungal cream for athletes foot canada", "best-for", "product_review", [], 3),
    ("best ointment for minor burns", "best-for", "product_review", [], 3),
    ("best cream for dry cracked heels", "best-for", "product_review", [], 3),
    ("best cold sore cream over the counter canada", "best-for", "product_review", [], 3),
    ("best hemorrhoid cream canada", "best-for", "product_review", [], 3),
    ("best diaper rash cream for sensitive skin", "best-for", "product_review", [], 3),
    ("can you use polysporin on a burn", "faq", "product_review", [], 3),
    ("how long can you use hydrocortisone cream", "faq", "product_review", [], 3),
    ("can you use voltaren and hydrocortisone together", "faq", "joint_pain", ["Voltaren"], 3),
    ("zinc oxide vs petroleum jelly for skin protection", "comparison", "product_review", [], 3),
    ("clotrimazole vs terbinafine cream which works faster", "comparison", "product_review", [], 3),
    ("what is the difference between a cream, an ointment and a gel", "faq", "product_review", [], 2),
    ("is it safe to use two topical creams at the same time", "faq", "product_review", [], 2),
]

# Templated expansion: common questions × key brands
TEMPLATES = [
    ("how to use {b}", "faq", 2),
    ("{b} side effects", "faq", 2),
    ("{b} ingredients explained", "faq", 3),
    ("is {b} good for back pain", "faq", 2),
    ("is {b} good for knee pain", "faq", 2),
    ("{b} price in canada and where to buy", "faq", 2),
]
TEMPLATE_BRANDS = ["Biofreeze", "Voltaren", "Rub A535", "Cryoderm", "Medistik", "Motion Medicine", "Lakota", "Myoflex", "Tiger Balm", "Fisiocrem", "Zax's"]
BRANDS.update({"Fisiocrem": "muscle_pain", "Zax's": "muscle_pain", "Epsomgel": "muscle_pain", "MuscleCare": "muscle_pain"})


def main() -> None:
    seen = set()
    entries = []

    def add(kw, ctype, domain, products, priority):
        key = kw.lower().strip()
        if key in seen:
            return
        seen.add(key)
        entries.append(
            {
                "keyword": key,
                "content_type": ctype,
                "domain": domain,
                "products": products,
                "priority": priority,
                "region": "CA",
            }
        )

    for kw, ctype, domain, products, pr in SEED:
        add(kw, ctype, domain, products, pr)
    for b in TEMPLATE_BRANDS:
        for tpl, ctype, pr in TEMPLATES:
            add(tpl.format(b=b.lower()), ctype, BRANDS.get(b, "muscle_pain"), [b], pr)

    entries.sort(key=lambda e: (e["priority"], e["content_type"], e["keyword"]))
    OUT.write_text(
        json.dumps(
            {
                "_comment": "Demand backlog for the content pipeline. The research agent takes the highest-priority keywords not yet covered (tracked via targetKeyword on Sanity documents). Regenerate with scripts/build_keywords.py or edit by hand.",
                "count": len(entries),
                "keywords": entries,
            },
            indent=2,
            ensure_ascii=False,
        )
        + "\n"
    )
    print(f"wrote {len(entries)} keywords to {OUT}")


if __name__ == "__main__":
    main()
