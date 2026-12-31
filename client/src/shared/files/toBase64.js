/** Lit un fichier image en base64, prêt pour l'API. */
export const toBase64 = (file) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(String(reader.result));
  reader.onerror = () => reject(new Error('Image illisible'));
  reader.readAsDataURL(file);
});
