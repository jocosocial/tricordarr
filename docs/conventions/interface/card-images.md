# Card Images

How to prepare a photo that ships with the app and fills the top of a card, such as the Today header. For images from the
server, see [Images](../../architecture/interface/images.md).

Each photo has two files in the repository, with the same name:

| | Master | Shipped |
|---|---|---|
| Where | `assets/Masters/Cards/` | `assets/` |
| Used for | Making a new crop later | The app |
| Size | Uncropped, longest side at most 3240 px | 2160 × 1000 px |
| JPEG quality | 85 | 82 |

- **Keep faces and subjects away from every edge.** Phones show the card at about 2:1, which can trim the sides. Tablets show
  it at 8:3, which trims the top and bottom.
- **Crop from the full-size original when you have it**, not from the master. Originals stay out of the repository.
- **Never enlarge a photo.** A master smaller than the limit is fine.
- **Remove all metadata.** Photos can include where they were taken and the camera's serial number.
- **Use JPEG for photos.** As PNGs, the same masters were ten times larger.
- **Never import a master.** Only imported files are built into the app.

## Why this size

The widest card is 840 points, which needs 1680 pixels on an iPad. The older 1080 pixel files looked fuzzy there.

The shape is a compromise between phones and tablets. Instead of matching tablets at 8:3, which would cut a fifth of the
height from most photos and then lose the sides on phones, tablets trim a little.

`assets/contributors/twitarrteam.jpg` is 2160 × 1215 instead. The people in it fill the full width, and a wider shape would
cut some of them out.

## Making the files

With ImageMagick, from the full-size original:

```sh
magick original.jpg -auto-orient -resize '3240x3240>' -colorspace sRGB -strip \
  -sampling-factor 4:2:0 -interlace JPEG -quality 85 assets/Masters/Cards/name.jpg

magick original.jpg -auto-orient -resize '2160x1000^' -gravity center -extent 2160x1000 -colorspace sRGB -strip \
  -sampling-factor 4:2:0 -interlace JPEG -quality 82 assets/name.jpg
```

The second command crops around the center. Change `-gravity`, or add an offset to `-extent`, to keep the subject in view.
Then check the card on a phone and a tablet.
