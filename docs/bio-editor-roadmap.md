# LinkPulse Bio editor roadmap

Source: signed-in observation of Linktree’s [Content editor](https://linktr.ee/admin/links) and [Design editor](https://linktr.ee/admin/design). This covers the surfaces visible to the trial account. No settings were saved, content created, or publishing tested. Catalogue entries establish that an option is offered, not that an integration works or is included on every plan. Animation presets were inspected without changing the live selection; their exact timing, triggers, and implementation were not measured. REA runtime tooling was unavailable, so these are browser observations.

## Editor and design inventory

| Surface | What was visible | LinkPulse direction |
|---|---|---|
| Page editing | Setup progress, inline profile and social controls, Home and Shop tabs, a content list, and separate preview, design, and sharing entry points. | Give Profile, Blocks, and Appearance their own sections. Keep the phone preview visible beside the editor on wide screens and available on demand on narrow screens. |
| Content picker | Search or paste a URL from one entry point. Quick choices for links, collections, products, and forms. Browse additional types by category. | Add a searchable block picker with Smart Link and URL at the top. Recognize supported media URLs and let the creator confirm the suggested block. |
| Link list | Editable title, thumbnail, click count, visibility, reorder, menu, and setup or animation status. | Use compact rows with direct visibility and reorder controls. Open an inspector for secondary settings. Reuse LinkPulse’s existing block IDs and Smart Link references. |
| Link inspector | Details, Power-ups, and Insights; classic and featured layouts on the inspected booking link. Power-ups list scheduling, animation, prioritization, visitor rules, and locking. | Start with destination, thumbnail, visibility, and a featured layout. Add per-block insights from existing Bio analytics before introducing schedules or audience rules. |
| Page design | Themes, header, wallpaper, text, buttons, colors, stickers, and footer. Header offers classic, hero, banner, cutout, and shape; visible controls include image, title, bio, and title treatment. | Extend existing theme presets and overrides with original header treatments and asset placement. Separate typography, background, and button controls. |
| Wallpaper and buttons | Solid color, gradient, blur, pattern, image, and video; pattern options include Morph, Grid, Organic, and Matrix. Buttons expose solid, glass, outline, corner roundness, shadows, and separate button and text colors. Some options are marked Pro. | Prioritize solid, gradient, pattern, and image. Include contrast feedback for button colors and defer video backgrounds until the renderer has a loading strategy. |
| Preview and guidance | Embedded preview with profile elements exposed as buttons. The Enhance prompt offers a preview of suggested refinements. | Keep the current inert shared-renderer preview, add contextual shortcuts outside it, and use a short publish checklist before considering personalized suggestions. |

## Content catalogue

- **Commerce:** Coaching and bookings, shoppable posts, digital products, courses, bundles, gift cards, affiliate products, Shopify, Fourthwall, Amaze, books, Bonfire, community access for Discord, WhatsApp and Slack, discount codes, Gleam, GoFundMe, SendOwl, and mobile app promotion.
- **Social:** Instagram, TikTok, TikTok profiles, X, Threads, Google reviews, Facebook, Snapchat, Pinterest, Twitch, Reddit, RSS, Cameo, and Clubhouse.
- **Media:** Video, YouTube, TikTok video, Vimeo, PDFs, image galleries, Canva, music, podcasts, Spotify, Apple Music, SoundCloud, music presaves, and Audiomack.
- **Contact:** General forms, contact forms, polls, email and SMS signup, Typeform, Laylo, UMG Signup, Community SMS, Google Maps, downloadable contact details, FAQs, chatbot, email, messaging, stats, and Calendly.
- **Events and text:** Tour and event listings, Seated, Bandsintown, text with an optional button, and headings.

## Motion inventory and proposed implementation

Linktree’s picker lists **Wiggle, Pop, Electricity, Glitch, Scramble, Orbit, Emoji, Shimmer, and None**. The selected Wiggle option exposed horizontal and vertical variants beside its own preview. The screen states that only one link can animate at a time. The add catalogue and wallpaper/style controls open as dialogs, and link details use a separate tabbed screen. These observations establish interaction patterns, not transition curves or durations.

For LinkPulse, start with three original emphasis effects: a gentle nudge, a scale pulse, and a soft highlight. Let the creator replay each effect on demand in the phone preview. Give the public page a single featured motion slot, stop ambient motion after a short play, and honor reduced-motion preferences. Use subtle transitions on the block picker and inspector, preserve focus on open and close, and provide keyboard reorder alongside pointer interactions. Use the existing shared Bio renderer so preview and publish use the same validated effects.

## Suggested implementation order

1. **Editor workflow.** Reorganize the existing Profile, Content, and Appearance controls into a workspace with compact rows and a block picker. Preserve existing saved drafts, mobile preview scrolling, publish/unpublish actions, and Smart Link references. Verify the add, edit, hide, reorder, save, and publish flows by keyboard and touch.
2. **Presentation and motion.** Add featured blocks, thumbnails, and the initial emphasis presets. Introduce an optional validated block presentation field with a default for existing data. Check matching output in preview and public rendering, plus reduced motion.
3. **Organization and measurement.** Add collections, optional scheduling with explicit timezone, better block insights, and then more asset and theme controls. Establish server rules for scheduled visibility and ensure published pages reflect active schedules.
4. **Integrations.** Start with a gallery, contact or email signup, and outbound booking. Treat native commerce, payments, messaging, audience rules, and provider syncing as separate product work with their own backend requirements.
