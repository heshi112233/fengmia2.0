# 12 套「小Lin说」封面模板 AI 提示词配方库

本手册同时服务于工作台 **「AI 大片背景 + Canvas 精准排版（推荐）」** 与 **「AI 人物融合整图生成」** 双模式。

---

## 通用画幅与质量修饰词

| 画幅 | 尺寸 | Prompt 画幅后缀 |
| :--- | :---: | :--- |
| **3:4 竖屏** | `1080×1440` | `vertical 3:4 aspect ratio poster composition, top 42% clear dark negative space reserved for bold headline typography, bottom 58% focal zone` |
| **16:9 横屏** | `1920×1080` | `widescreen 16:9 cinematic youtube/bilibili thumbnail composition, left 55% clean negative space for typography, right 45% subject focal zone` |
| **4:3 横屏** | `1600×1200` | `4:3 aspect ratio cover composition with all key focal elements centered vertically inside the middle 16:9 safe band, clean top and bottom bleed` |
| **9:16 全屏** | `1080×1920` | `tall 9:16 vertical mobile poster composition, safe margin 12% top and 18% bottom, upper-middle title space, lower-middle focal zone` |

**通用负向约束（Negative Constraints）**：
`no random gibberish text, no watermarks, no cluttered messy borders, no low-res blur, no deformed hands, no distorted faces`

---

## T01 ~ T12 逐模板提示词配方

### T01：宏观危机·暗金大片
- **AI 纯背景 Prompt（推荐配合工作台）**：
  `Dramatic macroeconomic documentary backdrop, dark charcoal black and deep slate atmosphere, glowing golden rim light, subtle world map meridian lines, faint financial globe and container ship / landmark silhouettes in deep shadow, subtle vignette, top area clean and dark for headline placement, ultra-detailed editorial photography style, 8k, no text, no people`
- **AI 整图融合 Prompt**：
  `Keep the person from the reference photo unchanged in face and expression, dressed in crisp white business shirt, centered in lower half with strong white-gold rim light against a dark dramatic macroeconomic documentary collage background (earth meridian, golden glow, subtle financial symbols). At the top center, bold heavy Chinese sans-serif headline "{L1} {L2}" in crisp white and bright metallic yellow with thick black outline and drop shadow, plus tiny tracked uppercase English subtitle "{L0}" above it.`

### T02：巨头博弈·双人对决
- **AI 纯背景 Prompt**：
  `Dark corporate boardroom and skyscraper silhouette background, moody slate grey and deep navy tones, dramatic studio spotlight beams, subtle financial crisis tension, clean dark negative space on upper-left for large headline, cinematic movie poster lighting, no text, no faces`
- **AI 整图融合 Prompt**：
  `Editorial business confrontation poster. Place the reference person cleanly in the lower-left foreground, well-lit with sharp rim light; place a darker desaturated close-up portrait of the rival tycoon/subject on the right side in moody shadow. Upper-left features bold tilted white-and-yellow Chinese headline "{L1} {L2}" with red accent tag "{L3}", tiny English subtitle "{L0}" above.`

### T03：资本风暴·群像牌桌
- **AI 纯背景 Prompt**：
  `Dark obsidian and deep violet-blue tech-finance backdrop, glowing faint poker table / chessboard perspective lines at bottom, subtle floating blurred glass tiles in upper background, dramatic neon white rim highlights, clean upper-center space for headline, ultra crisp editorial design, no text`
- **AI 整图融合 Prompt**：
  `High-impact tech capital battle poster. Reference person in the center foreground with confident expression, surrounded behind by dramatic dark-lit silhouettes of tech leaders and glowing subtle brand shapes on a dark indigo background. Bold centered Chinese headline "{L1} {L2}" in white and gold-yellow, tiny English tagline "{L0}" at top.`

### T04：金融暴雷·警示红黑
- **AI 纯背景 Prompt**：
  `High-tension financial crash backdrop, pure pitch black and dark crimson gradient, glowing red falling stock candlestick chart lines and subtle cracked glass texture in the background, dramatic red warning rim glow, clean dark upper zone for bold headline, cinematic 8k, no text`
- **AI 整图融合 Prompt**：
  `Urgent financial crisis poster. Reference person in foreground looking shocked with hands near face, lit by dramatic red and cool white edge lighting against pitch-black background with glowing crashing red stock charts. Huge bold Chinese headline "{L1} {L2}" in bright white and warning red/yellow with strong black outline, English micro-text "{L0}".`

### T05：赛博科技·霓虹HUD
- **AI 纯背景 Prompt**：
  `Futuristic cyber tech studio backdrop, deep space black-blue gradient, glowing cyan and electric blue circular HUD rings, translucent glassmorphism data cards floating in background depth of field, clean upper negative space for headline, ultra sharp 3D render style, no text`
