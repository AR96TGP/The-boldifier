/** Shrinks a photo to at most `max` px on its long side and returns a JPEG data URL. */
export const fileToJpeg = (file: File, max = 1400, quality = 0.82): Promise<string> =>
  new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const w = Math.round(img.width * scale);
      const h = Math.round(img.height * scale);
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) return reject(new Error('canvas'));
      ctx.drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/jpeg', quality));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Не удалось открыть фото'));
    };
    img.src = url;
  });

export const dataUrlParts = (dataUrl: string) => {
  const [head, data] = dataUrl.split(',');
  const mimeType = head.match(/data:(.*?);/)?.[1] || 'image/jpeg';
  return { mimeType, data };
};
