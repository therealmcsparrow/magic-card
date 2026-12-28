# Library images

A library image is a drawing you make in the Magic Card image editor and save to the Magic Card Utils library. Any dashboard can then show it: as an image module in a card, or as a background layer behind the content.

Library images need two parts:

- **Magic Card** (this card), which draws the image and holds the editor.
- **Magic Card Utils**, installed the same way as Magic Card, which keeps the saved images in Home Assistant.

## What you can do

- Draw a picture with shapes, paths, text, gradients and opacity, on a canvas of any size. See [The image editor](editor.md).
- Trace over a photo or a floor plan with a reference picture. The picture is never saved. See [The image editor](editor.md#reference-picture).
- Open an SVG file, or paste SVG markup, as a new image from the first window of the image editor, or import one into the open drawing, and keep what the editor can use. See [The image editor](editor.md#start-from-an-svg-file).
- Add an SVG file straight to the library from the Images tab of the Magic Card Utils panel. See [Export and import](../presets/export-and-import.md#add-an-svg-file-as-an-image).
- Make a library image move with the image animator: effects, shape morphs, and clips that start on hover, tap or an entity state. See [Animate a library image](animating-images.md).
- Show a library image in an image module, or as a background behind the content. See [Use images in a card](using-images.md).
- Refer to a library image in YAML with `mcu-image:<id>`. See [Use images in a card](using-images.md#yaml).

## Limits

- An image can be up to 1 MiB with Magic Card Utils 2026.11.02 or newer, and 256 KiB with an older version.
- The library has no limit on the number of images. The editor warns when the library passes 50 MiB.
- An image that could freeze your dashboard is refused when you save, open or import it. See [Images that are too heavy to draw](#images-that-are-too-heavy-to-draw).
- An image that may take seconds to draw gives a warning, and you can still save it. See [Images that may be slow to draw](#images-that-may-be-slow-to-draw).

The editor shows a size meter while you draw. See [The size meter](editor.md#the-size-meter).

## Images that are too heavy to draw

Some small SVG files take a browser many seconds to draw, and the whole dashboard hangs while it does. Three things cause this: a very large number of dashes in dashed lines, a very large number of masks and clip paths, or very complicated ones, and shapes that are drawn far larger than the image. Magic Card estimates the drawing work and refuses an image that is over the limit. The message is one of these:

- **The dashed lines have too many dashes and could freeze your dashboard. Make the dashes longer or the lines shorter.** Ordinary dashed and dotted lines are fine. A wide line reaches the limit at about 5,000 dashes, a thin one at about 250,000.
- **The masks and clip paths take too long to draw and could freeze your dashboard. Use fewer or simpler ones.** On shapes that fill the image you can use a simple mask about 340 times, or a simple clip path about 890 times. A mask on a group counts four times. On small shapes, such as icons and dots, both can be used thousands of times. A clip path with two or more shapes that cross themselves and each other many times reaches the limit sooner.
- **Parts of this image are drawn far larger than the image itself and could freeze your dashboard. Make them smaller.** One curved shape can be about 300 times as large as the shorter side of the image, with the width of its line counted. Many curved shapes that are all larger than the image reach the limit sooner: about 700 shapes of eight times the image, for example. A shape of straight lines only, such as a line, a polygon or a rectangle without rounded corners, can be up to 4,096 times as large, which is more than fits in the flattest image you can save. Without a line it does not count. With a line, the limit depends on the width of the line and the size of the shape: about 5,000 lines of ten times the shorter side of the image, each a tenth of that side wide, for example. Thin dividers, wide banners and plans with thousands of long lines are fine, and so is a sheet or background that sticks out of the image.

Magic Card counts the most work an image can give, because it does not know where you will use it:

- **Wide or tall images.** An image can be stretched or cropped to fit a card, so the size of a line or shape is compared with the shorter side of the image. When a mask is on a group and the image is very long and narrow, or the group is stretched much more in one direction, only a few such masks fit.
- **Images with an animation.** An animation can make a part much larger. Every shape with a mask or clip path counts as if it fills the image, and every dashed line counts as a wide one. The limits are then about 330 masks, 800 clip paths or 5,000 dashes, also on small shapes, and about 80 masks on groups. In a clip path, a shape that the animation moves or changes counts as crossing every other shape. A shape that changes from one frame into another can pass through a form that is far larger than every frame when the frames hold arcs. Each arc then counts with the longest distance between its end points and the largest and smallest radius of all frames, and an arc whose radius turns from positive to negative, or is zero in only some of the frames, counts as too large.

An image that is already in your library stays there and your cards keep showing it, even when it is over the limit. When you save it again, the editor says why it is refused. Renaming and duplicating save the image too, so they are refused for the same reason. You can still export it.

## Images that may be slow to draw

The limit does not cover everything that is slow to draw. Solid lines and filled shapes can also take seconds when there are very many of them and they are long: one line that crosses the image thousands of times, thousands of curves that each span the image, or a clip path of thousands of large shapes. Magic Card does not refuse such an image. It shows a warning:

**This image may be slow to draw, because it has very many long lines or outlines. You can still save it.**

You see the warning in these places:

- **The image editor.** In the summary after you open, paste or import an SVG file, in the window of a first save, and in a note after each save.
- **The image animator.** With the other warnings, after you open a file and after you save.
- **The Images tab of the Magic Card Utils panel.** In the list of notes when you import images, once for each slow image.

The warning never blocks anything. You can save, import and use the image, and Magic Card Utils stores it. An image that is refused shows the reason for the refusal and not this warning. An image that is already in your library gives the warning the next time you save it.

The warning is an estimate. Magic Card adds up the length of every line and outline that is drawn, in times the longer side of the image. Lines count in full, and so do the outlines in masks and clip paths. Filled outlines count for half. One very long line counts for more, because it crosses itself more often. A line or outline that reaches far outside the image counts only for the part that fits in it. The warning starts at about 15,000: for example 10,000 curved lines that each cross the image one and a half times, or one line of 11,000 times the longer side. Ordinary drawings, traced artwork, maps and floor plans stay far below that.

The estimate can be wrong in both directions. Lines of a pixel or thinner draw quickly on a fast computer and still count in full, because they are slower on a wall tablet and when the image is shown larger. A shape that crosses itself thousands of times and is filled with the even-odd rule can take seconds without a warning.

To make an image lighter, use fewer or shorter lines, or simplify the paths in the program that made the file.

## Who can do what

Everyone who can log in to Home Assistant can see the library images on a dashboard. Only administrators can create, change, rename, delete or import them. Non-administrators can open an image, look at it and export a copy, but they cannot save changes. The Magic Card Utils documentation describes the Images tab in its panel section.

## Privacy

Library images stay on your Home Assistant server. Read [Privacy and your images](privacy.md) before you draw a floor plan or other picture of your home.

## Pages in this folder

- [The image editor](editor.md): canvas, tools, colours, text, reference picture, import, save, and the size meter.
- [Animate a library image](animating-images.md): clips, effects, morphs, triggers, pause and reduced motion, and the warnings.
- [Use images in a card](using-images.md): image modules, background layers, descriptions and missing pictures, and the YAML reference.
- [Privacy and your images](privacy.md): what is stored, who can see it, and what is never sent.
