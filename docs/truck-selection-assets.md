# Truck-selection illustration provenance

The owner supplied `ZQ Removals Truck Options (1).png` and explicitly approved its use as illustrative artwork on 7 November 2026, not verified photography of the actual fleet or crew. The visible section disclosure and image alternative text retain that distinction. No HF artwork or branding is used.

`media/truck-selection/approved-artwork.webp` derives from that supplied artwork through the built-in image tool. Prompt: remove all overlaid UI, prices, headings, banners, buttons and decorative borders; retain the small-truck/apartment scene on the left and larger-truck/house unloading scene on the right as an equal-width clean diptych; retain supplied branding; illustrative, not documentary. Prices and controls are implemented as accessible HTML, not image text. The original generated PNG is retained outside the repository; the compressed WebP remains the source master.

The cards use the 768px, 1440px and 1760px WebP variants at the original 2:1 ratio. Both cards provide the same responsive candidates; the existing CSS framing shows the left half for the small truck and the right half for the large truck. The smaller variant is also the fallback for browsers without responsive image selection. The artwork stays lazy-loaded and is not preloaded.

To refresh these derivatives with ImageMagick, run this for each of the three widths (replace `WIDTH` with 768, 1440 or 1760):

```text
magick media/truck-selection/approved-artwork.webp -filter Lanczos -resize WIDTHx -define webp:method=6 -quality 73 media/truck-selection/approved-artwork-WIDTHw.webp
```
