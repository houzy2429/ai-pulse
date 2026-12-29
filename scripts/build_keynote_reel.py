import os
import math
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont
import imageio.v2 as imageio

ROOT = Path(__file__).resolve().parent.parent
IMG_DIR = ROOT / "public" / "media" / "images"
OUT_VIDEO = ROOT / "public" / "media" / "videos" / "ai-pulse-keynote-reel.mp4"

WIDTH = 1280
HEIGHT = 720
FPS = 30
CHAPTER_SECONDS = 3.6
TRANSITION_SECONDS = 0.6

CHAPTERS = [
    {
        "image": "spot-google-helium.png",
        "eyebrow": "GOOGLE DEEPMIND · 2026.12",
        "title": "Gemini Helium & Antigravity",
        "subtitle": "同样巅峰推理，减少 40%+ 输出消耗 · 圣诞双波配额重置",
        "zoom": (1.02, 1.11),
        "pan": ((-0.015, 0.0), (0.015, -0.01)),
        "accent": (96, 165, 250),
    },
    {
        "image": "spot-openai-astra.png",
        "eyebrow": "OPENAI · 旗舰与科研双线",
        "title": "GPT-6.3 Astra & Voyager",
        "subtitle": "原生音视频与持久记忆 · Codex 共享池跨年连续刷新",
        "zoom": (1.09, 1.01),
        "pan": ((0.015, 0.008), (-0.01, -0.008)),
        "accent": (52, 211, 153),
    },
    {
        "image": "spot-anthropic-claude.png",
        "eyebrow": "ANTHROPIC · 2026.12.21",
        "title": "Claude Opus 5.6 & 3D Builds",
        "subtitle": "原价升级长程 Agent 与空间视觉 · 2× 用量翻倍至 1 月 3 日",
        "zoom": (1.01, 1.10),
        "pan": ((-0.01, 0.01), (0.012, -0.01)),
        "accent": (231, 134, 102),
    },
    {
        "image": "spot-china-ai.png",
        "eyebrow": "国产大模型 · 年末做减法",
        "title": "DeepSeek · Qwen4 · MiniMax · 混元",
        "subtitle": "稀疏 MoE 与 Flash 降本提速 · 迈入真实工位 Agent 时代",
        "zoom": (1.08, 1.01),
        "pan": ((0.0, -0.012), (0.0, 0.012)),
        "accent": (125, 211, 252),
    },
]


def load_font(size: int, bold: bool = False):
    candidates = [
        r"C:\Windows\Fonts\msyhbd.ttc" if bold else r"C:\Windows\Fonts\msyh.ttc",
        r"C:\Windows\Fonts\Dengb.ttf" if bold else r"C:\Windows\Fonts\Deng.ttf",
        r"C:\Windows\Fonts\simhei.ttf",
        r"C:\Windows\Fonts\arialbd.ttf" if bold else r"C:\Windows\Fonts\arial.ttf",
    ]
    for path in candidates:
        if os.path.exists(path):
            try:
                return ImageFont.truetype(path, size=size)
            except Exception:
                continue
    return ImageFont.load_default()


def cover_crop(img: Image.Image, target_w: int, target_h: int) -> Image.Image:
    iw, ih = img.size
    target_ratio = target_w / target_h
    src_ratio = iw / ih
    if src_ratio > target_ratio:
        new_w = int(ih * target_ratio)
        left = (iw - new_w) // 2
        img = img.crop((left, 0, left + new_w, ih))
    else:
        new_h = int(iw / target_ratio)
        top = (ih - new_h) // 2
        img = img.crop((0, top, iw, top + new_h))
    return img.resize((target_w, target_h), Image.Resampling.LANCZOS)


def ease_in_out(t: float) -> float:
    t = max(0.0, min(1.0, t))
    return 0.5 - 0.5 * math.cos(math.pi * t)


def make_scrim(height: int, width: int) -> np.ndarray:
    y = np.linspace(0.0, 1.0, height, dtype=np.float32)[:, None]
    # Soft gradient starting below midpoint up to crisp bottom legibility
    alpha = np.clip((y - 0.42) / 0.58, 0.0, 1.0) ** 1.35 * 0.78
    return np.repeat(alpha, width, axis=1)


SCRIM_ALPHA = make_scrim(HEIGHT, WIDTH)[..., None]
FONT_EYEBROW = load_font(19, bold=True)
FONT_TITLE = load_font(52, bold=True)
FONT_SUB = load_font(24, bold=False)
FONT_BADGE = load_font(16, bold=True)


