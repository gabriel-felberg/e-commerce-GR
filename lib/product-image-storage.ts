import { getSupabaseClient, supabaseSetupMessage } from "./supabase-client";

export const productImageAccept = "image/jpeg,image/png,image/webp,image/avif";
export const productImageMaxBytes = 5 * 1024 * 1024;

const imageExtensions: Record<string, string> = {
  "image/avif": "avif",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export function getProductImageValidationError(file: File) {
  if (!Object.prototype.hasOwnProperty.call(imageExtensions, file.type)) {
    return "Escolha uma imagem JPG, PNG, WEBP ou AVIF.";
  }
  if (file.size === 0) return "O arquivo selecionado está vazio.";
  if (file.size > productImageMaxBytes) return "A imagem deve ter no máximo 5 MB.";
  return "";
}

export async function uploadProductImage(file: File) {
  const validationError = getProductImageValidationError(file);
  if (validationError) throw new Error(validationError);

  const supabase = getSupabaseClient();
  if (!supabase) throw new Error(supabaseSetupMessage);

  const path = `products/${crypto.randomUUID()}.${imageExtensions[file.type]}`;
  const { error } = await supabase.storage
    .from("product-images")
    .upload(path, file, {
      cacheControl: "31536000",
      contentType: file.type,
      upsert: false,
    });
  if (error) {
    if (error.message.toLowerCase().includes("bucket not found")) {
      throw new Error(
        "O armazenamento de imagens ainda não está configurado no Supabase. Execute supabase/migrations/20261211_add_product_images.sql no SQL Editor do projeto e tente novamente.",
      );
    }
    throw error;
  }

  const { data } = supabase.storage.from("product-images").getPublicUrl(path);
  if (!data.publicUrl) throw new Error("O Supabase não retornou o endereço da imagem.");
  return data.publicUrl;
}
