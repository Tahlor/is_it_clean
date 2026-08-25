# Is It Clean?

Mobile-first before/after room-cleanliness comparison.

The browser guides the user back to the original camera view, aligns the after photo with the before photo, generates a visual change heatmap, and sends the comparable images to a vision-capable LLM for a structured cleanliness score.

This repository is designed to reuse the provider-neutral `llm_providers` package from `Tahlor/webapps` rather than implementing vendor APIs directly.
