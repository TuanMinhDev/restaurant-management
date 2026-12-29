const UPLOAD_SEGMENT = '/image/upload/';

export const getImageUrl = (url: string, size: number) =>
  url.replace(UPLOAD_SEGMENT, `${UPLOAD_SEGMENT}c_fill,w_${size},h_${size},f_auto,q_auto/`);
