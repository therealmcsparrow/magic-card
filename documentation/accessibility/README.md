# Accessibility

Magic Card is built to WCAG 2.2 AA. This is the standard we build to. We have not yet measured every screen against it, so do not read this page as a certificate. If you find a problem, tell us.

## What the editors do

-   **Every drag has a keyboard or form route.** You can reorder layers from a row menu, move a shape with the numeric fields and the arrow keys, and pick an icon with a file or a paste box. A drag is never the only way to do something.
-   **Choices that write to your YAML are made on purpose.** The Entity field of a module (Same as card, Pick one, No entity) moves the focus with the arrow keys and picks with Space or Enter. A status message announces what changed. See [Card entity](../card-entity/README.md#keyboard-and-screen-readers).
-   **Targets are large enough.** Handles and rows in the SVG editor and the layers list are sized to at least 24 x 24 CSS pixels. On touch screens the Entity field's buttons and picker are 44 px high.
-   **Focus is visible.** A focused control has a visible outline.
-   **Labels on every field.** Every value in the shape editor and the SVG editor is a labelled field.
-   **Changes are announced.** When a layer moves, the new position is announced. An import summary is announced when it appears.
-   **Colour is not the only signal.** The tone of a layer in the SVG editor is shown as text.
-   **Reduced motion.** Cards turn off most movement when the system asks for reduced motion, and the animation studio has a reduced-motion preview. A flow line becomes a static line with an arrow. Particle layers fade in over 200 ms. With reduced motion, particle simulations appear at once and other particle layers stay hidden.
-   **Animations pause when nobody can see them.** Animations on the card stop when the browser tab is hidden, when the card is scrolled off screen and when your device asks for reduced motion. They start again when that clears. The reduced-motion setting is read from your device; the card has no option for it.
-   **The studios share one keyboard order.** In every studio, Tab goes through the top bar (the Layers button first, the settings button last), then the Layers or tool panel, then the stage, then the settings panel. The two panel buttons tell screen readers whether their panel is expanded, and focus is always visible. When a panel closes with focus inside it, focus moves to that panel's button. With reduced motion the panels swap without fading. While they fade, a screen reader hears "Preview paused" and then "Preview live". See [The studio look](../studio/studio-look.md#keyboard).
-   **Preset pickers play on request.** The animation presets, the animated icons and the looks gallery show still pictures. A play button on each tile plays one preview, and a **Quiet** switch turns previews off. With reduced motion on they stay still. The arrow keys, Home and End move between tiles.
-   **Copy my setup works without a pointer.** The button is a native button. Copying does not move focus. **Copied** is announced through a status message that is cleared and set again, so a repeat copy is announced again. When the browser blocks copying, the failure is announced and a read-only text box with a name appears. See [Copy my setup](../support/copy-my-setup.md).
-   **Your language.** The editors follow the language of your Home Assistant profile. See [Languages](../languages/README.md).

## Right to left

No right-to-left language ships with Magic Card. The editors and the card are being prepared for one: the editors, the card sliders and the card rings mirror when the direction is right to left, and an icon flips only if it is flagged to. Your card layout is never mirrored.

On a mirrored horizontal slider the Left and Right arrow keys swap, so Right still moves towards the end you read. Screen readers hear the same values as before. See [Slider](../modules/controls/slider.md#right-to-left) and [Ring](../design/ring.md#right-to-left).

To try this, turn on the Pseudo RTL switch in the animation studio. It uses made-up text and is a test aid, not a language. It has been looked at in a desktop browser only.

What has not been done:

-   No screen reader has been run on a right-to-left layout.
-   No phone or tablet has been tried with it.
-   No right-to-left translation has been read by a native speaker.

See [Animation studio](../animation-studio/README.md#right-to-left) and [Translating](../translating/README.md#legal-text).

## What to check on your own device

Some things we have not tested with real hardware:

-   Long press and drag on an iPad, in the layers list.
-   Screen reader output for the particle layers list. It works in tests, but a screen reader check is still due.
-   Whether a repeat **Copied** is announced by NVDA with Chrome, VoiceOver with Safari and TalkBack. The status message is cleared and set on the next frame to make this work, but no screen reader has been run on it yet, and the result is not recorded.
-   Whether Safari lets the copy through on an iPad and iPhone, and how the 10 second return of **Copied** feels on a touch screen.
-   Older Android WebViews, for custom shapes and markdown. See [Custom shapes in cards](../shape-editor/custom-shapes-in-cards.md#older-browsers-and-older-tablets).

## Known limitation

The backdrop layer sliders use Home Assistant's own slider when your version provides one. Its focus ring is Home Assistant's grey, which has a contrast of about 2.8:1 on white. WCAG 2.2 asks for 3:1. The ring comes from Home Assistant and Magic Card does not change it.

## Report a problem

Open an issue on [GitHub](https://github.com/therealmcsparrow/magic-card/issues). Say which page, which control and which device or browser you used.
