"""Cut item icons and outfit photos out of Libra RP screenshots for the shop."""
import json
from pathlib import Path
from PIL import Image

SRC = Path("C:/Users/muham/Videos/NVIDIA/Desktop")
INV = SRC / "Desktop Screenshot 2026.12.02 - 16.27.59.73.png"
TRUNK = SRC / "Desktop Screenshot 2026.12.02 - 16.29.17.95.png"
OUT = Path(__file__).parent / "img"
OUT.mkdir(exist_ok=True)

BP_X = [393, 484, 576, 667, 759, 850]
BP_Y = [368, 459, 551, 642, 734, 825, 917]
LO_X = [1265, 1356, 1448]
LO_Y = [240, 350, 460, 569, 679]
QA_X = [990, 1082, 1173, 1265, 1356, 1448]
TR_X = [990, 1081, 1173, 1265, 1356, 1447]
TR_Y = [368, 459, 551]

TIERS = {"grey": "Common", "blue": "Rare", "purple": "Epic", "gold": "Legendary"}

# (id, name, category, source, x, y, qty)
ITEMS = [
    # pockets
    ("pistol-ammo", "Pistol ammo", "Weapons", INV, 393, 240, 50),
    ("rifle-ammo", "Rifle ammo", "Weapons", INV, 484, 240, 240),
    ("shotgun-shells", "Shotgun shells", "Weapons", INV, 576, 240, 77),
    ("toxic-balaclava", "Toxic drip balaclava", "Masks", INV, 759, 240, 1),
    ("logo-tee", "Black logo tee", "Clothing", INV, 850, 240, 1),
    # backpack row 1
    ("tie-dye-balaclava", "Tie-dye balaclava", "Masks", INV, BP_X[0], BP_Y[0], 1),
    ("purple-leggings", "Purple print pants", "Clothing", INV, BP_X[1], BP_Y[0], 1),
    ("red-harness", "Red chain harness", "Accessories", INV, BP_X[2], BP_Y[0], 1),
    ("black-ski-mask", "Black ski mask", "Masks", INV, BP_X[3], BP_Y[0], 1),
    ("black-hoodie", "Black hoodie", "Clothing", INV, BP_X[4], BP_Y[0], 1),
    ("red-sleeve-jacket", "Red sleeve cartoon jacket", "Clothing", INV, BP_X[5], BP_Y[0], 1),
    # row 2
    ("thorn-crown", "Gold thorn crown", "Hats", INV, BP_X[0], BP_Y[1], 1),
    ("skull-bandana", "White skull bandana", "Masks", INV, BP_X[1], BP_Y[1], 1),
    ("jean-pants-5", "Jean Pants 5", "Clothing", INV, BP_X[2], BP_Y[1], 1),
    ("bunny-mask", "Bunny mask", "Masks", INV, BP_X[3], BP_Y[1], 1),
    ("blue-glove", "Blue and pink glove", "Accessories", INV, BP_X[5], BP_Y[1], 1),
    # row 3
    ("bucket-hat", "Bucket hat with bandana", "Hats", INV, BP_X[0], BP_Y[2], 1),
    ("hamster-pet", "Hamster pet", "Pets", INV, BP_X[1], BP_Y[2], 1),
    ("white-fur-mask", "White fur mask", "Masks", INV, BP_X[2], BP_Y[2], 1),
    ("graphic-longsleeve", "Black graphic long sleeve", "Clothing", INV, BP_X[3], BP_Y[2], 1),
    ("no-love", "NO LOVE piece", "Accessories", INV, BP_X[4], BP_Y[2], 1),
    ("owl-wings", "Owl wings", "Pets", INV, BP_X[5], BP_Y[2], 1),
    # row 4
    ("neon-knuckles", "Neon knuckles", "Weapons", INV, BP_X[0], BP_Y[3], 1),
    ("sword", "Sword", "Weapons", INV, BP_X[1], BP_Y[3], 1),
    ("purple-track-jacket", "Purple monogram track jacket", "Clothing", INV, BP_X[2], BP_Y[3], 1),
    ("low-sneakers", "Black and white sneakers", "Shoes", INV, BP_X[3], BP_Y[3], 1),
    ("cyan-belt", "Cyan holster belt", "Accessories", INV, BP_X[4], BP_Y[3], 1),
    ("puffer-vest", "Blue puffer vest jacket", "Clothing", INV, BP_X[5], BP_Y[3], 1),
    # row 5
    ("skull-mask", "Skull mask", "Masks", INV, BP_X[0], BP_Y[4], 1),
    ("cream-longsleeve", "Cream long sleeve", "Clothing", INV, BP_X[1], BP_Y[4], 1),
    ("green-rifle", "Green camo rifle", "Weapons", INV, BP_X[2], BP_Y[4], 1),
    ("cyan-harness", "Black and cyan harness", "Accessories", INV, BP_X[3], BP_Y[4], 1),
    ("clown-mask", "Clown mask", "Masks", INV, BP_X[4], BP_Y[4], 1),
    ("chest-rig", "Tactical chest rig", "Accessories", INV, BP_X[5], BP_Y[4], 1),
    # row 6
    ("cash-tee", "World Full of Cash tee", "Clothing", INV, BP_X[1], BP_Y[5], 1),
    ("glow-strip", "Glow strip", "Accessories", INV, BP_X[2], BP_Y[5], 1),
    ("white-balaclava", "White pattern balaclava", "Masks", INV, BP_X[3], BP_Y[5], 1),
    ("cat-mask", "Black cat mask", "Masks", INV, BP_X[4], BP_Y[5], 1),
    # row 7
    ("lv-pants", "Blue monogram pants", "Clothing", INV, BP_X[1], BP_Y[6], 1),
    ("jerry-can", "Jerry can", "Gear", INV, BP_X[2], BP_Y[6], 2),
    ("boombox", "Boombox", "Gear", INV, BP_X[3], BP_Y[6], 1),
    ("hoverboard", "Red hoverboard", "Gear", INV, BP_X[4], BP_Y[6], 1),
    # loadout (worn right now)
    ("panda-hat", "Panda hat", "Hats", INV, LO_X[0], LO_Y[0], 1),
    ("pink-grill", "Pink fang grill", "Accessories", INV, LO_X[1], LO_Y[0], 1),
    ("white-sneakers", "White sneakers", "Shoes", INV, LO_X[2], LO_Y[0], 1),
    ("purple-glow-mask", "Purple glow mask", "Masks", INV, LO_X[0], LO_Y[1], 1),
    ("white-gloves", "White gloves", "Accessories", INV, LO_X[2], LO_Y[1], 1),
    ("strap-tee", "Black tee with orange strap", "Clothing", INV, LO_X[0], LO_Y[2], 1),
    ("dragon-pet", "Black dragon pet", "Pets", INV, LO_X[1], LO_Y[2], 1),
    ("iced-belt", "Iced chain belt", "Accessories", INV, LO_X[1], LO_Y[3], 1),
    ("pink-purse", "Pink chain purse", "Accessories", INV, LO_X[2], LO_Y[3], 1),
    ("black-pants", "Black pants", "Clothing", INV, LO_X[0], LO_Y[4], 1),
    ("holo-bag", "Holo bag", "Accessories", INV, LO_X[1], LO_Y[4], 1),
    ("green-vine", "Green vine", "Accessories", INV, LO_X[2], LO_Y[4], 1),
    # quick access
    ("medkit", "Medkit", "Medical", INV, QA_X[0], 917, 25),
    ("bandage", "Bandage", "Medical", INV, QA_X[1], 917, 27),
    ("pills", "Painkillers", "Medical", INV, QA_X[2], 917, 23),
    ("shotgun", "Pump shotgun", "Weapons", INV, QA_X[3], 917, 1),
    ("revolver", "Revolver", "Weapons", INV, QA_X[4], 917, 1),
    ("carbine", "Carbine rifle", "Weapons", INV, QA_X[5], 917, 1),
    # trunk
    ("skeleton-glove", "Skeleton glove", "Accessories", TRUNK, TR_X[0], TR_Y[0], 1),
    ("cream-longsleeve-2", "Cream long sleeve (2nd)", "Clothing", TRUNK, TR_X[1], TR_Y[0], 1),
    ("blue-tee", "Light blue tee", "Clothing", TRUNK, TR_X[2], TR_Y[0], 1),
    ("skateboard", "Pink skateboard", "Gear", TRUNK, TR_X[3], TR_Y[0], 1),
    ("ripped-jeans", "Ripped black jeans", "Clothing", TRUNK, TR_X[0], TR_Y[1], 1),
    ("lightning-glasses", "Pink lightning glasses", "Accessories", TRUNK, TR_X[1], TR_Y[1], 1),
    ("cream-longsleeve-3", "Cream long sleeve (3rd)", "Clothing", TRUNK, TR_X[2], TR_Y[1], 1),
    ("bandana-hood", "Black bandana hood", "Hats", TRUNK, TR_X[3], TR_Y[1], 1),
    ("green-horns", "Neon green horns", "Hats", TRUNK, TR_X[4], TR_Y[1], 1),
    ("purple-horns", "Purple horns", "Hats", TRUNK, TR_X[0], TR_Y[2], 1),
    ("goggles", "Goggles", "Accessories", TRUNK, TR_X[1], TR_Y[2], 1),
    ("headphones", "Headphones", "Accessories", TRUNK, TR_X[2], TR_Y[2], 2),
    ("purple-bandana", "Purple bandana", "Masks", TRUNK, TR_X[3], TR_Y[2], 1),
    ("blue-horns", "Blue horns", "Hats", TRUNK, TR_X[4], TR_Y[2], 1),
    ("dotted-shirt", "White dotted shirt", "Clothing", TRUNK, TR_X[5], TR_Y[2], 1),
]

