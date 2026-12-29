import type { NextApiRequest, NextApiResponse } from 'next';
import { createApp } from '@restaurant/api';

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

const app = createApp();

export const config = { maxDuration: 60, api: { bodyParser: false, externalResolver: true } };

export default function handler(request: NextApiRequest, response: NextApiResponse) {
  NEXT_REQUEST_HELPERS.forEach((name) => Reflect.deleteProperty(request, name));
  NEXT_RESPONSE_HELPERS.forEach((name) => Reflect.deleteProperty(response, name));
  app(request, response);
}
