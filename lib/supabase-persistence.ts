import type { PaymentMethod } from "./catalog";
import {
  adminStoreStorageKey,
  defaultAdminStoreData,
  parseAdminStoreData,
  parseWhatsAppRequests,
  requestsStorageKey,
  type AdminStoreData,
  type WhatsAppRequest,
} from "./admin-data";
import {
  adminStoreChangeEvent,
  requestsChangeEvent,
} from "./admin-store";
import { getSupabaseClient, supabaseSetupMessage } from "./supabase-client";

export type SupabaseProfile = {
  id: string;
  email: string;
  name: string;
  phone: string;
  latitude: number | null;
  longitude: number | null;
  role: "customer" | "admin";
};

function requireSupabaseClient() {
  const client = getSupabaseClient();
  if (!client) throw new Error(supabaseSetupMessage);
  return client;
}

export async function loadSupabaseProfile(userId: string): Promise<SupabaseProfile> {
  const client = requireSupabaseClient();
  const { data, error } = await client
    .from("profiles")
    .select("id, email, name, phone, latitude, longitude, role")
    .eq("id", userId)
    .single();

  if (error) {
    throw error;
  }
  if (
    !data ||
    typeof data.id !== "string" ||
    typeof data.email !== "string" ||
    typeof data.name !== "string" ||
    typeof data.phone !== "string" ||
    (data.latitude !== null && typeof data.latitude !== "number") ||
    (data.longitude !== null && typeof data.longitude !== "number") ||
    (data.role !== "customer" && data.role !== "admin")
  ) {
    throw new Error("O perfil associado à conta está incompleto.");
  }

  return {
    id: data.id,
    email: data.email,
    name: data.name,
    phone: data.phone,
    latitude: data.latitude,
    longitude: data.longitude,
    role: data.role,
  };
}

export async function loadPublicStorefront(): Promise<AdminStoreData | null> {
  const client = getSupabaseClient();
  if (!client) return null;

  const { data, error } = await client
    .from("storefront_config")
    .select("data")
    .eq("id", "main")
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;
  return parseAdminStoreData(JSON.stringify(data.data));
}

export function cacheAdminStore(data: AdminStoreData) {
  window.localStorage.setItem(adminStoreStorageKey, JSON.stringify(data));
  window.dispatchEvent(new Event(adminStoreChangeEvent));
}

export function cacheWhatsAppRequests(requests: WhatsAppRequest[]) {
  window.localStorage.setItem(requestsStorageKey, JSON.stringify(requests));
  window.dispatchEvent(new Event(requestsChangeEvent));
}

export async function saveSupabaseStorefront(data: AdminStoreData) {
  const client = requireSupabaseClient();
  const { data: authData, error: authError } = await client.auth.getUser();
  if (authError) throw authError;
  if (!authData.user) throw new Error("Entre com uma conta administradora para salvar.");

  const { error } = await client.from("storefront_config").upsert(
    { id: "main", data, updated_by: authData.user.id },
    { onConflict: "id" },
  );
  if (error) throw error;
}

export async function loadAdminDataAndMigrateLocal(): Promise<{
  store: AdminStoreData;
  requests: WhatsAppRequest[];
}> {
  const client = requireSupabaseClient();
  const { data: authData, error: authError } = await client.auth.getUser();
  if (authError) throw authError;
  if (!authData.user) throw new Error("Entre com uma conta administradora para continuar.");

  const profile = await loadSupabaseProfile(authData.user.id);
  if (profile.role !== "admin") {
    throw new Error("Esta conta não tem permissão para abrir o painel administrativo.");
  }

  const { data: storedConfig, error: configError } = await client
    .from("storefront_config")
    .select("data")
    .eq("id", "main")
    .maybeSingle();
  if (configError) throw configError;

  let store: AdminStoreData;
  if (storedConfig) {
    const parsedStore = parseAdminStoreData(JSON.stringify(storedConfig.data));
    if (!parsedStore) throw new Error("A configuração da loja está vazia no Supabase.");
    store = parsedStore;
  } else {
    store =
      parseAdminStoreData(window.localStorage.getItem(adminStoreStorageKey)) ??
      defaultAdminStoreData;
    await saveSupabaseStorefront(store);
  }

  const localRequests = parseWhatsAppRequests(
    window.localStorage.getItem(requestsStorageKey),
  );
  if (localRequests.length) {
    const { error } = await client.from("orders").upsert(
      localRequests.map((request) => ({
        id: request.id,
        created_at: request.createdAt,
        total: request.total,
        items: request.items,
      })),
      { onConflict: "id", ignoreDuplicates: true },
    );
    if (error) throw error;
  }

  const { data: storedRequests, error: requestsError } = await client
    .from("orders")
    .select("id, created_at, total, items")
    .order("created_at", { ascending: false });
  if (requestsError) throw requestsError;

  const requests = parseWhatsAppRequests(
    JSON.stringify(
      (storedRequests ?? []).map((request) => ({
        id: request.id,
        createdAt: request.created_at,
        total: Number(request.total),
        items: request.items,
      })),
    ),
  );

  cacheAdminStore(store);
  cacheWhatsAppRequests(requests);
  return { store, requests };
}

export async function saveSupabaseOrder(
  request: WhatsAppRequest,
  customerName: string,
  customerPhone: string,
  paymentMethod: PaymentMethod,
) {
  const client = requireSupabaseClient();
  const { error } = await client.from("orders").insert({
    id: request.id,
    created_at: request.createdAt,
    total: request.total,
    items: request.items,
    customer_name: customerName,
    customer_phone: customerPhone,
    payment_method: paymentMethod,
  });
  if (error) throw error;
}
