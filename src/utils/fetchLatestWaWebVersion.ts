import axios, { AxiosRequestConfig } from 'axios';
import { fetchLatestBaileysVersion, WAVersion } from 'baileys';

const parseOverride = (): WAVersion | null => {
  const raw = process.env.CONFIG_SESSION_PHONE_VERSION?.trim();
  if (!raw) return null;
  const parts = raw.split('.').map(Number);
  return parts.length === 3 && parts.every((n) => Number.isInteger(n) && n >= 0) ? (parts as WAVersion) : null;
};

export const fetchLatestWaWebVersion = async (options: AxiosRequestConfig<{}>) => {
  const override = parseOverride();
  if (override) return { version: override, isLatest: true };
  try {
    const { data } = await axios.get('https://web.whatsapp.com/sw.js', {
      timeout: 10_000,
      ...options,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        ...(options.headers ?? {}),
      },
      responseType: 'text',
    });

    const regex = /\\?"client_revision\\?":\s*(\d+)/;
    const match = data.match(regex);

    if (!match?.[1]) {
      return {
        version: (await fetchLatestBaileysVersion()).version as WAVersion,
        isLatest: false,
        error: {
          message: 'Could not find client revision in the fetched content',
        },
      };
    }

    const clientRevision = match[1];

    return {
      version: [2, 3000, +clientRevision] as WAVersion,
      isLatest: true,
    };
  } catch (error) {
    return {
      version: (await fetchLatestBaileysVersion()).version as WAVersion,
      isLatest: false,
      error,
    };
  }
};
