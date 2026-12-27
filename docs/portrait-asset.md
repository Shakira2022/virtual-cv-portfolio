# Graduation portrait

Saved asset: [public/muhle-graduation.png](../public/muhle-graduation.png), 1024 × 1536, RGBA PNG with transparent pixels around the subject.

The supplied graduation photograph was processed with the built-in `image_gen.imagegen` tool in background-extraction mode. The portfolio displays the cutout at its natural aspect ratio without a frame. A short alpha fade blends the bottom edge into the page without placing a rectangle over the image.

Desktop and phone layouts were visually reviewed. See [browser review](./portrait-browser-review.json), [desktop preview](./previews/portrait-desktop.png), and [phone preview](./previews/portrait-mobile.png).

Final edit prompt:

> Use case: background-extraction. Edit target: the user's most recently attached graduation portrait photo (a man wearing a black mortarboard and black graduation gown with a bright green band, holding a purple diploma tube in front of a blue studio backdrop). This exact photograph is being used as a personal portfolio hero portrait. Remove ONLY the blue studio backdrop and its background shadows, making the background genuinely transparent with an alpha channel. Keep the photographed person exactly unchanged: preserve his exact facial identity, facial features, expression, skin texture and tone, cap and tassel, hair, black clothing and gown, green band, necklace, hands, diploma tube, proportions, pose, and original photographic realism. Keep any existing photographer mark in the original image unchanged; do not add any text or branding. Clean natural edges around the cap, tassel, shoulders, gown and body. Fit the entire original visible subject within a portrait canvas, including the cap at the top and the hands at the bottom, with minimal transparent margins. No square or rectangular background, no border, no decorative frame, no shadow, no vignette, no other alterations or retouching. Return a high-quality transparent PNG cutout of the original photograph.