- **AI 整图融合 Prompt**：
  `Sleek tech explainer cover. Reference person wearing smart casual white shirt pointing upward in lower half, illuminated by cyan-blue neon rim light. Background features dark tech atmosphere with glowing holographic rings and sleek hardware/AI device visuals. Bold modern Chinese title "{L1} {L2}" in glowing white and electric yellow-cyan.`

### T06：商业揭秘·悬疑暗影
- **AI 纯背景 Prompt**：
  `Investigative documentary noir backdrop, moody deep charcoal and cold desaturated teal shadows, dramatic overhead chiaroscuro spotlight cone cutting through mist, subtle architectural/industrial depth, clean dark upper space, film grain texture, no text`
- **AI 整图融合 Prompt**：
  `Investigative mystery business cover. Reference person half-lit in crisp studio light against moody noir shadows and symbolic suspense props in the dark background. Crisp cold-white and amber-yellow heavy Chinese headline "{L1} {L2}" with tiny uppercase English documentary label "{L0}".`

### T07：江湖吃瓜·豪放书法
- **AI 纯背景 Prompt**：
  `Dramatic high-contrast ink-wash and dark urban street/office clash backdrop, subtle flying paper and dramatic spotlight contrast, bold dark slate and warm amber accents, clean upper area for giant brush calligraphy title, cinematic editorial style, no text`
- **AI 整图融合 Prompt**：
  `Dramatic Chinese business gossip poster. Reference person in foreground with skeptical expressive gesture, sharp white rim light. Giant expressive Chinese brush calligraphy headline "{L1} {L2}" in pure white and vibrant gold-yellow with dark drop shadow, matching tiny English subtitle "{L0}".`

### T08：财富消费·高明度蓝天
- **AI 纯背景 Prompt**：
  `Bright high-key clear azure sky with soft sunlit white clouds, clean modern city skyline or airy minimalist sunlit studio atmosphere in lower distance, refreshing uplifting daylight tone, uncluttered upper sky for bold outlined headline, crisp commercial photography, no text`
- **AI 整图融合 Prompt**：
  `Bright uplifting personal finance cover. Reference person smiling warmly in bright daylight against a crisp azure sky and modern clean lifestyle/city backdrop. Bold white and bright yellow Chinese headline "{L1} {L2}" with thick dark navy outline and soft drop shadow so text pops cleanly against the blue sky.`

### T09：趣味热梗·暖黄波普
- **AI 纯背景 Prompt**：
  `Vibrant warm yellow and orange radial sunburst pop-art backdrop, subtle halftone dots and playful floating geometric sparkles, energetic bright commercial YouTube/Douyin aesthetic, clean upper space for bold heavy headline, ultra sharp, no text`
- **AI 整图融合 Prompt**：
  `Energetic playful viral explainer cover. Reference person with expressive humorous reaction in foreground against vibrant yellow-orange pop-art sunburst backdrop with fun 3D prop icons. Bold chunky tilted Chinese headline "{L1} {L2}" in high-contrast black/white/yellow with thick outline.`

### T10：品牌深扒·单色聚焦
- **AI 纯背景 Prompt**：
  `Minimalist high-contrast single-color brand studio backdrop (deep forest emerald green / warm coffee brown / electric cobalt blue radial lighting), clean geometric light beams, subtle retail store bokeh depth, clean upper zone for title, editorial commercial look, no text`
- **AI 整图融合 Prompt**：
  `Focused brand deep-dive cover. Reference person in clean business attire standing beside bold symbolic retail product/storefront lighting in unified single-hue emerald/amber studio color. High-contrast white and bright yellow Chinese headline "{L1} {L2}" with bold question mark hook.`

### T11：实地探访·现场纪实
- **AI 纯背景 Prompt**：
  `Authentic high-resolution documentary field photography scene (modern mega engineering tunnel / high-tech factory / grand European architecture / press conference stage), natural daylight or industrial lighting, subtle dark gradient vignette at the top edge for white headline legibility, 35mm lens, no text`
- **AI 整图融合 Prompt**：
  `Authentic on-site documentary vlog cover. Place the reference person naturally in real-world engineering/event environment without artificial studio cutout look, crisp 35mm documentary lighting, soft dark top gradient scrim behind bold clean white-and-yellow Chinese headline "{L1} {L2}".`

### T12：大咖对谈·专栏品牌卡
- **AI 纯背景 Prompt**：
  `Warm luxury magazine studio interview backdrop, soft warm charcoal and muted champagne gold gradient, gentle architectural wall paneling and soft key lighting, refined minimal editorial atmosphere, clean upper center for column badge and title, no text`
- **AI 整图融合 Prompt**：
  `Refined executive interview cover. Reference person and guest seated side by side in warm natural magazine studio lighting, clean shallow depth of field. Top center features a compact pill badge "{L3}", followed by crisp editorial serif/sans Chinese headline "{L1} {L2}" in off-white and soft gold.`
