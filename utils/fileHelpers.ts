import { FileData } from '../types';

export const readFileAsBase64 = (file: File): Promise<FileData> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      // Remove the Data-URL declaration (e.g., "data:image/png;base64,")
      const base64Content = result.split(',')[1]; 
      resolve({
        file,
        base64: base64Content,
        mimeType: file.type,
      });
    };
    reader.onerror = (error) => reject(error);
    reader.readAsDataURL(file);
  });
};

export const downloadImage = (base64Data: string, fileName: string) => {
  const link = document.createElement('a');
  link.href = `data:image/png;base64,${base64Data}`;
  const nameWithoutExt = fileName.substring(0, fileName.lastIndexOf('.')) || fileName;
  link.download = `${nameWithoutExt}-bald.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};