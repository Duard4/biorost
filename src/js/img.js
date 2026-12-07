// Lighter copies of photos for phones and thumbnails. The list is filled by the
// editor; a photo without a copy is simply shown as it is.
import copies from "../content/small.json";

export const small = (path) => copies[path] || path;
export const PHONE = "(max-width: 700px)";
