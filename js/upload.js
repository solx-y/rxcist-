export async function prepareAttachment(file) {
  const isImage = file.type.startsWith('image/');
  const attachment = {
    name: file.name,
    size: file.size,
    type: file.type,
    id: crypto.randomUUID(),
  };

  if (isImage) {
    const { dataUrl, compressed } = await compressImage(file);
    attachment.kind = 'image';
    attachment.dataUrl = dataUrl;
    attachment.preview = compressed;
    attachment.base64 = dataUrl;
    return attachment;
  }

  const text = await readTextFile(file);
  attachment.kind = 'file';
  attachment.text = text;
  return attachment;
}

export function initUpload() {
  // Placeholder: upload initialization is handled in chat module via file picker.
}

function readTextFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.toString());
    reader.onerror = () => reject(reader.error);
    reader.readAsText(file);
  });
}

function compressImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxSide = 800;
        const ratio = Math.min(1, maxSide / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * ratio);
        canvas.height = Math.round(img.height * ratio);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
        resolve({ dataUrl, compressed: dataUrl });
      };
      img.onerror = reject;
      img.src = reader.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
