const APEX = 'beachstayseaspray.com';
const WWW = 'www.beachstayseaspray.com';

export async function onRequest(context) {
  const url = new URL(context.request.url);
  if (url.hostname === WWW) {
    url.hostname = APEX;
    url.protocol = 'https:';
    return Response.redirect(url.toString(), 301);
  }
  return context.next();
}
