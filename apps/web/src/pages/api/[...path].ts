import type { NextApiRequest, NextApiResponse } from 'next';

const NEXT_REQUEST_HELPERS = ['cookies', 'query', 'body', 'preview', 'previewData', 'draftMode'];
const NEXT_RESPONSE_HELPERS = [
  'status',
  'send',
  'json',
  'redirect',
  'revalidate',
  'setDraftMode',
  'setPreviewData',
  'clearPreviewData',
];

const startApp = () => import('@restaurant/api').then(({ createApp }) => createApp());

let startedApp: ReturnType<typeof startApp> | undefined;

function describeStartError(error: unknown) {
  const { code = 'START_FAILED', message } = error as Error & { code?: string };
  return { code, message: code === 'INVALID_ENV' ? message : 'Máy chủ chưa khởi động được, hãy xem mục Logs' };
}

export const config = { maxDuration: 60, api: { bodyParser: false, externalResolver: true } };

export default async function handler(request: NextApiRequest, response: NextApiResponse) {
  NEXT_REQUEST_HELPERS.forEach((name) => Reflect.deleteProperty(request, name));
  NEXT_RESPONSE_HELPERS.forEach((name) => Reflect.deleteProperty(response, name));
  try {
    startedApp ??= startApp();
    const app = await startedApp;
    app(request, response);
  } catch (error) {
    startedApp = undefined;
    console.error(error);
    response.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
    response.end(JSON.stringify(describeStartError(error)));
  }
}
