import axios from "axios";

const BASE_URL = process.env.EVOLUTION_API_URL!;
const GLOBAL_KEY = process.env.EVOLUTION_API_GLOBAL_KEY!;

const api = axios.create({
  baseURL: BASE_URL,
  headers: {
    "Content-Type": "application/json",
    apikey: GLOBAL_KEY,
  },
  timeout: 15000,
});

export interface EvolutionInstance {
  instanceName: string;
  token: string;
  status: string;
}

export async function createInstance(instanceName: string): Promise<EvolutionInstance> {
  const { data } = await api.post("/instance/create", {
    instanceName,
    integration: "WHATSAPP-BAILEYS",
    qrcode: true,
  });
  return {
    instanceName: data.instance?.instanceName ?? instanceName,
    token: data.hash?.apikey ?? data.token ?? "",
    status: data.instance?.status ?? "created",
  };
}

export async function getConnectionState(instanceName: string, instanceKey: string) {
  const { data } = await api.get(`/instance/connectionState/${instanceName}`, {
    headers: { apikey: instanceKey },
  });
  return data;
}

export async function getQRCode(instanceName: string, instanceKey: string) {
  const { data } = await api.get(`/instance/connect/${instanceName}`, {
    headers: { apikey: instanceKey },
  });
  return data;
}

export async function setWebhook(
  instanceName: string,
  instanceKey: string,
  webhookUrl: string
) {
  const { data } = await api.post(
    `/webhook/set/${instanceName}`,
    {
      webhook: {
        enabled: true,
        url: webhookUrl,
        webhookByEvents: false,
        webhookBase64: false,
        events: [
          "MESSAGES_UPSERT",
          "MESSAGES_UPDATE",
          "CONNECTION_UPDATE",
          "QRCODE_UPDATED",
          "CONTACTS_UPSERT",
        ],
      },
    },
    { headers: { apikey: instanceKey } }
  );
  return data;
}

export async function sendTextMessage(
  instanceName: string,
  instanceKey: string,
  to: string,
  text: string
) {
  const { data } = await api.post(
    `/message/sendText/${instanceName}`,
    {
      number: to,
      text,
      delay: 500,
    },
    { headers: { apikey: instanceKey } }
  );
  return data;
}

export async function deleteInstance(instanceName: string, instanceKey: string) {
  const { data } = await api.delete(`/instance/delete/${instanceName}`, {
    headers: { apikey: instanceKey },
  });
  return data;
}

export async function logoutInstance(instanceName: string, instanceKey: string) {
  const { data } = await api.delete(`/instance/logout/${instanceName}`, {
    headers: { apikey: instanceKey },
  });
  return data;
}