# outfit photos: (file, screenshot time, box)
LOOKS = [
    ("look-owl", "15.59.01.76", (560, 330, 560, 700)),
    ("look-panda", "16.22.58.24", (530, 360, 560, 700)),
    ("look-bunny", "16.00.27.31", (540, 340, 560, 700)),
    ("look-tiedye", "15.52.30.73", (500, 380, 560, 700)),
]


def tier_of(rgb):
    r, g, b = rgb[:3]
    if r > 150 and g > 120 and b < 110:
        return "gold"
    if b > 150 and r < 110:
        return "blue"
    if b > 150 and r > 110:
        return "purple"
    return "grey"


def main():
    imgs = {p: Image.open(p).convert("RGB") for p in (INV, TRUNK)}
    data = []
    for iid, name, cat, src, x, y, qty in ITEMS:
        im = imgs[src]
        left = x + 16 if y >= 900 else x + 6
        icon = im.crop((left, y + 4, left + 66, y + 58)).resize((264, 216), Image.LANCZOS)
        icon.save(OUT / f"{iid}.webp", quality=88)
        data.append({"id": iid, "name": name, "cat": cat, "qty": qty,
                     "worn": src == INV and x >= 1265 and y < 900,
                     "trunk": src == TRUNK})
    for name, stamp, (x, y, w, h) in LOOKS:
        im = Image.open(SRC / f"Desktop Screenshot 2026.12.02 - {stamp}.png").convert("RGB")
        im.crop((x, y, x + w, y + h)).save(OUT / f"{name}.webp", quality=84)
    (Path(__file__).parent / "items.json").write_text(json.dumps(data, indent=1))
    print(len(data), "items")


if __name__ == "__main__":
    main()