def render_chapter_frame(base_img: Image.Image, chapter: dict, progress: float) -> np.ndarray:
    e = ease_in_out(progress)
    z0, z1 = chapter["zoom"]
    zoom = z0 + (z1 - z0) * e
    px0, py0 = chapter["pan"][0]
    px1, py1 = chapter["pan"][1]
    pan_x = px0 + (px1 - px0) * e
    pan_y = py0 + (py1 - py0) * e

    bw, bh = base_img.size
    crop_w = int(bw / zoom)
    crop_h = int(bh / zoom)
    cx = int(bw * 0.5 + pan_x * bw)
    cy = int(bh * 0.5 + pan_y * bh)
    left = max(0, min(bw - crop_w, cx - crop_w // 2))
    top = max(0, min(bh - crop_h, cy - crop_h // 2))
    cropped = base_img.crop((left, top, left + crop_w, top + crop_h)).resize(
        (WIDTH, HEIGHT), Image.Resampling.BILINEAR
    )

    arr = np.asarray(cropped, dtype=np.float32)
    # Apply subtle bottom obsidian scrim for Apple keynote legibility
    arr = arr * (1.0 - SCRIM_ALPHA)
    frame = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), mode="RGB").convert("RGBA")

    # Text fade-in and subtle upward drift
    text_in = ease_in_out(min(1.0, progress / 0.22))
    text_out = ease_in_out(min(1.0, (1.0 - progress) / 0.14))
    text_alpha = text_in * text_out
    y_offset = int((1.0 - text_in) * 18)

    overlay = Image.new("RGBA", (WIDTH, HEIGHT), (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)

    # Top-left minimalist brand pill
    pill_alpha = int(175 * min(1.0, text_alpha + 0.35))
    draw.rounded_rectangle([54, 42, 232, 76], radius=17, fill=(18, 18, 22, pill_alpha), outline=(255, 255, 255, int(60 * (pill_alpha / 175))), width=1)
    ar, ag, ab = chapter["accent"]
    draw.ellipse([68, 55, 76, 63], fill=(ar, ag, ab, 245))
    draw.text((86, 49), "AI PULSE · 2026", font=FONT_BADGE, fill=(245, 245, 247, int(235 * (pill_alpha / 175))))

    # Lower-third chapter typography
    base_x = 58
    base_y = HEIGHT - 186 + y_offset
    a255 = int(255 * text_alpha)
    draw.text((base_x, base_y), chapter["eyebrow"], font=FONT_EYEBROW, fill=(ar, ag, ab, a255))
    draw.text((base_x, base_y + 30), chapter["title"], font=FONT_TITLE, fill=(255, 255, 255, a255))
    draw.text((base_x, base_y + 98), chapter["subtitle"], font=FONT_SUB, fill=(224, 224, 230, int(235 * text_alpha)))

    # Progress dots bottom-right
    idx = CHAPTERS.index(chapter)
    for i in range(len(CHAPTERS)):
        dx = WIDTH - 146 + i * 24
        dy = HEIGHT - 54
        if i == idx:
            draw.rounded_rectangle([dx - 8, dy - 3, dx + 10, dy + 3], radius=3, fill=(255, 255, 255, 235))
        else:
            draw.ellipse([dx - 3, dy - 3, dx + 3, dy + 3], fill=(255, 255, 255, 95))

    composited = Image.alpha_composite(frame, overlay).convert("RGB")
    return np.asarray(composited, dtype=np.uint8)


def main():
    OUT_VIDEO.parent.mkdir(parents=True, exist_ok=True)
    loaded = []
    for ch in CHAPTERS:
        p = IMG_DIR / ch["image"]
        if not p.exists():
            raise FileNotFoundError(f"Missing studio image: {p}")
        img = Image.open(p).convert("RGB")
        # Oversample slightly for crisp Ken Burns zooms
        loaded.append(cover_crop(img, int(WIDTH * 1.18), int(HEIGHT * 1.18)))

    ch_frames = int(CHAPTER_SECONDS * FPS)
    tr_frames = int(TRANSITION_SECONDS * FPS)
    step = ch_frames - tr_frames
    total_frames = ch_frames + (len(CHAPTERS) - 1) * step

    writer = imageio.get_writer(
        str(OUT_VIDEO),
        fps=FPS,
        codec="libx264",
        quality=None,
        pixelformat="yuv420p",
        output_params=["-crf", "21", "-preset", "medium", "-movflags", "+faststart"],
    )

    try:
        for f in range(total_frames):
            # Determine active chapter and whether we are inside a cross-dissolve
            ci = min(len(CHAPTERS) - 1, f // step)
            local_f = f - ci * step

            if ci < len(CHAPTERS) - 1 and local_f >= step:
                # Cross-dissolve from ci to ci+1
                blend_t = (local_f - step) / max(1, tr_frames)
                blend = ease_in_out(blend_t)
                p_a = local_f / max(1, ch_frames - 1)
                p_b = (local_f - step) / max(1, ch_frames - 1)
                frame_a = render_chapter_frame(loaded[ci], CHAPTERS[ci], p_a).astype(np.float32)
                frame_b = render_chapter_frame(loaded[ci + 1], CHAPTERS[ci + 1], p_b).astype(np.float32)
                out = np.clip(frame_a * (1.0 - blend) + frame_b * blend, 0, 255).astype(np.uint8)
            else:
                p = local_f / max(1, ch_frames - 1)
                out = render_chapter_frame(loaded[ci], CHAPTERS[ci], p)

            writer.append_data(out)
    finally:
        writer.close()

    size_mb = OUT_VIDEO.stat().st_size / (1024 * 1024)
    print(f"Rendered {OUT_VIDEO} ({total_frames} frames, {total_frames / FPS:.1f}s, {size_mb:.2f} MB)")


if __name__ == "__main__":
    main()
