/** Lit un fichier image en `data:…;base64,…`, la forme que Kibôtos attend. */
export const fileToDataUrl = (file: File): Promise<string> => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(String(reader.result));
  reader.onerror = () => reject(new Error('Lecture du fichier impossible'));
  reader.readAsDataURL(file);
});
