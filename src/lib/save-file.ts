const BLOB_EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "video/mp4": "mp4",
};

function filenameForBlob(filename: string, blob: Blob): string {
  const mime = blob.type.split(";", 1)[0]?.trim().toLowerCase() ?? "";
  const extension = BLOB_EXTENSIONS[mime];
  if (!extension) return filename;
  const imageMatch = /\.(jpe?g|png|webp)$/i.exec(filename);
  if (imageMatch) {
    const currentExtension = imageMatch[1]?.toLowerCase();
    const normalizedExtension = currentExtension === "jpeg" ? "jpg" : currentExtension;
    if (normalizedExtension !== extension) {
      return `${filename.slice(0, -imageMatch[0].length)}.${extension}`;
    }
    return filename;
  }
  if (/\.[a-z0-9]+$/i.test(filename)) return filename;
  return `${filename}.${extension}`;
}

function clickDownload(href: string, filename: string): void {
  const a = document.createElement("a");
  a.href = href;
  a.download = filename;
  a.hidden = true;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

/** Start a same-tab file download, returning false only if neither method starts. */
export async function saveUrlAsFile(url: string, filename: string): Promise<boolean> {
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Download failed with status ${response.status}`);
    const blob = await response.blob();
    const objectUrl = URL.createObjectURL(blob);
    clickDownload(objectUrl, filenameForBlob(filename, blob));
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 30_000);
    return true;
  } catch {
    try {
      const downloadUrl = new URL(url, window.location.href);
      downloadUrl.searchParams.set("download", filename);
      clickDownload(downloadUrl.toString(), filename);
      return true;
    } catch {
      return false;
    }
  }
}
