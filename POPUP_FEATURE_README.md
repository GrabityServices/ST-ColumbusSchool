# Editable Home Page Popups

## Access
Sign in as Super Admin and open **Home Page Popups** from the dashboard's Student & Result Tools section.

## Features
- Up to five home-page promotional popups.
- Each slot can be enabled or disabled independently.
- Editable tag, title, description, image, button label, button destination, and footer line.
- Upload JPG, PNG, WEBP, or GIF images (maximum 10 MB per image), or provide an image URL.
- Visitors see enabled popups in sequence, one at a time, after the home page loads.
- The sequence is shown once per browser for each saved campaign version. Saving the popup configuration creates a new campaign version, allowing visitors to see updated content.
- The existing admission popup is retained as the default when no popup settings have been saved.

## Storage
Popup configuration is stored in the existing `SystemSetting` collection under the key `publicHomePopups`. Uploaded images are stored in `assets/popupImages/` and served by the existing static assets middleware at `/popupImages/`.

## Route
`/stcolumbus/jaj/ekdara/admin/tools/popups` (Super Admin only).
